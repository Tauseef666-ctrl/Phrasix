import { afterEach, describe, expect, it } from 'vitest';
import { compileRequest, runPipeline } from '../src/core/pipeline.js';
import { renderMarkdown } from '../src/output/markdown.js';
import { startWebServer, type StartedWebServer } from '../src/web/server.js';

let started: StartedWebServer | undefined;

afterEach(async () => {
  if (started) {
    await started.close();
    started = undefined;
  }
});

async function launch(options: { maxBytes?: number } = {}): Promise<StartedWebServer> {
  started = await startWebServer({ port: 0, ...options });
  return started;
}

describe('web UI server', () => {
  it('serves the local HTML page with security headers', async () => {
    const server = await launch();
    const response = await fetch(`${server.url}/`);
    expect(response.status).toBe(200);
    expect(response.headers.get('content-type')).toContain('text/html');
    expect(response.headers.get('content-security-policy')).toContain("default-src 'none'");
    expect(response.headers.get('x-content-type-options')).toBe('nosniff');
    const html = await response.text();
    expect(html).toContain('Phrasix');
    expect(html).toContain('id="compile-form"');
    expect(html).toContain('value="web"');
    expect(html).toContain("fetch('/api/compile'");
  });

  it('compiles Markdown and returns diagnostics separately', async () => {
    const server = await launch();
    const input = 'Build a portfolio website with React and TypeScript.';
    const response = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input, level: 'standard', format: 'markdown' }),
    });
    expect(response.status).toBe(200);
    const data = (await response.json()) as {
      format: string;
      output: string;
      diagnostics: { warnings: string[]; clarificationQuestions: string[]; text: string };
    };
    expect(data.format).toBe('markdown');
    const prompt = compileRequest({ input, level: 'standard' });
    expect(data.output).toBe(renderMarkdown(prompt));
    const diagnostics = runPipeline({ input, level: 'standard' }).diagnostics;
    expect(data.diagnostics.warnings).toEqual(diagnostics.warnings);
    expect(data.diagnostics.clarificationQuestions).toEqual(diagnostics.clarificationQuestions);
    expect(data.diagnostics.text).not.toContain('## Warnings');
  });

  it('compiles JSON with a domain override', async () => {
    const server = await launch();
    const response = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input: 'Create a dashboard',
        level: 'advanced',
        domain: 'backend',
        format: 'json',
      }),
    });
    expect(response.status).toBe(200);
    const data = (await response.json()) as { format: string; output: string };
    expect(data.format).toBe('json');
    const prompt = JSON.parse(data.output) as { domain: string; level: string; goal: string };
    expect(prompt.domain).toBe('backend');
    expect(prompt.level).toBe('advanced');
    expect(prompt.goal).toBe('Create a dashboard');
  });

  it('rejects invalid methods, paths, JSON, content types, and requests', async () => {
    const server = await launch();

    const notFound = await fetch(`${server.url}/missing`);
    expect(notFound.status).toBe(404);

    const wrongMethod = await fetch(`${server.url}/api/compile`);
    expect(wrongMethod.status).toBe(405);
    expect(wrongMethod.headers.get('allow')).toBe('POST');

    const wrongType = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain' },
      body: 'Build a website',
    });
    expect(wrongType.status).toBe(415);

    const badJson = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{"input":',
    });
    expect(badJson.status).toBe(400);

    const missingInput = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    expect(missingInput.status).toBe(400);

    const unknownDomain = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'Build a site', domain: 'nope' }),
    });
    expect(unknownDomain.status).toBe(400);
    expect(((await unknownDomain.json()) as { error: string }).error).toContain('Unknown domain');
  });

  it('enforces the input byte cap', async () => {
    const server = await launch({ maxBytes: 16 });
    const response = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'Build a portfolio website that is too long for the limit.' }),
    });
    expect(response.status).toBe(413);
    expect(((await response.json()) as { error: string }).error).toContain('exceeds maximum size');
  });

  it('enforces the request body byte cap', async () => {
    const server = await launch({ maxBytes: 16 });
    const response = await fetch(`${server.url}/api/compile`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ input: 'x'.repeat(70_000) }),
    });
    expect(response.status).toBe(413);
    expect(((await response.json()) as { error: string }).error).toContain('Request body exceeds');
  });
});
