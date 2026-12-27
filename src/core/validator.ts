import { CompiledPromptSchema, type CompiledPrompt, type OutputFormat } from './schema.js';
import { normalizeForMatch } from './text.js';
import { validateTeamPlan } from '../team/validate.js';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

const LIST_FIELDS = [
  'context',
  'requirements',
  'constraints',
  'suggestedRequirements',
  'suggestedConstraints',
  'deliverables',
  'assumptions',
  'edgeCases',
  'acceptanceCriteria',
  'validation',
] as const;

export function validatePrompt(value: unknown): ValidationResult {
  const parsed = CompiledPromptSchema.safeParse(value);
  if (!parsed.success) {
    return {
      valid: false,
      errors: parsed.error.issues.map((issue) => {
        const path = issue.path.length > 0 ? issue.path.join('.') : 'prompt';
        return `${path}: ${issue.message}`;
      }),
    };
  }

  const prompt: CompiledPrompt = parsed.data;
  const errors: string[] = [];
  const originalNormalized = normalizeForMatch(prompt.originalInput);
  const goalNormalized = normalizeForMatch(prompt.goal);
  if (!goalNormalized) {
    errors.push('goal: must not be empty');
  } else if (!originalNormalized.includes(goalNormalized)) {
    errors.push('goal: must preserve wording from the original input');
  }

  for (const field of LIST_FIELDS) {
    const list = prompt[field];
    if (list.some((item) => !item.trim())) {
      errors.push(`${field}: must not contain empty items`);
    }
    const normalized = list.map((item) => item.toLowerCase());
    if (new Set(normalized).size !== normalized.length) {
      errors.push(`${field}: must not contain duplicates`);
    }
  }

  if (prompt.team) {
    for (const error of validateTeamPlan(prompt.team)) {
      errors.push(`team: ${error}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateRenderedOutput(content: string, format: OutputFormat): ValidationResult {
  if (!content.trim()) return { valid: false, errors: ['output: must not be empty'] };
  if (format === 'json') {
    try {
      const parsed: unknown = JSON.parse(content);
      return validatePrompt(parsed);
    } catch (error) {
      return {
        valid: false,
        errors: [
          `output: invalid JSON (${error instanceof Error ? error.message : String(error)})`,
        ],
      };
    }
  }
  if (!content.includes('## Goal')) {
    return { valid: false, errors: ['output: Markdown must include a Goal section'] };
  }
  return { valid: true, errors: [] };
}
