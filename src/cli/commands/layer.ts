import path from 'node:path';
import type { Command } from 'commander';
import { readLayerState, writeLayerConfig } from '../../layer/layer.js';
import { canResolvePhrasixLayer, installLayerFiles } from '../../layer/install.js';
import { InputError } from '../../core/errors.js';
import { writeStdout } from '../io.js';

interface LayerCommandOptions {
  force?: boolean;
}

export function registerLayerCommand(program: Command): void {
  program
    .command('layer')
    .description('Turn the shared project prompt layer on or off, show status, or install plugins')
    .argument('[action]', 'on, off, status, or install', 'status')
    .option('--force', 'Overwrite existing layer integration files')
    .action(async (action: string, options: LayerCommandOptions) => {
      const normalized = action.trim().toLowerCase();
      if (normalized === 'on' || normalized === 'off') {
        const state = await writeLayerConfig(process.cwd(), { enabled: normalized === 'on' });
        await writeStdout(
          `Phrasix layer ${normalized === 'on' ? 'enabled' : 'disabled'} in ${state.file}\n`,
        );
        return;
      }
      if (normalized === 'status') {
        const state = await readLayerState(process.cwd());
        const domain = state.config.domain ? `, domain=${state.config.domain}` : '';
        const source = state.exists ? state.file : `${state.file} (default, not created)`;
        await writeStdout(
          `Phrasix layer: ${state.config.enabled ? 'on' : 'off'} (level=${state.config.level}${domain}) ${source}\n`,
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
      throw new InputError('Usage: phrasix layer on|off|status|install [--force]');
    });
}
