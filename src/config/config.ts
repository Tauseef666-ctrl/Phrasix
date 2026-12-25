import { mkdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { z } from 'zod';
import { DomainIdSchema, type DomainId } from '../domains/ids.js';
import { resolveDomain } from '../domains/registry.js';
import { InputError, IoError } from '../core/errors.js';
import { FormatSchema, LevelSchema, type OutputFormat, type Level } from '../core/schema.js';
import { CLI_NAME } from '../identity.js';

export const StoredConfigSchema = z
  .object({
    level: LevelSchema.optional(),
    format: FormatSchema.optional(),
    domain: DomainIdSchema.optional(),
  })
  .strict();

export interface AppConfig {
  level: Level;
  format: OutputFormat;
  domain?: DomainId;
}

export const DEFAULT_CONFIG: AppConfig = {
  level: 'standard',
  format: 'markdown',
};

export type ConfigKey = 'level' | 'format' | 'domain';
export const CONFIG_KEYS: ConfigKey[] = ['level', 'format', 'domain'];

export function getConfigPath(): string {
  const override = process.env.PHRASIX_CONFIG_DIR;
  if (override) return path.join(path.resolve(override), 'config.json');
  if (process.platform === 'win32') {
    const base = process.env.APPDATA ?? path.join(os.homedir(), 'AppData', 'Roaming');
    return path.join(base, CLI_NAME, 'config.json');
  }
  if (process.platform === 'darwin') {
    return path.join(os.homedir(), 'Library', 'Application Support', CLI_NAME, 'config.json');
  }
  const base = process.env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config');
  return path.join(base, CLI_NAME, 'config.json');
}

export async function loadConfig(): Promise<AppConfig> {
  const file = getConfigPath();
  let raw: string;
  try {
    raw = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { ...DEFAULT_CONFIG };
    }
    throw new IoError(
      `Could not read config file ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    throw new InputError(`Config file is not valid JSON: ${file}`);
  }
  const parsed = StoredConfigSchema.safeParse(parsedJson);
  if (!parsed.success) {
    throw new InputError(
      `Config file is invalid (${file}): ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    );
  }
  return {
    level: parsed.data.level ?? DEFAULT_CONFIG.level,
    format: parsed.data.format ?? DEFAULT_CONFIG.format,
    ...(parsed.data.domain ? { domain: parsed.data.domain } : {}),
  };
}

export async function writeConfig(config: AppConfig): Promise<string> {
  const file = getConfigPath();
  const stored: Record<string, string> = {
    level: config.level,
    format: config.format,
  };
  if (config.domain) stored.domain = config.domain;
  try {
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, `${JSON.stringify(stored, null, 2)}\n`, 'utf8');
  } catch (error) {
    throw new IoError(
      `Could not write config file ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return file;
}

export function parseConfigValue(key: ConfigKey, value: string): Level | OutputFormat | DomainId {
  const cleaned = value.trim();
  if (key === 'level') {
    const parsed = LevelSchema.safeParse(cleaned.toLowerCase());
    if (!parsed.success)
      throw new InputError('Config "level" must be one of: quick, standard, advanced.');
    return parsed.data;
  }
  if (key === 'format') {
    const parsed = FormatSchema.safeParse(cleaned.toLowerCase());
    if (!parsed.success) throw new InputError('Config "format" must be one of: markdown, json.');
    return parsed.data;
  }
  const resolved = resolveDomain(cleaned);
  if (!resolved) throw new InputError(`Unknown domain "${cleaned}".`);
  return resolved;
}

export async function setConfigValue(key: ConfigKey, value: string): Promise<AppConfig> {
  const current = await loadConfig();
  const parsedValue = parseConfigValue(key, value);
  const next: AppConfig = { ...current };
  if (key === 'level') next.level = parsedValue as Level;
  if (key === 'format') next.format = parsedValue as OutputFormat;
  if (key === 'domain') next.domain = parsedValue as DomainId;
  await writeConfig(next);
  return next;
}
