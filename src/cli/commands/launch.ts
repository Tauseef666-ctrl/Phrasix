import { spawn } from 'node:child_process';
import readline from 'node:readline/promises';
import type { Command } from 'commander';
import {
  compileLayerPrompt,
  readLayerState,
  skipReasonForInput,
  type LayerConfig,
} from '../../layer/layer.js';
import { enhancePrompt } from '../../layer/enhance.js';
import { buildLaunchSpec, parseLaunchAgent } from '../../layer/launch.js';
import { InputError, IoError, ProcessExitError } from '../../core/errors.js';
import { loadProjectDeviceProfile, readDeviceProfileFileSync } from '../../team/device.js';

interface LaunchCommandOptions {
  enhance?: boolean;
  yes?: boolean;
  team?: boolean;
  device?: string;
}

type LaunchChoice = 'enhanced' | 'deterministic' | 'original' | 'cancel';

function runProcess(command: string, args: string[]): Promise<number> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.once('error', (error) => {
      reject(new IoError(`Could not start ${command}: ${error.message}`));
    });
    child.once('exit', (code, signal) => {
      if (signal === 'SIGINT') resolve(130);
      else resolve(code ?? 1);
    });
  });
}

function writePreview(label: string, prompt: string): void {
  process.stderr.write(`\n--- ${label} ---\n${prompt.trimEnd()}\n--- end ${label} ---\n`);
}

function renderChoiceMenu(hasEnhanced: boolean): string {
  const lines = ['', 'Apply a Phrasix prompt to this launch?'];
  if (hasEnhanced) {
    lines.push('  [e] Use enhanced prompt');
    lines.push('  [d] Use deterministic Phrasix prompt');
  } else {
    lines.push('  [d] Use deterministic Phrasix prompt');
  }
  lines.push('  [o] Send original request');
  lines.push('  [c] Cancel');
  lines.push('');
  return lines.join('\n');
}

async function askLaunchChoice(hasEnhanced: boolean): Promise<LaunchChoice> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
  try {
    while (true) {
      process.stderr.write(renderChoiceMenu(hasEnhanced));
      const prompt = hasEnhanced ? 'Choice [e/d/o/c]: ' : 'Choice [d/o/c]: ';
      const answer = await rl.question(prompt);
      const normalized = answer.trim().toLowerCase();
      if (normalized === '' || normalized === 'c' || normalized === 'cancel') return 'cancel';
      if (normalized === 'o' || normalized === 'original') return 'original';
      if (normalized === 'd' || normalized === 'deterministic') return 'deterministic';
      if (hasEnhanced && (normalized === 'e' || normalized === 'enhanced')) return 'enhanced';
      process.stderr.write('Please choose one of the listed options.\n');
    }
  } catch {
    return 'cancel';
  } finally {
    rl.close();
  }
}

