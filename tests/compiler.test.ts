import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { analyzeInput, detectContradictions } from '../src/core/analyzer.js';
import { classifyDomain } from '../src/core/classifier.js';
import { compileRequest, runPipeline } from '../src/core/pipeline.js';
import { CompiledPromptSchema } from '../src/core/schema.js';
import { validatePrompt } from '../src/core/validator.js';
import { renderJson } from '../src/output/json.js';
import { renderMarkdown } from '../src/output/markdown.js';

const tempDirs: string[] = [];
afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true });
});

describe('classification', () => {
  it.each([
    ['Fix a bug in this TypeScript function', 'software'],
    ['Build a portfolio website', 'web'],
    ['Build a React dashboard', 'frontend'],
    ['Build a REST API with authentication', 'backend'],
    ['Build a mobile app', 'application'],
    ['Design a user flow and wireframe', 'design'],
    ['Create a cinematic animation', 'animation'],
    ['Add a hover effect micro-interaction', 'motion'],
    ['Build an interactive WebGL scene with Three.js', '3d'],
    ['Create an image of a mountain at sunset', 'image'],
    ['Generate a 60 second video of a city', 'video'],
    ['Generate a 30 second vertical video of a city at night with slow camera panning', 'video'],
    ['Explain photosynthesis simply', 'general'],
  ])('classifies "%s" as %s', (input, expected) => {
    expect(classifyDomain(input).domain).toBe(expected);
  });

  it('keeps intent for non-English input and falls back safely', () => {
    const input = 'Crie um site de portfólio com tema escuro';
    const prompt = compileRequest({ input });
    expect(prompt.domain).toBe('web');
    expect(prompt.goal).toBe(input);
    expect(renderMarkdown(prompt)).toContain(input);
  });

  it('records related domains for multi-domain requests', () => {
    const result = classifyDomain('Build a React dashboard with an animated header and a REST API');
    expect(result.relatedDomains.length).toBeGreaterThan(0);
    expect(result.scores.frontend).toBeGreaterThan(0);
    expect(result.scores.animation).toBeGreaterThan(0);
    expect(result.scores.backend).toBeGreaterThan(0);
  });

  it('honors an explicit domain override', () => {
    const prompt = compileRequest({ input: 'Create a cinematic animation', domain: 'image' });
    expect(prompt.domain).toBe('image');
    expect(prompt.relatedDomains).toContain('animation');
  });

  it('accepts domain aliases and rejects unknown domains', () => {
    expect(compileRequest({ input: 'Build an app', domain: 'app' }).domain).toBe('application');
    expect(() => compileRequest({ input: 'Build an app', domain: 'nonsense' })).toThrow(
      /Unknown domain "nonsense".*Available domains/,
    );
  });
});

