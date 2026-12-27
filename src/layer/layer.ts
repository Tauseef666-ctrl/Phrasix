import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { DomainIdSchema, type DomainId } from '../domains/ids.js';
import { LevelSchema, type Level } from '../core/schema.js';
import { runPipeline } from '../core/pipeline.js';
import { renderMarkdown } from '../output/markdown.js';
import { InputError, IoError, ValidationError } from '../core/errors.js';
import {
  ENHANCE_AGENTS,
  ENHANCED_MARKER,
  enhancePrompt,
  type EnhancementResult,
} from './enhance.js';
import {
  DEFAULT_TEAM_CONFIG,
  TEAM_MARKER,
  TeamConfigSchema,
  type DeviceProfile,
  type TeamConfig,
} from '../team/schema.js';
import { loadProjectDeviceProfile } from '../team/device.js';
import { validateTeamOutputLength } from '../team/team.js';

export { DEFAULT_TEAM_CONFIG, TeamConfigSchema };
export type { TeamConfig };

export const LAYER_DIR = '.phrasix';
export const LAYER_FILE = 'layer.json';
export const LAYER_MODES = ['off', 'ask', 'on'] as const;
export const LayerModeSchema = z.enum(LAYER_MODES);
export type LayerMode = z.output<typeof LayerModeSchema>;

export const EnhanceConfigSchema = z
  .object({
    enabled: z.boolean().default(false),
    agent: z.enum(ENHANCE_AGENTS).default('opencode'),
    agentMode: z.string().trim().min(1).default('plan'),
    timeoutMs: z.number().int().positive().max(600_000).default(120_000),
    maxChars: z.number().int().positive().max(200_000).default(12_000),
  })
  .strict();

export type EnhanceConfig = z.output<typeof EnhanceConfigSchema>;

export const DEFAULT_ENHANCE_CONFIG: EnhanceConfig = {
  enabled: false,
  agent: 'opencode',
  agentMode: 'plan',
  timeoutMs: 120_000,
  maxChars: 12_000,
};

const LayerLevelSchema = z.preprocess(
  (value) =>
    typeof value === 'string' && value.trim().toLowerCase() === 'simple' ? 'quick' : value,
  LevelSchema,
);

const RawLayerConfigSchema = z
  .object({
    mode: LayerModeSchema.optional(),
    enabled: z.boolean().optional(),
    level: LayerLevelSchema.default('standard'),
    domain: DomainIdSchema.optional(),
    enhance: EnhanceConfigSchema.optional(),
    team: TeamConfigSchema.optional(),
  })
  .strict();

export const LayerConfigSchema = z
  .object({
    mode: LayerModeSchema,
    level: LayerLevelSchema,
    domain: DomainIdSchema.optional(),
    enhance: EnhanceConfigSchema,
    team: TeamConfigSchema,
  })
  .strict();

export type LayerConfig = z.output<typeof LayerConfigSchema>;

export const DEFAULT_LAYER_CONFIG: LayerConfig = {
  mode: 'off',
  level: 'standard',
  enhance: DEFAULT_ENHANCE_CONFIG,
  team: DEFAULT_TEAM_CONFIG,
};

export interface LayerState {
  config: LayerConfig;
  file: string;
  exists: boolean;
}

export type LayerPassthroughReason =
  | 'disabled'
  | 'needs-confirmation'
  | 'recursion-guard'
  | 'invalid-config'
  | 'empty'
  | 'command'
  | 'already-compiled'
  | 'trivial'
  | 'too-short'
  | 'contains-code'
  | 'compile-error';

export type LayerApplication =
  | {
      action: 'compiled';
      text: string;
      domain: DomainId;
      level: Level;
      enhanced: boolean;
      team: boolean;
      enhancementError?: string;
    }
  | { action: 'passthrough'; text: string; reason: LayerPassthroughReason };

export interface LayerConfigPatch {
  mode?: LayerMode;
  enabled?: boolean;
  level?: Level;
  domain?: DomainId;
  enhance?: Partial<EnhanceConfig>;
  team?: Partial<TeamConfig>;
}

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

function defaultLayerConfig(): LayerConfig {
  return {
    mode: DEFAULT_LAYER_CONFIG.mode,
    level: DEFAULT_LAYER_CONFIG.level,
    enhance: { ...DEFAULT_ENHANCE_CONFIG },
    team: { ...DEFAULT_TEAM_CONFIG },
  };
}

function normalizeLayerConfig(raw: z.output<typeof RawLayerConfigSchema>): LayerConfig {
  const mode: LayerMode = raw.mode ?? (raw.enabled === true ? 'on' : 'off');
  return {
    mode,
    level: raw.level,
    ...(raw.domain ? { domain: raw.domain } : {}),
    enhance: { ...DEFAULT_ENHANCE_CONFIG, ...(raw.enhance ?? {}) },
    team: { ...DEFAULT_TEAM_CONFIG, ...(raw.team ?? {}) },
  };
}

