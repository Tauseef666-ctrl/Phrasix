import type { Command } from 'commander';
import {
  CONFIG_KEYS,
  getConfigPath,
  loadConfig,
  parseConfigValue,
  setConfigValue,
  type ConfigKey,
} from '../../config/config.js';
import { InputError } from '../../core/errors.js';
import { writeStdout } from '../io.js';

export function registerConfigCommand(program: Command): void {
  program
    .command('config')
    .description('Show local configuration or set a value: config set <key> <value>')
    .argument('[action]', 'Use "set" to update a value')
    .argument('[key]', `Config key: ${CONFIG_KEYS.join(', ')}`)
    .argument('[value]', 'New value')
    .action(
      async (action: string | undefined, key: string | undefined, value: string | undefined) => {
        if (action === undefined) {
          const config = await loadConfig();
          process.stderr.write(`Config file: ${getConfigPath()}\n`);
          await writeStdout(`${JSON.stringify(config, null, 2)}\n`);
          return;
        }
        if (action !== 'set') {
          throw new InputError(
            `Unknown config action "${action}". Usage: phrasix config set <key> <value>`,
          );
        }
        if (!key || !value) {
          throw new InputError('Usage: phrasix config set <key> <value>');
        }
        if (!(CONFIG_KEYS as string[]).includes(key)) {
          throw new InputError(
            `Unknown config key "${key}". Valid keys: ${CONFIG_KEYS.join(', ')}.`,
          );
        }
        parseConfigValue(key as ConfigKey, value);
        const updated = await setConfigValue(key as ConfigKey, value);
        await writeStdout(
          `Set ${key}=${value} in ${getConfigPath()} (level=${updated.level}, format=${updated.format}${updated.domain ? `, domain=${updated.domain}` : ''})\n`,
        );
      },
    );
}
