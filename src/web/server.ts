import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { DEFAULT_MAX_INPUT_BYTES } from '../cli/io.js';
import { InputError, ValidationError } from '../core/errors.js';
import { runPipeline } from '../core/pipeline.js';
import { CompileRequestSchema, FormatSchema } from '../core/schema.js';
import { validateRenderedOutput } from '../core/validator.js';
import { renderDiagnostics } from '../output/diagnostics.js';
import { renderJson } from '../output/json.js';
import { renderMarkdown } from '../output/markdown.js';
import { renderPage } from './page.js';

export const DEFAULT_WEB_PORT = 3210;
const WEB_HOST = '127.0.0.1';
const JSON_OVERHEAD_BYTES = 65_536;

const COMMON_HEADERS = {
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
} as const;

const PAGE_SECURITY_HEADERS = {
  ...COMMON_HEADERS,
  'Content-Security-Policy':
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
} as const;

const WebCompileRequestSchema = CompileRequestSchema.extend({
  format: FormatSchema.default('markdown'),
});

class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpError';
  }
}

export interface WebServerOptions {
  port?: number;
  maxBytes?: number;
}

export interface StartedWebServer {
  server: Server;
  url: string;
  close: () => Promise<void>;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);
  res.writeHead(status, {
    ...COMMON_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(payload),
  });
  res.end(payload);
}

function sendHtml(res: ServerResponse, html: string): void {
  res.writeHead(200, {
    ...PAGE_SECURITY_HEADERS,
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html),
  });
  res.end(html);
}

async function readRequestBody(req: IncomingMessage, limit: number): Promise<string> {
  const contentType = req.headers['content-type'] ?? '';
  if (!contentType.toLowerCase().startsWith('application/json')) {
    throw new HttpError(415, 'Content-Type must be application/json.');
  }

  const chunks: Buffer[] = [];
  let bytes = 0;
  for await (const chunk of req) {
    const buffer = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
    bytes += buffer.length;
    if (bytes > limit) {
      throw new HttpError(413, `Request body exceeds maximum size of ${limit} bytes.`);
    }
    chunks.push(buffer);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function errorStatus(error: unknown): number {
  if (error instanceof HttpError) return error.status;
  if (error instanceof InputError) return 400;
  if (error instanceof ValidationError) return 422;
  return 500;
}

async function handleCompile(req: IncomingMessage, res: ServerResponse, maxBytes: number) {
  const raw = await readRequestBody(req, maxBytes + JSON_OVERHEAD_BYTES);
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(raw);
  } catch {
    throw new HttpError(400, 'Request body must be valid JSON.');
  }

  const parsed = WebCompileRequestSchema.safeParse(parsedJson);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path.length ? `${issue.path.join('.')}: ` : '';
    throw new HttpError(400, `${field}${issue?.message ?? 'Invalid request.'}`);
  }

  const { input, level, domain, format } = parsed.data;
  if (Buffer.byteLength(input, 'utf8') > maxBytes) {
    throw new HttpError(413, `Input exceeds maximum size of ${maxBytes} bytes.`);
  }

  const { prompt, diagnostics } = runPipeline({
    input,
    level,
    ...(domain !== undefined ? { domain } : {}),
  });
  const output = format === 'json' ? renderJson(prompt) : renderMarkdown(prompt);
  const validation = validateRenderedOutput(output, format);
  if (!validation.valid) {
    throw new ValidationError(`Rendered output failed validation: ${validation.errors.join('; ')}`);
  }

  sendJson(res, 200, {
    format,
    output,
    diagnostics: {
      warnings: diagnostics.warnings,
      clarificationQuestions: diagnostics.clarificationQuestions,
      text: renderDiagnostics(diagnostics),
    },
  });
}

async function handleRequest(
  req: IncomingMessage,
  res: ServerResponse,
  options: WebServerOptions,
): Promise<void> {
  const url = new URL(req.url ?? '/', `http://${WEB_HOST}`);
  const method = req.method ?? 'GET';

  if (url.pathname === '/' && method === 'GET') {
    sendHtml(res, renderPage());
    return;
  }

  if (url.pathname === '/api/compile') {
    if (method !== 'POST') {
      res.setHeader('Allow', 'POST');
      sendJson(res, 405, { error: 'Method not allowed.' });
      return;
    }
    await handleCompile(req, res, options.maxBytes ?? DEFAULT_MAX_INPUT_BYTES);
    return;
  }

  sendJson(res, 404, { error: 'Not found.' });
}

export function createWebServer(options: WebServerOptions = {}): Server {
  return createServer((req, res) => {
    handleRequest(req, res, options).catch((error: unknown) => {
      if (res.headersSent) {
        res.destroy();
        return;
      }
      const status = errorStatus(error);
      sendJson(res, status, {
        error: status >= 500 ? 'Internal server error.' : (error as Error).message,
      });
    });
  });
}

export function startWebServer(options: WebServerOptions = {}): Promise<StartedWebServer> {
  const server = createWebServer(options);
  const port = options.port ?? DEFAULT_WEB_PORT;

  return new Promise((resolve, reject) => {
    const onError = (error: Error) => {
      server.off('listening', onListening);
      reject(error);
    };
    const onListening = () => {
      server.off('error', onError);
      const address = server.address();
      if (address === null || typeof address === 'string') {
        reject(new Error('Could not determine server address.'));
        return;
      }
      const url = `http://${WEB_HOST}:${address.port}`;
      resolve({
        server,
        url,
        close: () =>
          new Promise<void>((closeResolve, closeReject) => {
            server.close((error) => (error ? closeReject(error) : closeResolve()));
            server.closeIdleConnections();
          }),
      });
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port, WEB_HOST);
  });
}
