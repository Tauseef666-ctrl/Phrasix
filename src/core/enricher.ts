import type { DomainProfile } from '../domains/types.js';
import type { Level } from './schema.js';
import { dedupeStrings, matchesAny, normalizeForMatch } from './text.js';
import type { AnalyzedRequest, PromptEnrichment } from './types.js';

export function enrichPrompt(
  profile: DomainProfile,
  analyzed: AnalyzedRequest,
  level: Level,
  warnings: string[],
): PromptEnrichment {
  const inputLower = normalizeForMatch(analyzed.originalInput);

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

  return {
    ...(role ? { role } : {}),
    suggestedRequirements,
    suggestedConstraints,
    deliverables: level === 'quick' ? profile.deliverables.slice(0, 1) : profile.deliverables,
    assumptions: dedupeStrings(assumptions),
    edgeCases: level === 'advanced' ? profile.edgeCases : [],
    acceptanceCriteria: level === 'advanced' ? profile.acceptanceCriteria : [],
    validation: level === 'advanced' ? profile.validation : [],
    clarificationQuestions: dedupeStrings(questions).slice(0, maxQuestions),
  };
}
