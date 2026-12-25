import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { Writable } from 'node:stream';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_MAX_INPUT_BYTES,
  getMaxInputBytes,
  normalizeInput,
  parseMaxBytes,
  resolveInputText,
  writeOutputFile,
  writeToStream,
} from '../src/cli/io.js';
import { InputError, IoError } from '../src/core/errors.js';

let workDir = '';

beforeEach(() => {
  workDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-io-'));
});

afterEach(() => {
  vi.unstubAllEnvs();
  rmSync(workDir, { recursive: true, force: true });
});

describe('normalizeInput', () => {
  it('strips leading and trailing BOM and normalizes line endings', () => {
    expect(normalizeInput('\uFEFFline 1\r\nline 2\rline 3\n\uFEFF')).toBe(
      'line 1\nline 2\nline 3\n',
    );
  });

  it('keeps internal BOM and surrounding whitespace untouched', () => {
    expect(normalizeInput('  a\uFEFFb  ')).toBe('  a\uFEFFb  ');
  });
});

describe('getMaxInputBytes / parseMaxBytes', () => {
  it('uses a valid CLI override over the env var', () => {
    vi.stubEnv('PHRASIX_MAX_INPUT_BYTES', '42');
    expect(getMaxInputBytes()).toBe(42);
    expect(getMaxInputBytes(10)).toBe(10);
  });

  it('falls back to the default when the env var is unset', () => {
    vi.stubEnv('PHRASIX_MAX_INPUT_BYTES', undefined as unknown as string);
    delete process.env.PHRASIX_MAX_INPUT_BYTES;
    expect(getMaxInputBytes()).toBe(DEFAULT_MAX_INPUT_BYTES);
  });

  it('parses positive integer strings', () => {
    expect(parseMaxBytes('2048')).toBe(2048);
  });

  it.each(['0', '-1', 'abc', '1.5', '', '  '])('rejects invalid max bytes "%s"', (value) => {
    expect(() => parseMaxBytes(value)).toThrow(InputError);
    expect(() => getMaxInputBytes(Number(value))).toThrow(InputError);
  });

  it('rejects invalid env values', () => {
    for (const value of ['0', '-5', 'nope', '2.5']) {
      vi.stubEnv('PHRASIX_MAX_INPUT_BYTES', value);
      expect(() => getMaxInputBytes()).toThrow(InputError);
    }
  });

  it('rejects non-integer or non-positive numeric overrides', () => {
    for (const value of [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => getMaxInputBytes(value)).toThrow(InputError);
    }
  });
});

describe('resolveInputText', () => {
  it('prefers inline text over an input file without touching the file', async () => {
    await expect(
      resolveInputText({ text: 'inline text', inputFile: path.join(workDir, 'missing.txt') }),
    ).resolves.toBe('inline text');
  });

  it('normalizes inline text', async () => {
    await expect(resolveInputText({ text: '\uFEFFhello\r\nworld\r' })).resolves.toBe(
      'hello\nworld\n',
    );
  });

  it('reads and normalizes a file when no inline text is given', async () => {
    const file = path.join(workDir, 'input.txt');
    writeFileSync(file, '\uFEFFfile\r\ntext\r', 'utf8');
    await expect(resolveInputText({ inputFile: file })).resolves.toBe('file\ntext\n');
  });

  it('wraps missing input files as IoError', async () => {
    await expect(
      resolveInputText({ inputFile: path.join(workDir, 'missing.txt') }),
    ).rejects.toBeInstanceOf(IoError);
  });

  it('rejects empty or whitespace-only inline text', async () => {
    await expect(resolveInputText({ text: '  \r\n\t' })).rejects.toThrow(InputError);
    await expect(resolveInputText({ text: '' })).rejects.toThrow(/No input provided/);
  });

  it('rejects oversized inline text', async () => {
    await expect(resolveInputText({ text: 'abcd', maxBytes: 3 })).rejects.toThrow(
      /Input exceeds maximum size of 3 bytes/,
    );
  });

  it('rejects oversized files by raw byte size', async () => {
    const file = path.join(workDir, 'big.txt');
    writeFileSync(file, '123456', 'utf8');
    await expect(resolveInputText({ inputFile: file, maxBytes: 5 })).rejects.toThrow(InputError);
    await expect(resolveInputText({ inputFile: file, maxBytes: 6 })).resolves.toBe('123456');
  });
});

describe('writeToStream', () => {
  it('writes content to a writable stream', async () => {
    const chunks: Buffer[] = [];
    const stream = new Writable({
      write(chunk: Buffer, _encoding, callback) {
        chunks.push(chunk);
        callback();
      },
    });
    await writeToStream(stream, 'hello stdout');
    expect(Buffer.concat(chunks).toString('utf8')).toBe('hello stdout');
  });

  it('handles backpressure and waits for drain', async () => {
    const chunks: Buffer[] = [];
    const stream = new Writable({
      highWaterMark: 4,
      write(chunk: Buffer, _encoding, callback) {
        chunks.push(chunk);
        setTimeout(callback, 5);
      },
    });
    await writeToStream(stream, 'content larger than the high water mark');
    expect(Buffer.concat(chunks).toString('utf8')).toBe('content larger than the high water mark');
  });

  it('resolves cleanly on EPIPE', async () => {
    const stream = new Writable({
      write(_chunk, _encoding, callback) {
        callback(Object.assign(new Error('broken pipe'), { code: 'EPIPE' }));
      },
    });
    await expect(writeToStream(stream, 'data')).resolves.toBeUndefined();
    expect(stream.listenerCount('error')).toBe(0);
    expect(stream.listenerCount('drain')).toBe(0);
  });

  it('rejects other write errors as IoError', async () => {
    const stream = new Writable({
      write(_chunk, _encoding, callback) {
        callback(new Error('disk full'));
      },
    });
    await expect(writeToStream(stream, 'data')).rejects.toBeInstanceOf(IoError);
    expect(stream.listenerCount('error')).toBe(0);
  });
});

describe('writeOutputFile', () => {
  it('writes a file and creates parent directories', async () => {
    const target = path.join(workDir, 'nested', 'out.md');
    const resolved = await writeOutputFile(target, 'compiled', false);
    expect(resolved).toBe(path.resolve(target));
    expect(readFileSync(resolved, 'utf8')).toBe('compiled');
  });

  it('refuses to overwrite an existing file without force', async () => {
    const target = path.join(workDir, 'out.md');
    writeFileSync(target, 'original', 'utf8');
    await expect(writeOutputFile(target, 'new', false)).rejects.toThrow(
      `Output file already exists: ${path.resolve(target)}. Use --force to overwrite.`,
    );
    expect(readFileSync(target, 'utf8')).toBe('original');
  });

  it('overwrites an existing file with force', async () => {
    const target = path.join(workDir, 'out.md');
    writeFileSync(target, 'original', 'utf8');
    await expect(writeOutputFile(target, 'new', true)).resolves.toBe(path.resolve(target));
    expect(readFileSync(target, 'utf8')).toBe('new');
  });
});