function isDefaultTeamConfig(team: TeamConfig): boolean {
  return (
    team.enabled === DEFAULT_TEAM_CONFIG.enabled &&
    team.maxAgents === DEFAULT_TEAM_CONFIG.maxAgents &&
    team.maxRounds === DEFAULT_TEAM_CONFIG.maxRounds &&
    team.maxChars === DEFAULT_TEAM_CONFIG.maxChars
  );
}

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
      return { config: defaultLayerConfig(), file, exists: false };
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
  const parsed = RawLayerConfigSchema.safeParse(json);
  if (!parsed.success) {
    throw new InputError(
      `Layer config is invalid (${file}): ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    );
  }
  return { config: normalizeLayerConfig(parsed.data), file, exists: true };
}

export async function writeLayerConfig(cwd: string, patch: LayerConfigPatch): Promise<LayerState> {
  const current = await readLayerState(cwd);
  const mode: LayerMode =
    patch.mode ??
    (patch.enabled !== undefined ? (patch.enabled ? 'on' : 'off') : current.config.mode);
  const merged = {
    mode,
    level: patch.level ?? current.config.level,
    domain: 'domain' in patch ? patch.domain : current.config.domain,
    enhance: { ...current.config.enhance, ...(patch.enhance ?? {}) },
    team: { ...current.config.team, ...(patch.team ?? {}) },
  };
  if (merged.domain === undefined) delete merged.domain;
  const parsed = LayerConfigSchema.safeParse(merged);
  if (!parsed.success) {
    throw new InputError(
      `Layer config is invalid: ${parsed.error.issues.map((issue) => issue.message).join('; ')}`,
    );
  }
  const stored: Record<string, unknown> = {
    mode: parsed.data.mode,
    level: parsed.data.level,
    enhance: parsed.data.enhance,
  };
  if (parsed.data.domain) stored.domain = parsed.data.domain;
  if (!isDefaultTeamConfig(parsed.data.team)) stored.team = parsed.data.team;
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
  if (
    trimmed.startsWith('# Compiled Prompt') ||
    trimmed.startsWith(ENHANCED_MARKER) ||
    trimmed.startsWith(TEAM_MARKER)
  ) {
    return 'already-compiled';
  }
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

export interface LayerCompileOptions {
  device?: DeviceProfile;
  team?: boolean;
}

export function compileLayerPrompt(
  input: string,
  config: LayerConfig,
  options: LayerCompileOptions = {},
): { text: string; domain: DomainId; level: Level; team: boolean } {
  const teamEnabled = options.team ?? config.team.enabled;
  const { prompt } = runPipeline({
    input: input.trim(),
    level: config.level,
    ...(config.domain ? { domain: config.domain } : {}),
    ...(teamEnabled ? { team: { ...config.team, enabled: true } } : {}),
    ...(options.device ? { device: options.device } : {}),
  });
  const text = renderMarkdown(prompt);
  if (prompt.team) {
    const lengthError = validateTeamOutputLength(text, prompt.team);
    if (lengthError) throw new ValidationError(lengthError);
  }
  return {
    text,
    domain: prompt.domain,
    level: prompt.level,
    team: Boolean(prompt.team),
  };
}

export async function applyLayer(
  input: string,
  cwd: string = process.cwd(),
): Promise<LayerApplication> {
  if (process.env.PHRASIX_LAYER_DISABLE === '1') {
    return { action: 'passthrough', text: input, reason: 'recursion-guard' };
  }

  let state: LayerState;
  try {
    state = await readLayerState(cwd);
  } catch {
    return { action: 'passthrough', text: input, reason: 'invalid-config' };
  }
  if (state.config.mode === 'off') {
    return { action: 'passthrough', text: input, reason: 'disabled' };
  }

  const skipReason = skipReasonForInput(input);
  if (skipReason) {
    return { action: 'passthrough', text: input, reason: skipReason };
  }
  if (state.config.mode === 'ask') {
    return { action: 'passthrough', text: input, reason: 'needs-confirmation' };
  }

  try {
    const device = state.config.team.enabled ? loadProjectDeviceProfile(cwd) : undefined;
    const compiled = compileLayerPrompt(input, state.config, {
      ...(device ? { device } : {}),
    });
    if (!state.config.enhance.enabled || compiled.team) {
      return { action: 'compiled', ...compiled, enhanced: false };
    }
    const enhanced: EnhancementResult = await enhancePrompt(
      input.trim(),
      compiled.text,
      state.config.enhance,
      cwd,
    );
    if (enhanced.ok) {
      return {
        action: 'compiled',
        text: enhanced.text,
        domain: compiled.domain,
        level: compiled.level,
        enhanced: true,
        team: false,
      };
    }
    return {
      action: 'compiled',
      ...compiled,
      enhanced: false,
      enhancementError: enhanced.message,
    };
  } catch {
    return { action: 'passthrough', text: input, reason: 'compile-error' };
  }
}
