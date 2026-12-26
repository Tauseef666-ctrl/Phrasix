import { spawn } from 'node:child_process';
import type { Command } from 'commander';
import { applyLayer } from '../../layer/layer.js';
import { buildLaunchSpec, parseLaunchAgent } from '../../layer/launch.js';
import { InputError, IoError, ProcessExitError } from '../../core/errors.js';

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

export function registerLaunchCommand(program: Command): void {
  program
    .command('launch')
    .description('Compile a request with the shared layer and open it in a coding agent')
    .argument('<agent>', 'Agent to open: opencode, kilo, or freebuff')
    .argument('<request...>', 'Natural-language request')
    .action(async (agentArg: string, requestParts: string[]) => {
      const agent = parseLaunchAgent(agentArg);
      const request = requestParts.join(' ').trim();
      if (!request) throw new InputError('Usage: phrasix launch <agent> <request>');

      const result = await applyLayer(request, process.cwd());
      if (result.action === 'passthrough') {
        process.stderr.write(
          `Phrasix layer passthrough (${result.reason}); launching with the original request.\n`,
        );
      }
      const spec = buildLaunchSpec(agent, result.text);
      const exitCode = await runProcess(spec.command, spec.args);
      if (exitCode !== 0) throw new ProcessExitError(exitCode);
    });
}