async function resolveLaunchPrompt(
  request: string,
  config: LayerConfig,
  cwd: string,
  options: LaunchCommandOptions,
): Promise<{ text: string } | { cancelled: true }> {
  let mode = config.mode;
  if (mode === 'off' && (options.enhance || options.team)) mode = 'ask';
  if (mode === 'off') {
    process.stderr.write(
      'Phrasix layer passthrough (disabled); launching with the original request.\n',
    );
    return { text: request };
  }

  const skipReason = skipReasonForInput(request);
  if (skipReason) {
    process.stderr.write(
      `Phrasix layer passthrough (${skipReason}); launching with the original request.\n`,
    );
    return { text: request };
  }

  const device = options.device
    ? readDeviceProfileFileSync(options.device)
    : options.team || config.team.enabled
      ? loadProjectDeviceProfile(cwd)
      : undefined;
  const teamEnabled = Boolean(options.team) || config.team.enabled;

  let deterministic: string;
  let isTeam: boolean;
  try {
    const compiled = compileLayerPrompt(request, config, {
      team: teamEnabled,
      ...(device ? { device } : {}),
    });
    deterministic = compiled.text;
    isTeam = compiled.team;
  } catch {
    process.stderr.write(
      'Phrasix layer passthrough (compile-error); launching with the original request.\n',
    );
    return { text: request };
  }

  const wantsEnhance = (Boolean(options.enhance) || config.enhance.enabled) && !isTeam;
  if ((Boolean(options.enhance) || config.enhance.enabled) && isTeam) {
    process.stderr.write(
      'Team plan selected; deterministic team prompt will be used instead of planner enhancement.\n',
    );
  }
  let enhanced: string | undefined;
  if (wantsEnhance) {
    process.stderr.write(
      `Defining prompt with ${config.enhance.agent} (${config.enhance.agentMode})...\n`,
    );
    const result = await enhancePrompt(request.trim(), deterministic, config.enhance, cwd);
    if (result.ok) {
      enhanced = result.text;
    } else {
      process.stderr.write(`Phrasix enhancement fallback (${result.reason}): ${result.message}\n`);
    }
  }

  if (mode === 'on') {
    return { text: enhanced ?? deterministic };
  }

  if (options.yes) {
    return { text: enhanced ?? deterministic };
  }

  if (enhanced) {
    writePreview('Enhanced prompt', enhanced);
  } else {
    writePreview('Deterministic Phrasix prompt', deterministic);
  }
  const choice = await askLaunchChoice(Boolean(enhanced));
  if (choice === 'cancel') return { cancelled: true };
  if (choice === 'original') return { text: request };
  if (choice === 'enhanced') return { text: enhanced ?? deterministic };
  return { text: deterministic };
}

export function registerLaunchCommand(program: Command): void {
  program
    .command('launch')
    .description('Compile a request and open it in a coding agent after confirmation')
    .argument('<agent>', 'Agent to open: opencode, kilo, or freebuff')
    .argument('<request...>', 'Natural-language request')
    .option('--enhance', 'Use the planner agent to define a detailed prompt for this launch')
    .option('--team', 'Generate a multi-role team plan with ownership and handoff contracts')
    .option('--device <file>', 'Device profile JSON for team planning (see "phrasix device")')
    .option('--yes', 'Skip confirmation and use the Phrasix prompt')
    .action(async (agentArg: string, requestParts: string[], options: LaunchCommandOptions) => {
      const agent = parseLaunchAgent(agentArg);
      const request = requestParts.join(' ').trim();
      if (!request) throw new InputError('Usage: phrasix launch <agent> <request>');

      // Validate unsupported agents before running the planner or asking for confirmation.
      buildLaunchSpec(agent, '');

      if (process.env.PHRASIX_LAYER_DISABLE === '1') {
        process.stderr.write(
          'Phrasix layer passthrough (recursion-guard); launching with the original request.\n',
        );
        const passthroughSpec = buildLaunchSpec(agent, request);
        const passthroughCode = await runProcess(passthroughSpec.command, passthroughSpec.args);
        if (passthroughCode !== 0) throw new ProcessExitError(passthroughCode);
        return;
      }

      let state;
      try {
        state = await readLayerState(process.cwd());
      } catch {
        process.stderr.write(
          'Phrasix layer passthrough (invalid-config); launching with the original request.\n',
        );
        const invalidSpec = buildLaunchSpec(agent, request);
        const invalidCode = await runProcess(invalidSpec.command, invalidSpec.args);
        if (invalidCode !== 0) throw new ProcessExitError(invalidCode);
        return;
      }

      const chosen = await resolveLaunchPrompt(request, state.config, process.cwd(), options);
      if ('cancelled' in chosen) {
        process.stderr.write('Launch cancelled.\n');
        return;
      }

      const spec = buildLaunchSpec(agent, chosen.text);
      const exitCode = await runProcess(spec.command, spec.args);
      if (exitCode !== 0) throw new ProcessExitError(exitCode);
    });
}
