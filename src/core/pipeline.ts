import { z } from 'zod';
import type { DomainId } from '../domains/ids.js';
import { getDomainProfile, listDomainProfiles, resolveDomain } from '../domains/registry.js';
import { analyzeInput, detectContradictions } from './analyzer.js';
import { classifyDomain } from './classifier.js';
import { compilePrompt, relatedDomainsFor } from './compiler.js';
import { enrichPrompt } from './enricher.js';
import { InputError, ValidationError } from './errors.js';
import { CompileRequestSchema, type CompiledPrompt, type CompileRequest } from './schema.js';
import type { CompileResult } from './types.js';
import { validatePrompt } from './validator.js';
import { buildTeamPlan } from '../team/team.js';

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
    throw new InputError(
      `Unknown domain "${domain}". Available domains: ${availableDomainsMessage()}`,
    );
  }
  return resolved;
}

export function runPipeline(request: CompileRequest): CompileResult {
  const parsed = CompileRequestSchema.safeParse(request);
  if (!parsed.success) {
    throw new InputError(formatZodError(parsed.error));
  }
  const options = parsed.data;
  const input = options.input;
  const level = options.level;

  const classification = classifyDomain(input);
  const domain = options.domain ? resolveRequestedDomain(options.domain) : classification.domain;
  const relatedDomains = relatedDomainsFor(domain, classification.scores);
  const profile = getDomainProfile(domain);
  const analyzed = analyzeInput(input);
  const warnings = detectContradictions(input);
  const enrichment = enrichPrompt(profile, analyzed, level, warnings);
  const basePrompt = compilePrompt({ analyzed, domain, relatedDomains, level, enrichment });
  const teamOptions = options.team?.enabled ? options.team : undefined;
  const prompt: CompiledPrompt = teamOptions
    ? {
        ...basePrompt,
        team: buildTeamPlan({
          prompt: basePrompt,
          profile,
          options: teamOptions,
          ...(options.device ? { device: options.device } : {}),
        }),
      }
    : basePrompt;

  const validation = validatePrompt(prompt);
  if (!validation.valid) {
    throw new ValidationError(`Compiled prompt failed validation: ${validation.errors.join('; ')}`);
  }

  return {
    prompt,
    diagnostics: {
      warnings,
      clarificationQuestions: enrichment.clarificationQuestions,
    },
  };
}

export function compileRequest(request: CompileRequest): CompiledPrompt {
  return runPipeline(request).prompt;
}
