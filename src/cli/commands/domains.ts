import type { Command } from 'commander';
import { listDomainProfiles } from '../../domains/registry.js';
import { writeStdout } from '../io.js';

export function registerDomainsCommand(program: Command): void {
  program
    .command('domains')
    .description('List supported domains')
    .action(async () => {
      const lines = ['Available domains:'];
      for (const profile of listDomainProfiles()) {
        lines.push(`  ${profile.id.padEnd(12)} ${profile.label} — ${profile.description}`);
      }
      await writeStdout(`${lines.join('\n')}\n`);
    });
}