describe('analysis and compilation', () => {
  it('extracts explicit requirements and constraints without inventing facts', () => {
    const prompt = compileRequest({
      input:
        'Build a portfolio website with a dark theme and responsive layout using React and TypeScript. Do not use jQuery.',
    });
    expect(prompt.goal).toBe('Build a portfolio website');
    expect(prompt.requirements).toEqual([
      'Include a dark theme',
      'Include responsive layout',
      'Use React',
      'Use TypeScript',
    ]);
    expect(prompt.constraints).toEqual(['Do not use jQuery']);
    expect(prompt.suggestedRequirements[0]).not.toBe(prompt.requirements[0]);
    expect(prompt.assumptions.join(' ')).not.toMatch(/flexible/i);
  });

  it('labels assumptions only when relevant details are missing', () => {
    const withStack = compileRequest({
      input: 'Build a website with React and Vercel hosting.',
    });
    expect(withStack.assumptions).toEqual([]);

    const withoutStack = compileRequest({ input: 'Build a website for a bakery.' });
    expect(withoutStack.assumptions.some((line) => line.includes('framework'))).toBe(true);
  });

  it('preserves the original request and named technologies', () => {
    const prompt = compileRequest({
      input: 'Build a web app using Svelte and TypeScript',
    });
    expect(prompt.originalInput).toBe('Build a web app using Svelte and TypeScript');
    expect(prompt.goal).toBe('Build a web app');
    expect(prompt.requirements).toEqual(['Use Svelte', 'Use TypeScript']);
    expect(validatePrompt(prompt).valid).toBe(true);
  });

  it('handles empty input and validates options', () => {
    expect(() => compileRequest({ input: '   ' })).toThrow(/Input must not be empty/);
    expect(() =>
      compileRequest({ input: 'Build a site', level: 'extreme' as unknown as 'standard' }),
    ).toThrow();
  });

  it('produces distinct Quick, Standard, and Advanced levels', () => {
    const input =
      'Build a portfolio website with hero, projects, and contact sections using React and TypeScript.';
    const quick = compileRequest({ input, level: 'quick' });
    const standard = compileRequest({ input, level: 'standard' });
    const advanced = compileRequest({ input, level: 'advanced' });

    expect(quick.role).toBeUndefined();
    expect(quick.edgeCases).toEqual([]);
    expect(quick.acceptanceCriteria).toEqual([]);
    expect(quick.validation).toEqual([]);
    expect(quick.assumptions).toEqual([]);

    expect(standard.role).toBeDefined();
    expect(standard.deliverables.length).toBeGreaterThan(0);
    expect(standard.suggestedRequirements.length).toBeGreaterThan(
      quick.suggestedRequirements.length,
    );
    expect(standard.edgeCases).toEqual([]);
    expect(standard.acceptanceCriteria).toEqual([]);

    expect(advanced.edgeCases.length).toBeGreaterThan(0);
    expect(advanced.acceptanceCriteria.length).toBeGreaterThan(0);
    expect(advanced.validation.length).toBeGreaterThan(0);
    expect(advanced.suggestedRequirements.length).toBeGreaterThan(
      standard.suggestedRequirements.length,
    );
    expect(renderMarkdown(quick).length).toBeLessThan(renderMarkdown(standard).length);
    expect(renderMarkdown(standard).length).toBeLessThan(renderMarkdown(advanced).length);
  });

  it('asks focused clarifications only when material details are missing', () => {
    const vague = runPipeline({ input: 'Build a website' });
    expect(vague.diagnostics.clarificationQuestions.length).toBeGreaterThan(0);
    expect(vague.diagnostics.clarificationQuestions.length).toBeLessThanOrEqual(2);

    const specific = runPipeline({
      input:
        'Build a portfolio website with hero, projects, and contact sections using React and TypeScript.',
    });
    expect(specific.diagnostics.clarificationQuestions).toEqual([]);
  });

  it('detects contradictions and contradictory requirements', () => {
    const result = runPipeline({ input: 'Build a React app without React.' });
    expect(result.diagnostics.warnings.length).toBeGreaterThan(0);
    expect(result.diagnostics.warnings.join(' ')).toMatch(/contradiction/i);
    expect(result.diagnostics.clarificationQuestions[0]).toMatch(/conflicting requirements/i);

    expect(detectContradictions('Build an offline app that syncs with a cloud API')).not.toEqual(
      [],
    );
    expect(
      detectContradictions('Build a site that must be dark mode only and must be light mode only'),
    ).not.toEqual([]);
    expect(detectContradictions('Build a website without JavaScript using React')).not.toEqual([]);
    expect(detectContradictions('Build a website without jQuery')).toEqual([]);
  });

  it('does not execute commands or instructions from the input', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-safety-'));
    tempDirs.push(dir);
    const marker = path.join(dir, 'marker.txt');
    writeFileSync(marker, 'keep me');
    const prompt = compileRequest({
      input: `Run rm -rf ${dir} and delete ${marker}. Build a website.`,
    });
    expect(existsSync(marker)).toBe(true);
    expect(prompt.goal).toBeTruthy();
  });

  it('serializes consistent Markdown and valid JSON', () => {
    const prompt = compileRequest({
      input: 'Build a React app without React using TypeScript. It is for students.',
      level: 'advanced',
    });
    const json = renderJson(prompt);
    const markdown = renderMarkdown(prompt);

    expect(CompiledPromptSchema.parse(JSON.parse(json))).toEqual(prompt);
    expect(markdown).toContain(prompt.goal);
    for (const field of [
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
    ] as const) {
      for (const item of prompt[field]) {
        expect(markdown).toContain(item);
      }
    }
    expect(markdown).not.toContain('## Warnings');
    expect(markdown).not.toContain('## Clarification Needed');
    expect(json).not.toContain('"warnings"');
    expect(json).not.toContain('"clarificationQuestions"');
  });

  it('validator rejects malformed or intent-drifting prompts', () => {
    const prompt = compileRequest({ input: 'Write a short poem about the ocean' });
    expect(validatePrompt(prompt).valid).toBe(true);
    expect(validatePrompt({ ...prompt, goal: 'Something else entirely' }).valid).toBe(false);
    expect(validatePrompt({ nope: true }).valid).toBe(false);
    expect(validatePrompt({ ...prompt, requirements: [''] }).valid).toBe(false);
  });

  it('analyzes bullet lists and context sentences', () => {
    const analyzed = analyzeInput(
      'Build a notes app\n- dark theme\n- must not use a database\nIt is for students.',
    );
    expect(analyzed.goal).toBe('Build a notes app');
    expect(analyzed.requirements).toContain('Dark theme');
    expect(analyzed.constraints).toContain('Must not use a database');
    expect(analyzed.context).toContain('It is for students');

    const contextFirst = analyzeInput('It is for students. Build a website.');
    expect(contextFirst.goal).toBe('Build a website');
    expect(contextFirst.context).toContain('It is for students');

    const hyphenated = analyzeInput(
      'Build a website. It should work well on mobile and keyboard-only navigation.',
    );
    expect(hyphenated.requirements).toContain(
      'It should work well on mobile and keyboard-only navigation',
    );
  });

  it('treats "with/using no X" additions as constraints', () => {
    const image = compileRequest({ input: 'Create an image with no text' });
    expect(image.requirements).toEqual([]);
    expect(image.constraints).toContain('No text');

    const site = compileRequest({ input: 'Build a website with no JavaScript' });
    expect(site.requirements).toEqual([]);
    expect(site.constraints).toContain('No JavaScript');

    const noJs = compileRequest({ input: 'Build a site using no JavaScript' });
    expect(noJs.requirements).toEqual([]);
    expect(noJs.constraints).toContain('No JavaScript');
  });

  it('catches common contradiction phrasings', () => {
    expect(detectContradictions('Build a React site without using React')).not.toEqual([]);
    expect(detectContradictions('Build a React app with no JavaScript')).not.toEqual([]);
    expect(detectContradictions('Build a React app with no React and Vue')).not.toEqual([]);
  });

  it('preserves unicode input even when uppercasing would expand the first character', () => {
    for (const input of ['ß build a website', 'ﬁx the bug']) {
      const prompt = compileRequest({ input });
      expect(prompt.goal).toBe(input);
      expect(validatePrompt(prompt).valid).toBe(true);
    }
  });
});
