import { z } from 'zod';
import { DomainIdSchema } from '../domains/ids.js';
import { DeviceProfileSchema, TeamOptionsSchema, TeamPlanSchema } from '../team/schema.js';

export const LEVELS = ['quick', 'standard', 'advanced'] as const;
export const LevelSchema = z.enum(LEVELS);
export type Level = (typeof LEVELS)[number];

export const FORMATS = ['markdown', 'json'] as const;
export const FormatSchema = z.enum(FORMATS);
export type OutputFormat = (typeof FORMATS)[number];

export const CompileRequestSchema = z.object({
  input: z.string().trim().min(1, 'Input must not be empty.'),
  level: LevelSchema.default('standard'),
  domain: z.string().trim().min(1).optional(),
  team: TeamOptionsSchema.optional(),
  device: DeviceProfileSchema.optional(),
});

export type CompileRequest = z.input<typeof CompileRequestSchema>;

export const CompiledPromptSchema = z.object({
  schemaVersion: z.literal('1'),
  originalInput: z.string().min(1),
  domain: DomainIdSchema,
  relatedDomains: z.array(DomainIdSchema),
  level: LevelSchema,
  goal: z.string().min(1),
  role: z.string().optional(),
  context: z.array(z.string()),
  requirements: z.array(z.string()),
  constraints: z.array(z.string()),
  suggestedRequirements: z.array(z.string()),
  suggestedConstraints: z.array(z.string()),
  deliverables: z.array(z.string()),
  assumptions: z.array(z.string()),
  edgeCases: z.array(z.string()),
  acceptanceCriteria: z.array(z.string()),
  validation: z.array(z.string()),
  team: TeamPlanSchema.optional(),
});

export type CompiledPrompt = z.infer<typeof CompiledPromptSchema>;
