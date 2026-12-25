import { access, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { Command, CommanderError } from 'commander';
import {
  CONFIG_KEYS,
  getConfigPath,
  loadConfig,
  parseConfigValue,
  setConfigValue,
  type ConfigKey,
} from '../config/config.js';
import { compileRequest } from '../core/compiler.js';
import { UserError } from '../core/errors.js';
import {
  FORMATS,
  FormatSchema,
  LEVELS,
  LevelSchema,
  type OutputFormat,
  type Level,
} from '../core/schema.js';
import { validateRenderedOutput } from '../core/validator.js';
import { listDomainProfiles } from '../domains/registry.js';
import { CLI_NAME, PRODUCT_NAME, TAGLINE, VERSION } from '../identity.js';
import { renderJson } from '../output/json.js';
import { renderMarkdown } from '../output/markdown.js';

interface CompileCliOptions {
  domain?: string;
  level?: string;
  format?: string;
  input?: string;
  output?: string;
  force?: boolean;
}

function writeErr(message: string): void {
  process.stderr.write(`${message}\n`);
}

function parseLevel(value: string): Level {
  const parsed = LevelSchema.safeParse(value.trim().toLowerCase());
  if (!parsed.success) {
    throw new UserError(`Invalid level "${value}". Choose one of: ${LEVELS.join(', ')}.`);
  }
  return parsed.data;
}

function parseFormat(value: string): OutputFormat {
  const parsed = FormatSchema.safeParse(value.trim().toLowerCase());
  if (!parsed.success) {
    throw new UserError(`Invalid format "${value}". Choose one of: ${FORMATS.join(', ')}.`);
  }
  return parsed.data;
}

async function readStdin(): Promise<string> {
  let data = '';
  process.stdin.setEncoding('utf8');
  for await (const chunk of process.stdin) {
    data += typeof chunk === 'string' ? chunk : Buffer.from(chunk).toString('utf8');
  }
  return data;
}

async function readInteractiveInput(): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
  try {
    return await rl.question('Describe what you want to build: ');
  } finally {
    rl.close();
  }
}

async function resolveInputText(
  text: string | undefined,
  inputFile: string | undefined,
): Promise<string> {
  if (text !== undefined && inputFile) {
    throw new UserError('Provide either inline text or --input, not both.');
  }
  if (inputFile) {
    try {
      return await readFile(path.resolve(inputFile), 'utf8');
    } catch (error) {
      throw new UserError(
        `Could not read input file "${inputFile}": ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
  if (text !== undefined) return text;
  if (process.stdin.isTTY) {
    const answer = await readInteractiveInput();
    if (!answer.trim()) throw new UserError('No input provided.');
    return answer;
  }
  const piped = await readStdin();
  if (!piped.trim()) {
    throw new UserError(
      'No input provided. Pass text, use --input <file>, or pipe text via stdin.',
    );
  }
  return piped;
}

async function fileExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false;
    throw new UserError(
      `Could not check output file "${filePath}": ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}

export async function runCli(argv: string[] = process.argv): Promise<number> {
  const program = new Command();
  program
    .name(CLI_NAME)
    .description(`${PRODUCT_NAME} — ${TAGLINE}`)
    .version(VERSION, '-v, --version', 'output the version number')
    .showHelpAfterError()
    .exitOverride();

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
    .action(async (text: string | undefined, options: CompileCliOptions) => {
      const config = await loadConfig();
      const level = parseLevel(options.level ?? config.level);
      const format = parseFormat(options.format ?? config.format);
      const domain = options.domain ?? config.domain;
      const input = await resolveInputText(text, options.input);

      const prompt = compileRequest({ input, level, ...(domain ? { domain } : {}) });
      const output = format === 'json' ? renderJson(prompt) : renderMarkdown(prompt);
      const validation = validateRenderedOutput(output, format);
      if (!validation.valid) {
        throw new Error(`Rendered output failed validation: ${validation.errors.join('; ')}`);
      }

      if (options.output) {
        const outPath = path.resolve(options.output);
        if ((await fileExists(outPath)) && !options.force) {
          throw new UserError(`Output file already exists: ${outPath}. Use --force to overwrite.`);
        }
        await mkdir(path.dirname(outPath), { recursive: true });
        await writeFile(outPath, output, 'utf8');
        writeErr(`Wrote ${outPath}`);
      } else {
        process.stdout.write(output);
      }
    });

  program
    .command('domains')
    .description('List supported domains')
    .action(() => {
      const lines = ['Available domains:'];
      for (const profile of listDomainProfiles()) {
        lines.push(`  ${profile.id.padEnd(12)} ${profile.label} — ${profile.description}`);
      }
      process.stdout.write(`${lines.join('\n')}\n`);
    });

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
          writeErr(`Config file: ${getConfigPath()}`);
          process.stdout.write(`${JSON.stringify(config, null, 2)}\n`);
          return;
        }
        if (action !== 'set') {
          throw new UserError(
            `Unknown config action "${action}". Usage: phrasix config set <key> <value>`,
          );
        }
        if (!key || !value) {
          throw new UserError('Usage: phrasix config set <key> <value>');
        }
        if (!(CONFIG_KEYS as string[]).includes(key)) {
          throw new UserError(
            `Unknown config key "${key}". Valid keys: ${CONFIG_KEYS.join(', ')}.`,
          );
        }
        parseConfigValue(key as ConfigKey, value);
        const updated = await setConfigValue(key as ConfigKey, value);
        process.stdout.write(
          `Set ${key}=${value} in ${getConfigPath()} (level=${updated.level}, format=${updated.format}${updated.domain ? `, domain=${updated.domain}` : ''})\n`,
        );
      },
    );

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
      process.stdout.write(`${lines.join('\n')}\n`);
    });

  try {
    await program.parseAsync(argv);
    return 0;
  } catch (error) {
    if (error instanceof CommanderError) {
      return error.exitCode === 0 ? 0 : 2;
    }
    if (error instanceof UserError) {
      writeErr(`Error: ${error.message}`);
      return 1;
    }
    writeErr(`Error: ${error instanceof Error ? error.message : String(error)}`);
    return 1;
  }
}
