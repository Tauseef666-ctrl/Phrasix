import { z } from 'zod';

export const TEAM_MARKER = '<!-- phrasix:team -->';

export const TEAM_DETAIL_LEVELS = ['concise', 'detailed', 'comprehensive'] as const;
export const TeamDetailSchema = z.enum(TEAM_DETAIL_LEVELS);
export type TeamDetail = z.output<typeof TeamDetailSchema>;

export const DEVICE_AGENTS = ['opencode', 'kilo', 'freebuff'] as const;
export const DEVICE_TOOLS = [
  'git',
  'node',
  'npm',
  'pnpm',
  'yarn',
  'bun',
  'python',
  'python3',
  'uv',
  'docker',
] as const;

const DeviceAgentSchema = z.enum(DEVICE_AGENTS);
const DeviceToolSchema = z.enum(DEVICE_TOOLS);
const SafeNoteSchema = z.string().trim().min(1).max(240);

export const DeviceReportSchema = z
  .object({
    platform: z.string().trim().min(1).max(40).optional(),
    arch: z.string().trim().min(1).max(40).optional(),
    release: z.string().trim().min(1).max(80).optional(),
    cpuCount: z.number().int().min(1).max(1024).optional(),
    memoryGb: z.number().positive().max(4096).optional(),
    freeMemoryGb: z.number().nonnegative().max(4096).optional(),
    terminal: z.boolean().optional(),
    node: z.string().trim().min(1).max(40).optional(),
    agents: z.array(DeviceAgentSchema).max(10).optional(),
    tools: z.array(DeviceToolSchema).max(30).optional(),
    gpu: z.string().trim().min(1).max(160).optional(),
    diskFreeGb: z.number().nonnegative().max(1_048_576).optional(),
    contextWindowTokens: z.number().int().positive().max(100_000_000).optional(),
    notes: z.array(SafeNoteSchema).max(10).optional(),
  })
  .strict();

export type DeviceReport = z.output<typeof DeviceReportSchema>;

export const DEVICE_PROFILE_SOURCES = ['detected', 'ai-reported', 'detected+ai'] as const;
export const DeviceProfileSourceSchema = z.enum(DEVICE_PROFILE_SOURCES);
export const DEVICE_CONFIDENCES = ['high', 'medium', 'low'] as const;
export const DeviceConfidenceSchema = z.enum(DEVICE_CONFIDENCES);
export type DeviceConfidence = z.output<typeof DeviceConfidenceSchema>;

const DeviceProfileBaseSchema = DeviceReportSchema.extend({
  schemaVersion: z.literal('1'),
  source: DeviceProfileSourceSchema,
  confidence: DeviceConfidenceSchema.optional(),
  agents: z.array(DeviceAgentSchema).max(10).default([]),
  tools: z.array(DeviceToolSchema).max(30).default([]),
  notes: z.array(SafeNoteSchema).max(10).default([]),
}).strict();

export const DeviceProfileSchema = DeviceProfileBaseSchema.transform((profile) => ({
  ...profile,
  confidence: profile.confidence ?? (profile.source === 'ai-reported' ? 'medium' : 'high'),
}));

export type DeviceProfile = z.output<typeof DeviceProfileSchema>;

export const TeamConfigSchema = z
  .object({
    enabled: z.boolean().default(false),
    maxAgents: z.number().int().min(2).max(8).default(5),
    maxRounds: z.number().int().min(1).max(3).default(1),
    maxChars: z.number().int().positive().max(200_000).default(60_000),
  })
  .strict();

export type TeamConfig = z.output<typeof TeamConfigSchema>;

export const DEFAULT_TEAM_CONFIG: TeamConfig = {
  enabled: false,
  maxAgents: 5,
  maxRounds: 1,
  maxChars: 60_000,
};

