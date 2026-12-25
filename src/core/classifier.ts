import { DOMAIN_IDS, type DomainId } from '../domains/ids.js';
import { DOMAIN_PROFILES } from '../domains/registry.js';
import { matchesTerm, normalizeForMatch } from './text.js';

export interface ClassificationResult {
  domain: DomainId;
  relatedDomains: DomainId[];
  scores: Partial<Record<DomainId, number>>;
}

function keywordWeight(keyword: string): number {
  return keyword.trim().split(/\s+/).length;
}

export function classifyDomain(input: string): ClassificationResult {
  const text = normalizeForMatch(input);
  const scores: Partial<Record<DomainId, number>> = {};
  for (const id of DOMAIN_IDS) {
    if (id === 'general') continue;
    const profile = DOMAIN_PROFILES[id];
    let score = 0;
    for (const keyword of profile.keywords) {
      if (matchesTerm(text, keyword)) {
        score += keywordWeight(keyword);
      }
    }
    if (score > 0) scores[id] = score;
  }

  const ranked = DOMAIN_IDS.filter((id) => id !== 'general' && (scores[id] ?? 0) > 0).sort(
    (a, b) => {
      const diff = (scores[b] ?? 0) - (scores[a] ?? 0);
      if (diff !== 0) return diff;
      return DOMAIN_IDS.indexOf(a) - DOMAIN_IDS.indexOf(b);
    },
  );

  const primary = ranked[0] ?? 'general';
  const relatedDomains = ranked.filter((id) => id !== primary).slice(0, 2);
  return { domain: primary, relatedDomains, scores };
}
