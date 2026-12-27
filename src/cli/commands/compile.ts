import type { Command } from 'commander';
import { loadConfig } from '../../config/config.js';
import { runPipeline } from '../../core/pipeline.js';
import { InputError, ValidationError } from '../../core/errors.js';
import {
  FORMATS,
  FormatSchema,
  LEVELS,
  LevelSchema,
  type OutputFormat,
  type Level,
} from '../../core/schema.js';
import { validateRenderedOutput } from '../../core/validator.js';
import { renderDiagnostics } from '../../output/diagnostics.js';
import { renderJson } from '../../output/json.js';
import { renderMarkdown } from '../../output/markdown.js';
import { loadProjectDeviceProfile, readDeviceProfileFileSync } from '../../team/device.js';
import { DEFAULT_TEAM_CONFIG, type TeamConfig } from '../../team/schema.js';
import { validateTeamOutputLength } from '../../team/team.js';
import { readLayerState } from '../../layer/layer.js';
import { parseMaxBytes, resolveInputText, writeOutputFile, writeStdout } from '../io.js';

interface CompileCliOptions {
  domain?: string;
  level?: string;
  format?: string;
  input?: string;
  output?: string;
  force?: boolean;
  maxBytes?: string;
  team?: boolean;
  device?: string;
}

function writeErr(message: string): void {
  process.stderr.write(message);
}

function parseLevel(value: string): Level {
  const parsed = LevelSchema.safeParse(value.trim().toLowerCase());
  if (!parsed.success) {
    throw new InputError(`Invalid level "${value}". Choose one of: ${LEVELS.join(', ')}.`);
  }
  return parsed.data;
}

function parseFormat(value: string): OutputFormat {
  const parsed = FormatSchema.safeParse(value.trim().toLowerCase());
  if (!parsed.success) {
    throw new InputError(`Invalid format "${value}". Choose one of: ${FORMATS.join(', ')}.`);
  }
  return parsed.data;
}

export function registerCompileCommand(program: Command): void {
  program
    .command('compile')
    .description('Compile a natural-language request into a structured prompt')
    .argument('[text]', 'Natural-language request to compile')
    .option('--domain <domain>', 'Force a domain (see "phrasix domains")')
    .option('--level <level>', `Output level: ${LEVELS.join(', ')}`)
    .option('--format <format>', `Output format: ${FORMATS.join(', ')}`)
    .option('-i, --input <file>', 'Read request from a file')
    .option('-o, --output <file>', 'Write the prompt to a file')
    .option('--force', 'Overwrite the output file if it exists')
    .option('--max-bytes <bytes>', 'Maximum input size in bytes (default: 1 MiB)')
    .option('--team', 'Generate a multi-role team plan with ownership and handoff contracts')
    .option('--device <file>', 'Device profile JSON for team planning (see "phrasix device")')
    .action(async (text: string | undefined, options: CompileCliOptions) => {
      const config = await loadConfig();
      const level = parseLevel(options.level ?? config.level);
      const format = parseFormat(options.format ?? config.format);
      const domain = options.domain ?? config.domain;
      const maxBytes = options.maxBytes !== undefined ? parseMaxBytes(options.maxBytes) : undefined;
      const input = await resolveInputText({
        ...(text !== undefined ? { text } : {}),
        ...(options.input !== undefined ? { inputFile: options.input } : {}),
        ...(maxBytes !== undefined ? { maxBytes } : {}),
      });

      let team: TeamConfig | undefined;
      if (options.team) {
        let configured: TeamConfig;
        try {
          configured = (await readLayerState(process.cwd())).config.team;
        } catch {
          configured = DEFAULT_TEAM_CONFIG;
        }
        team = { ...configured, enabled: true };
      }
      const device = options.device
        ? readDeviceProfileFileSync(options.device)
        : team
          ? loadProjectDeviceProfile(process.cwd())
          : undefined;
      const { prompt, diagnostics } = runPipeline({
        input,
        level,
        ...(domain ? { domain } : {}),
        ...(team ? { team } : {}),
        ...(device ? { device } : {}),
      });
      const output = format === 'json' ? renderJson(prompt) : renderMarkdown(prompt);
      if (prompt.team) {
        const lengthError = validateTeamOutputLength(output, prompt.team);
        if (lengthError) throw new ValidationError(lengthError);
      }
      const validation = validateRenderedOutput(output, format);
      if (!validation.valid) {
        throw new ValidationError(
          `Rendered output failed validation: ${validation.errors.join('; ')}`,
        );
      }

      const diagnosticText = renderDiagnostics(diagnostics);
      if (options.output) {
        const outPath = await writeOutputFile(options.output, output, Boolean(options.force));
        if (diagnosticText) writeErr(diagnosticText);
        writeErr(`Wrote ${outPath}\n`);
      } else {
        await writeStdout(output);
        if (diagnosticText) writeErr(diagnosticText);
      }
    });
}
