import { access, mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import readline from 'node:readline/promises';
import { StringDecoder } from 'node:string_decoder';
import { InputError, IoError } from '../core/errors.js';

export const DEFAULT_MAX_INPUT_BYTES = 1_048_576;

const EMPTY_INPUT_MESSAGE =
  'No input provided. Pass text, use --input <file>, or pipe text via stdin.';

function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function errorCode(error: unknown): string | undefined {
  return (error as NodeJS.ErrnoException | null)?.code;
}

function isEpipe(error: unknown): boolean {
  return errorCode(error) === 'EPIPE';
}

function parsePositiveInteger(value: string, label: string): number {
  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    throw new InputError(`Invalid ${label} value "${value}": must be a positive integer.`);
  }
  const parsed = Number(trimmed);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new InputError(`Invalid ${label} value "${value}": must be a positive integer.`);
  }
  return parsed;
}

function assertPositiveInteger(value: number, label: string): number {
  if (!Number.isSafeInteger(value) || value <= 0) {
    throw new InputError(`Invalid ${label} value "${value}": must be a positive integer.`);
  }
  return value;
}

export function parseMaxBytes(value: string): number {
  return parsePositiveInteger(value, '--max-bytes');
}

export function getMaxInputBytes(cliOverride?: number): number {
  if (cliOverride !== undefined) {
    return assertPositiveInteger(cliOverride, '--max-bytes');
  }
  const fromEnv = process.env.PHRASIX_MAX_INPUT_BYTES;
  if (fromEnv === undefined) return DEFAULT_MAX_INPUT_BYTES;
  return parsePositiveInteger(fromEnv, 'PHRASIX_MAX_INPUT_BYTES');
}

export function normalizeInput(text: string): string {
  return text
    .replace(/^\uFEFF+/, '')
    .replace(/\uFEFF+$/, '')
    .replace(/\r\n?/g, '\n');
}

function ensureBytesWithinLimit(bytes: number, maxBytes: number): void {
  if (bytes > maxBytes) {
    throw new InputError(`Input exceeds maximum size of ${maxBytes} bytes.`);
  }
}

function finalizeInput(raw: string, maxBytes: number): string {
  ensureBytesWithinLimit(Buffer.byteLength(raw, 'utf8'), maxBytes);
  const normalized = normalizeInput(raw);
  if (normalized.trim().length === 0) {
    throw new InputError(EMPTY_INPUT_MESSAGE);
  }
  return normalized;
}

function readPipedStdin(maxBytes: number): Promise<string> {
  const stdin = process.stdin;
  return new Promise((resolve, reject) => {
    const decoder = new StringDecoder('utf8');
    const chunks: string[] = [];
    let bytes = 0;
    let settled = false;

    const cleanup = () => {
      stdin.off('data', onData);
      stdin.off('end', onEnd);
      stdin.off('error', onError);
    };

    const fail = (error: Error) => {
      if (settled) return;
      settled = true;
      cleanup();
      stdin.pause();
      reject(error);
    };

    const onData = (chunk: Buffer | string) => {
      if (settled) return;
      const buffer = typeof chunk === 'string' ? Buffer.from(chunk, 'utf8') : chunk;
      bytes += buffer.length;
      if (bytes > maxBytes) {
        fail(new InputError(`Input exceeds maximum size of ${maxBytes} bytes.`));
        return;
      }
      chunks.push(decoder.write(buffer));
    };

    const onEnd = () => {
      if (settled) return;
      settled = true;
      cleanup();
      chunks.push(decoder.end());
      try {
        resolve(finalizeInput(chunks.join(''), maxBytes));
      } catch (error) {
        reject(error);
      }
    };

    const onError = (error: Error) => {
      fail(new IoError(`Could not read stdin: ${errorMessage(error)}`));
    };

    stdin.on('data', onData);
    stdin.on('end', onEnd);
    stdin.on('error', onError);
  });
}

async function readInteractiveInput(maxBytes: number): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stderr });
  try {
    const answer = await rl.question('Describe what you want to build: ');
    return finalizeInput(answer, maxBytes);
  } finally {
    rl.close();
  }
}

