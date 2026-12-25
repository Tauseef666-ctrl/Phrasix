import { DOMAIN_IDS, type DomainId } from '../domains/ids.js';
import type { CompiledPrompt, Level } from './schema.js';
import type { AnalyzedRequest, PromptEnrichment } from './types.js';

export interface CompiledPromptParts {
  analyzed: AnalyzedRequest;
  domain: DomainId;
  relatedDomains: DomainId[];
  level: Level;
  enrichment: PromptEnrichment;
}

export function relatedDomainsFor(
  domain: DomainId,
  scores: Partial<Record<DomainId, number>>,
): DomainId[] {
  return DOMAIN_IDS.filter((id) => id !== 'general' && id !== domain && (scores[id] ?? 0) > 0)
    .sort((a, b) => (scores[b] ?? 0) - (scores[a] ?? 0))
    .slice(0, 2);
}

export function compilePrompt(parts: CompiledPromptParts): CompiledPrompt {
  const { analyzed, domain, relatedDomains, level, enrichment } = parts;
  return {
    schemaVersion: '1',
    originalInput: analyzed.originalInput,
    domain,
    relatedDomains,
    level,
    goal: analyzed.goal,
    ...(enrichment.role ? { role: enrichment.role } : {}),
    context: level === 'quick' ? [] : analyzed.context,
    requirements: analyzed.requirements,
    constraints: analyzed.constraints,
    suggestedRequirements: enrichment.suggestedRequirements,
    suggestedConstraints: enrichment.suggestedConstraints,
    deliverables: enrichment.deliverables,
    assumptions: enrichment.assumptions,
    edgeCases: enrichment.edgeCases,
    acceptanceCriteria: enrichment.acceptanceCriteria,
    validation: enrichment.validation,
  };
}