export const TeamOptionsSchema = z
  .object({
    enabled: z.boolean().default(false),
    maxAgents: z.number().int().min(2).max(8).default(DEFAULT_TEAM_CONFIG.maxAgents),
    maxRounds: z.number().int().min(1).max(3).default(DEFAULT_TEAM_CONFIG.maxRounds),
    maxChars: z.number().int().positive().max(200_000).default(DEFAULT_TEAM_CONFIG.maxChars),
  })
  .strict();

export type TeamOptions = z.output<typeof TeamOptionsSchema>;

export const TeamRoleKindSchema = z.enum([
  'orchestrator',
  'architect',
  'implementer',
  'verifier',
  'reviewer',
]);
export type TeamRoleKind = z.output<typeof TeamRoleKindSchema>;

export const TeamRoleSchema = z.object({
  id: z.string().trim().min(1),
  name: z.string().trim().min(1),
  kind: TeamRoleKindSchema,
  mission: z.string().trim().min(1),
  responsibilities: z.array(z.string().trim().min(1)).min(1),
  inputs: z.array(z.string().trim().min(1)).min(1),
  outputs: z.array(z.string().trim().min(1)).min(1),
  constraints: z.array(z.string().trim().min(1)).min(1),
});
export type TeamRole = z.output<typeof TeamRoleSchema>;

export const TeamTaskSchema = z.object({
  id: z.string().trim().min(1),
  title: z.string().trim().min(1),
  roleId: z.string().trim().min(1),
  dependsOn: z.array(z.string().trim().min(1)),
  owns: z.array(z.string().trim().min(1)).min(1),
  readOnly: z.array(z.string().trim().min(1)),
  forbidden: z.array(z.string().trim().min(1)).min(1),
  deliverables: z.array(z.string().trim().min(1)).min(1),
  acceptance: z.array(z.string().trim().min(1)).min(1),
});
export type TeamTask = z.output<typeof TeamTaskSchema>;

export const TeamHandoffSchema = z.object({
  format: z.literal('json'),
  requiredFields: z.array(z.string().trim().min(1)).min(1),
  rules: z.array(z.string().trim().min(1)).min(1),
});
export type TeamHandoff = z.output<typeof TeamHandoffSchema>;

export const TeamSectionSchema = z.object({
  title: z.string().trim().min(1),
  items: z.array(z.string().trim().min(1)).min(1),
});
export type TeamSection = z.output<typeof TeamSectionSchema>;

export const TeamDeviceSchema = z.object({
  source: z.enum(['none', ...DEVICE_PROFILE_SOURCES]),
  confidence: z.enum(['none', ...DEVICE_CONFIDENCES]),
  platform: z.string().optional(),
  arch: z.string().optional(),
  cpuCount: z.number().int().positive().optional(),
  memoryGb: z.number().positive().optional(),
  agents: z.array(DeviceAgentSchema),
  tools: z.array(DeviceToolSchema),
  gpu: z.string().optional(),
  contextWindowTokens: z.number().int().positive().optional(),
  notes: z.array(SafeNoteSchema),
  recommendedParallelAgents: z.number().int().min(1).max(8),
  maxParallelAgents: z.number().int().min(1).max(8),
});
export type TeamDevice = z.output<typeof TeamDeviceSchema>;

export const TeamPlanSchema = z.object({
  schemaVersion: z.literal('1'),
  detail: TeamDetailSchema,
  maxAgents: z.number().int().min(2).max(8),
  maxRounds: z.number().int().min(1).max(3),
  maxChars: z.number().int().positive().max(200_000),
  device: TeamDeviceSchema,
  roles: z.array(TeamRoleSchema).min(2),
  tasks: z.array(TeamTaskSchema).min(1),
  handoff: TeamHandoffSchema,
  protocol: z.array(z.string().trim().min(1)).min(1),
  sections: z.array(TeamSectionSchema).min(1),
  definitionOfDone: z.array(z.string().trim().min(1)).min(1),
});
export type TeamPlan = z.output<typeof TeamPlanSchema>;