async function readInputFile(inputFile: string, maxBytes: number): Promise<string> {
  const resolved = path.resolve(inputFile);
  let raw: Buffer;
  try {
    const info = await stat(resolved);
    ensureBytesWithinLimit(info.size, maxBytes);
    raw = await readFile(resolved);
  } catch (error) {
    if (error instanceof InputError) throw error;
    throw new IoError(`Could not read input file "${inputFile}": ${errorMessage(error)}`);
  }
  ensureBytesWithinLimit(raw.length, maxBytes);
  return finalizeInput(raw.toString('utf8'), maxBytes);
}

export async function resolveInputText(options: {
  text?: string;
  inputFile?: string;
  maxBytes?: number;
}): Promise<string> {
  const maxBytes = getMaxInputBytes(options.maxBytes);

  if (options.text !== undefined) {
    return finalizeInput(options.text, maxBytes);
  }

  if (options.inputFile !== undefined) {
    return readInputFile(options.inputFile, maxBytes);
  }

  if (!process.stdin.isTTY) {
    return readPipedStdin(maxBytes);
  }

  return readInteractiveInput(maxBytes);
}

export function writeToStream(stream: NodeJS.WritableStream, content: string): Promise<void> {
  return new Promise((resolve, reject) => {
    let settled = false;
    let writeCallbackDone = false;
    let writeResultKnown = false;
    let needsDrain = false;
    let callbackError: unknown = null;
    let waitingForErrorEvent = false;
    let fallbackTimer: NodeJS.Immediate | undefined;

    const cleanup = () => {
      stream.off('error', onError);
      stream.off('drain', onDrain);
      if (fallbackTimer) {
        clearImmediate(fallbackTimer);
        fallbackTimer = undefined;
      }
    };

    const finish = (error?: unknown) => {
      if (settled) return;
      settled = true;
      cleanup();
      if (error == null || isEpipe(error)) {
        resolve();
      } else {
        reject(new IoError(`Could not write output: ${errorMessage(error)}`));
      }
    };

    const maybeFinish = () => {
      if (settled || !writeResultKnown || !writeCallbackDone || needsDrain) return;
      finish(callbackError);
    };

    function onDrain() {
      needsDrain = false;
      maybeFinish();
    }

    function onError(error: unknown) {
      if (waitingForErrorEvent) {
        waitingForErrorEvent = false;
        finish(callbackError ?? error);
        return;
      }
      finish(error);
    }

    const handleCallbackError = (error: unknown) => {
      if (settled) return;
      callbackError = error;
      writeCallbackDone = true;
      // Node emits 'error' right after a write callback error; keep a handler until then.
      waitingForErrorEvent = true;
      fallbackTimer = setImmediate(() => {
        fallbackTimer = undefined;
        if (settled) return;
        waitingForErrorEvent = false;
        finish(error);
      });
    };

    stream.on('error', onError);

    try {
      const ok = stream.write(content, (error?: Error | null) => {
        if (error != null) {
          handleCallbackError(error);
          return;
        }
        if (settled) return;
        writeCallbackDone = true;
        maybeFinish();
      });
      if (settled) return;
      writeResultKnown = true;
      needsDrain = !ok;
      if (needsDrain && !waitingForErrorEvent) {
        stream.on('drain', onDrain);
      }
      maybeFinish();
    } catch (error) {
      finish(error);
    }
  });
}

export function writeStdout(content: string): Promise<void> {
  return writeToStream(process.stdout, content);
}

export async function writeOutputFile(
  outputPath: string,
  content: string,
  force: boolean,
): Promise<string> {
  const resolved = path.resolve(outputPath);

  if (!force) {
    try {
      await access(resolved);
      throw new IoError(`Output file already exists: ${resolved}. Use --force to overwrite.`);
    } catch (error) {
      if (error instanceof IoError) throw error;
      if (errorCode(error) !== 'ENOENT') {
        throw new IoError(`Could not check output file "${resolved}": ${errorMessage(error)}`);
      }
    }
  }

  const directory = path.dirname(resolved);
  try {
    await mkdir(directory, { recursive: true });
  } catch (error) {
    throw new IoError(`Could not create output directory "${directory}": ${errorMessage(error)}`);
  }

  try {
    await writeFile(resolved, content, 'utf8');
  } catch (error) {
    throw new IoError(`Could not write output file "${resolved}": ${errorMessage(error)}`);
  }

  return resolved;
}
