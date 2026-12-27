import path from 'node:path';
import type { Command } from 'commander';
import { readLayerState, writeLayerConfig } from '../../layer/layer.js';
import type { Level } from '../../core/schema.js';
import { canResolvePhrasixLayer, installLayerFiles } from '../../layer/install.js';
import { InputError } from '../../core/errors.js';
import { writeStdout } from '../io.js';

interface LayerCommandOptions {
  force?: boolean;
}

const USAGE =
  'Usage: phrasix layer on|off|ask|level <simple|standard|advanced>|team <on|off>|status|install|enhance <on|off> [--force]';

const LAYER_LEVEL_ALIASES: Record<string, Level> = {
  simple: 'quick',
  quick: 'quick',
  standard: 'standard',
  advanced: 'advanced',
};

export function registerLayerCommand(program: Command): void {
  program
    .command('layer')
    .description(
      'Control the shared project prompt layer: on, off, ask, level, team, status, enhance, or install',
    )
    .argument('[action]', 'on, off, ask, level, team, status, install, or enhance', 'status')
    .argument(
      '[value]',
      'on/off when action is enhance or team; simple/standard/advanced when action is level',
    )
    .option('--force', 'Overwrite existing layer integration files')
    .action(async (action: string, value: string | undefined, options: LayerCommandOptions) => {
      const normalized = action.trim().toLowerCase();
      if (normalized === 'on' || normalized === 'off' || normalized === 'ask') {
        const state = await writeLayerConfig(process.cwd(), {
          mode: normalized as 'on' | 'off' | 'ask',
        });
        const label =
          normalized === 'on'
            ? 'enabled'
            : normalized === 'off'
              ? 'disabled'
              : 'set to ask (confirm before use)';
        await writeStdout(`Phrasix layer ${label} in ${state.file}\n`);
        return;
      }
      if (normalized === 'enhance') {
        const enabledValue = value?.trim().toLowerCase();
        if (enabledValue !== 'on' && enabledValue !== 'off') {
          throw new InputError(USAGE);
        }
        const state = await writeLayerConfig(process.cwd(), {
          enhance: { enabled: enabledValue === 'on' },
        });
        await writeStdout(
          `Phrasix enhancement ${enabledValue === 'on' ? 'enabled' : 'disabled'} in ${state.file}\n`,
        );
        return;
      }
      if (normalized === 'team') {
        const enabledValue = value?.trim().toLowerCase();
        if (enabledValue !== 'on' && enabledValue !== 'off') {
          throw new InputError(USAGE);
        }
        const state = await writeLayerConfig(process.cwd(), {
          team: { enabled: enabledValue === 'on' },
        });
        await writeStdout(
          `Phrasix team mode ${enabledValue === 'on' ? 'enabled' : 'disabled'} in ${state.file}\n`,
        );
        return;
      }
      if (normalized === 'level') {
        const requested = value?.trim().toLowerCase();
        const level = requested ? LAYER_LEVEL_ALIASES[requested] : undefined;
        if (!level) {
          throw new InputError(USAGE);
        }
        const state = await writeLayerConfig(process.cwd(), { level });
        const label = requested === 'simple' ? 'simple (quick)' : level;
        await writeStdout(`Phrasix layer level set to ${label} in ${state.file}\n`);
        return;
      }
      if (normalized === 'status') {
        const state = await readLayerState(process.cwd());
        const config = state.config;
        const domain = config.domain ? `, domain=${config.domain}` : '';
        const source = state.exists ? state.file : `${state.file} (default, not created)`;
        await writeStdout(
          `Phrasix layer: ${config.mode} (level=${config.level}${domain}, enhance=${config.enhance.enabled ? 'on' : 'off'}, planner=${config.enhance.agent}/${config.enhance.agentMode}, timeoutMs=${config.enhance.timeoutMs}, maxChars=${config.enhance.maxChars}, team=${config.team.enabled ? 'on' : 'off'}, teamMaxAgents=${config.team.maxAgents}, teamMaxRounds=${config.team.maxRounds}, teamMaxChars=${config.team.maxChars}) ${source}\n`,
        );
        return;
      }
      if (normalized === 'install') {
        const installed = await installLayerFiles(process.cwd(), {
          ...(options.force ? { force: true } : {}),
        });
        for (const file of installed) {
          const display = path.relative(process.cwd(), file.target).split(path.sep).join('/');
          await writeStdout(`Installed ${display}\n`);
        }
        if (!canResolvePhrasixLayer(process.cwd())) {
          process.stderr.write(
            'Warning: "phrasix/layer" is not resolvable from this project. Run "npm link phrasix" (or install phrasix) in the project so the plugins can import it.\n',
          );
        }
        return;
      }
      throw new InputError(USAGE);
    });
}
