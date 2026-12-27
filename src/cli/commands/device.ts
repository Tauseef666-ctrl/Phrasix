import type { Command } from 'commander';
import { InputError } from '../../core/errors.js';
import { FORMATS, FormatSchema, type OutputFormat } from '../../core/schema.js';
import {
  collectDeviceProfile,
  mergeDeviceReports,
  readDeviceReportFileSync,
  renderDeviceMarkdown,
} from '../../team/device.js';
import { writeStdout } from '../io.js';

interface DeviceCommandOptions {
  format?: string;
  report?: string;
}

function parseFormat(value: string): OutputFormat {
  const parsed = FormatSchema.safeParse(value.trim().toLowerCase());
  if (!parsed.success) {
    throw new InputError(`Invalid format "${value}". Choose one of: ${FORMATS.join(', ')}.`);
  }
  return parsed.data;
}

export function registerDeviceCommand(program: Command): void {
  program
    .command('device')
    .description('Show a safe, allowlisted device capability profile for team planning')
    .option('--format <format>', `Output format: ${FORMATS.join(', ')}`, 'markdown')
    .option(
      '--report <file>',
      'Merge a CLI-AI-collected, allowlisted system report JSON with locally detected facts',
    )
    .action(async (options: DeviceCommandOptions) => {
      const format = parseFormat(options.format ?? 'markdown');
      const local = collectDeviceProfile();
      const profile = options.report
        ? mergeDeviceReports(local, readDeviceReportFileSync(options.report))
        : local;
      const output =
        format === 'json' ? `${JSON.stringify(profile, null, 2)}\n` : renderDeviceMarkdown(profile);
      await writeStdout(output);
    });
}
