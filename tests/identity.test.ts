import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CLI_NAME, PRODUCT_NAME, TAGLINE, VERSION } from '../src/identity.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8')) as {
  name: string;
  version: string;
  bin: Record<string, string>;
};

describe('product identity', () => {
  it('keeps runtime identity in sync with package metadata', () => {
    expect(VERSION).toBe(pkg.version);
    expect(CLI_NAME).toBe(pkg.name);
    expect(pkg.bin[CLI_NAME]).toBe('./dist/cli/index.js');
  });

  it('has non-empty product name and tagline', () => {
    expect(PRODUCT_NAME.trim()).not.toBe('');
    expect(TAGLINE.trim()).not.toBe('');
  });
});
