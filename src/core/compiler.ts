import { z } from 'zod';
import { DOMAIN_IDS, type DomainId } from '../domains/ids.js';
import { getDomainProfile, listDomainProfiles, resolveDomain } from '../domains/registry.js';
import { analyzeInput, detectContradictions } from './analyzer.js';
import { classifyDomain } from './classifier.js';
import { UserError } from './errors.js';
import {
  CompileRequestSchema,
  type CompiledPrompt,
  type CompileRequest,
  type Level,
} from './schema.js';
import { dedupeStrings, matchesAny, normalizeForMatch } from './text.js';
import { validatePrompt } from './validator.js';

function formatZodError(error: z.ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'Invalid input.';
  const path = issue.path.length > 0 ? `${issue.path.join('.')}: ` : '';
  return `${path}${issue.message}`;
}

function availableDomainsMessage(): string {
  return listDomainProfiles()
    .map((profile) => `${profile.id} (${profile.label})`)
    .join(', ');
}

function resolveRequestedDomain(domain: string): DomainId {
  const resolved = resolveDomain(domain);
  if (!resolved) {
    throw new UserError(
      `Unknown domain "${domain}". Available domains: ${availableDomainsMessage()}`,
    );
  }
  return resolved;
}

function relatedDomainsFor(
  domain: DomainId,
  scores: Partial<Record<DomainId, number>>,
): DomainId[] {
  return DOMAIN_IDS.filter((id) => id !== 'general' && id !== domain && (scores[id] ?? 0) > 0)
    .sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))
    .slice(0, 2);
}

export function compileRequest(request: CompileRequest): CompiledPrompt {
  const parsed = CompileRequestSchema.safeParse(request);
  if (!parsed.success) {
    throw new UserError(formatZodError(parsed.error));
  }
  const options = parsed.data;
  const input = options.input;
  const level: Level = options.level;
  const classification = classifyDomain(input);
  const domain = options.domain ? resolveRequestedDomain(options.domain) : classification.domain;
  const relatedDomains = relatedDomainsFor(domain, classification.scores);
  const profile = getDomainProfile(domain);
  const analyzed = analyzeInput(input);
  const warnings = detectContradictions(input);
  const inputLower = normalizeForMatch(input);

  const suggestionCounts =
    level === 'quick'
      ? { requirements: 2, constraints: 1 }
      : level === 'standard'
        ? { requirements: 3, constraints: 2 }
        : {
            requirements: profile.suggestedRequirements.length,
            constraints: profile.suggestedConstraints.length,
          };

  const suggestedRequirements = profile.suggestedRequirements.slice(
    0,
    suggestionCounts.requirements,
  );
  const suggestedConstraints = profile.suggestedConstraints.slice(0, suggestionCounts.constraints);

  const assumptions =
    level === 'quick'
      ? []
      : profile.assumptions
          .filter(
            (rule) => rule.whenMissing.length === 0 || !matchesAny(inputLower, rule.whenMissing),
          )
          .map((rule) => rule.text);

  const maxQuestions = level === 'quick' ? 1 : level === 'standard' ? 2 : 3;
  const questions: string[] = [];
  if (warnings.length > 0) {
    questions.push('How should the conflicting requirements in this request be resolved?');
  }
  for (const rule of profile.clarifications) {
    if (!matchesAny(inputLower, rule.askIfMissing)) {
      questions.push(rule.question);
    }
  }

  const role = level === 'quick' ? undefined : profile.role;
  const prompt: CompiledPrompt = {
    schemaVersion: '1',
    originalInput: analyzed.originalInput,
    domain,
    relatedDomains,
    level,
    goal: analyzed.goal,
    ...(role ? { role } : {}),
    context: level === 'quick' ? [] : analyzed.context,
    requirements: analyzed.requirements,
    constraints: analyzed.constraints,
    suggestedRequirements,
    suggestedConstraints,
    deliverables: level === 'quick' ? profile.deliverables.slice(0, 1) : profile.deliverables,
    assumptions: dedupeStrings(assumptions),
    edgeCases: level === 'advanced' ? profile.edgeCases : [],
    acceptanceCriteria: level === 'advanced' ? profile.acceptanceCriteria : [],
    validation: level === 'advanced' ? profile.validation : [],
    clarificationQuestions: dedupeStrings(questions).slice(0, maxQuestions),
    warnings,
  };

  const validation = validatePrompt(prompt);
  if (!validation.valid) {
    throw new Error(`Compiled prompt failed validation: ${validation.errors.join('; ')}`);
  }
  return prompt;
}
