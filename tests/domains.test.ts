import { describe, expect, it } from 'vitest';
import { compileRequest } from '../src/core/pipeline.js';
import { DOMAIN_IDS } from '../src/domains/ids.js';
import { DOMAIN_PROFILES, listDomainProfiles, resolveDomain } from '../src/domains/registry.js';

describe('domain registry', () => {
  it('registers a complete profile for every domain ID', () => {
    expect(listDomainProfiles().map((profile) => profile.id)).toEqual([...DOMAIN_IDS]);
    for (const id of DOMAIN_IDS) {
      const profile = DOMAIN_PROFILES[id];
      expect(profile.id).toBe(id);
      expect(profile.label.trim()).not.toBe('');
      expect(profile.description.trim()).not.toBe('');
      expect(profile.role.trim()).not.toBe('');
      expect(profile.suggestedRequirements.length).toBeGreaterThan(0);
      expect(profile.suggestedConstraints.length).toBeGreaterThan(0);
      expect(profile.deliverables.length).toBeGreaterThan(0);
      expect(profile.edgeCases.length).toBeGreaterThan(0);
      expect(profile.acceptanceCriteria.length).toBeGreaterThan(0);
      expect(profile.validation.length).toBeGreaterThan(0);
      if (id !== 'general') expect(profile.keywords.length).toBeGreaterThan(0);
    }
  });

  it('has non-empty clarification and assumption rules', () => {
    for (const profile of listDomainProfiles()) {
      for (const rule of profile.clarifications) {
        expect(rule.question.trim()).not.toBe('');
        expect(rule.askIfMissing.length).toBeGreaterThan(0);
      }
      for (const rule of profile.assumptions) {
        expect(rule.text.trim()).not.toBe('');
      }
    }
  });

  it('resolves every domain ID and compiles with an explicit override', () => {
    for (const id of DOMAIN_IDS) {
      expect(resolveDomain(id)).toBe(id);
      const prompt = compileRequest({ input: 'Build something useful', domain: id });
      expect(prompt.domain).toBe(id);
    }
  });
});
