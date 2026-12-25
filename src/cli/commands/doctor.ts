import type { Command } from 'commander';
import { getConfigPath, loadConfig } from '../../config/config.js';
import { listDomainProfiles } from '../../domains/registry.js';
import { CLI_NAME, PRODUCT_NAME, VERSION } from '../../identity.js';
import { writeStdout } from '../io.js';

export function registerDoctorCommand(program: Command): void {
  program
    .command('doctor')
    .description('Show environment and configuration diagnostics')
    .action(async () => {
      const lines = [
        `${PRODUCT_NAME} doctor`,
        `Version: ${VERSION}`,
        `Node: ${process.version}`,
        `Platform: ${process.platform} ${process.arch}`,
      ];
      const configPath = getConfigPath();
      try {
        const config = await loadConfig();
        lines.push(`Config file: ${configPath} (ok)`);
        lines.push(`Config: ${JSON.stringify(config)}`);
      } catch (error) {
        lines.push(`Config file: ${configPath} (invalid)`);
        lines.push(`Config error: ${error instanceof Error ? error.message : String(error)}`);
      }
      lines.push(`Domains: ${listDomainProfiles().length}`);
      lines.push(`Offline: yes (no network calls are made)`);
      lines.push(`Package/CLI name: provisional (${CLI_NAME})`);
      await writeStdout(`${lines.join('\n')}\n`);
    });
}
