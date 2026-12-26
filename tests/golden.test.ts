import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { compileRequest } from '../src/core/pipeline.js';
import type { CompileRequest } from '../src/core/schema.js';
import { CompiledPromptSchema } from '../src/core/schema.js';
import { renderJson } from '../src/output/json.js';
import { renderMarkdown } from '../src/output/markdown.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const portfolioInput =
  'Build a portfolio website with hero, projects, and contact sections using React and TypeScript. It should work well on mobile and keyboard-only navigation.';

const cases: Array<{
  file: string;
  request: CompileRequest;
  format: 'markdown' | 'json';
}> = [
  {
    file: 'animation-quick.md',
    request: { input: 'Create a cinematic animation', level: 'quick' },
    format: 'markdown',
  },
  {
    file: 'portfolio-standard.md',
    request: { input: portfolioInput, level: 'standard' },
    format: 'markdown',
  },
  {
    file: 'portfolio-advanced.json',
    request: { input: portfolioInput, level: 'advanced' },
    format: 'json',
  },
  {
    file: 'image-quick.md',
    request: { input: 'Create an image of a mountain at sunset with no text', level: 'quick' },
    format: 'markdown',
  },
  {
    file: 'api-advanced.md',
    request: {
      input:
        'Build a REST API with authentication and rate limiting using Node.js and PostgreSQL. Do not use an ORM.',
      level: 'advanced',
    },
    format: 'markdown',
  },
];

describe('golden fixtures', () => {
  it.each(cases)('$file matches deterministic compiler output', ({ file, request, format }) => {
    const expected = readFileSync(path.join(root, 'examples', 'golden', file), 'utf8');
    const prompt = compileRequest(request);
    const actual = format === 'json' ? renderJson(prompt) : renderMarkdown(prompt);

    expect(actual).toBe(expected);
    expect(format === 'json' ? CompiledPromptSchema.parse(JSON.parse(actual)) : prompt).toEqual(
      prompt,
    );
  });
});
