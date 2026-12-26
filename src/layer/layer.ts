import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { DomainIdSchema, type DomainId } from '../domains/ids.js';
import { LevelSchema, type Level } from '../core/schema.js';
import { runPipeline } from '../core/pipeline.js';
import { renderMarkdown } from '../output/markdown.js';
import { InputError, IoError } from '../core/errors.js';

export const LAYER_DIR = '.phrasix';
export const LAYER_FILE = 'layer.json';

export const LayerConfigSchema = z
  .object({
    enabled: z.boolean().default(false),
    level: LevelSchema.default('standard'),
    domain: DomainIdSchema.optional(),
  })
  .strict();

export type LayerConfig = z.output<typeof LayerConfigSchema>;

export const DEFAULT_LAYER_CONFIG: LayerConfig = {
  enabled: false,
  level: 'standard',
};

export interface LayerState {
  config: LayerConfig;
  file: string;
  exists: boolean;
}

export type LayerPassthroughReason =
  | 'disabled'
  | 'invalid-config'
  | 'empty'
  | 'command'
  | 'already-compiled'
  | 'trivial'
  | 'too-short'
  | 'contains-code'
  | 'compile-error';

export type LayerApplication =
  | { action: 'compiled'; text: string; domain: DomainId; level: Level }
  | { action: 'passthrough'; text: string; reason: LayerPassthroughReason };

const TRIVIAL_MESSAGES = new Set([
  'yes',
  'yes please',
  'no',
  'no thanks',
  'y',
  'n',
  'ok',
  'okay',
  'sure',
  'sounds good',
  'looks good',
  'continue',
  'continue please',
  'please continue',
  'keep going',
  'go on',
  'go ahead',
  'go for it',
  'proceed',
  'do it',
  'do that',
  'thanks',
  'thank you',
  'done',
  'stop',
  'cancel',
  'retry',
  'try again',
  'lgtm',
  'k',
  'kk',
]);

export function getLayerFilePath(cwd: string = process.cwd()): string {
  const start = path.resolve(cwd);
  let current = start;
  while (true) {
    const candidate = path.join(current, LAYER_DIR, LAYER_FILE);
    if (existsSync(candidate)) return candidate;
    const parent = path.dirname(current);
    if (parent === current) return path.join(start, LAYER_DIR, LAYER_FILE);
    current = parent;
  }
}

export async function readLayerState(cwd: string = process.cwd()): Promise<LayerState> {
  const file = getLayerFilePath(cwd);
  let raw: string;
  try {
    raw = await readFile(file, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      return { config: { ...DEFAULT_LAYER_CONFIG }, file, exists: false };
    }
    throw new IoError(
      `Could not read layer config ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new InputError(`Layer config is not valid JSON: ${file}`);
  }
  const parsed = LayerConfigSchema.safeParse(json);
  if (!parsed.success) {
    throw new InputError(
      `Layer config is invalid (${file}): ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    );
  }
  return { config: parsed.data, file, exists: true };
}

export async function writeLayerConfig(
  cwd: string,
  patch: Partial<Pick<LayerConfig, 'enabled' | 'level' | 'domain'>>,
): Promise<LayerState> {
  const current = await readLayerState(cwd);
  const merged = { ...current.config, ...patch };
  if (merged.domain === undefined) delete merged.domain;
  const parsed = LayerConfigSchema.safeParse(merged);
  if (!parsed.success) {
    throw new InputError(
      `Layer config is invalid: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    );
  }
  const stored: Record<string, unknown> = {
    enabled: parsed.data.enabled,
    level: parsed.data.level,
  };
  if (parsed.data.domain) stored.domain = parsed.data.domain;
  try {
    await mkdir(path.dirname(current.file), { recursive: true });
    await writeFile(current.file, `${JSON.stringify(stored, null, 2)}\n`, 'utf8');
  } catch (error) {
    throw new IoError(
      `Could not write layer config ${current.file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return { config: parsed.data, file: current.file, exists: true };
}

export function skipReasonForInput(input: string): LayerPassthroughReason | undefined {
  const trimmed = input.trim();
  if (!trimmed) return 'empty';
  if (trimmed.startsWith('/') || trimmed.startsWith('!')) return 'command';
  if (trimmed.startsWith('# Compiled Prompt')) return 'already-compiled';
  if (trimmed.includes('```')) return 'contains-code';

  const normalized = trimmed
    .toLowerCase()
    .replace(/[.!?,;:]+$/g, '')
    .replace(/\s+/g, ' ');
  if (TRIVIAL_MESSAGES.has(normalized)) return 'trivial';

  const words = normalized.split(' ').filter(Boolean);
  if (words.length < 2) return 'too-short';
  return undefined;
}

export async function applyLayer(
  input: string,
  cwd: string = process.cwd(),
): Promise<LayerApplication> {
  let state: LayerState;
  try {
    state = await readLayerState(cwd);
  } catch {
    return { action: 'passthrough', text: input, reason: 'invalid-config' };
  }
  if (!state.config.enabled) {
    return { action: 'passthrough', text: input, reason: 'disabled' };
  }

  const skipReason = skipReasonForInput(input);
  if (skipReason) {
    return { action: 'passthrough', text: input, reason: skipReason };
  }

  try {
    const trimmed = input.trim();
    const { prompt } = runPipeline({
      input: trimmed,
      level: state.config.level,
      ...(state.config.domain ? { domain: state.config.domain } : {}),
    });
    return {
      action: 'compiled',
      text: renderMarkdown(prompt),
      domain: prompt.domain,
      level: prompt.level,
    };
  } catch {
    return { action: 'passthrough', text: input, reason: 'compile-error' };
  }
}
