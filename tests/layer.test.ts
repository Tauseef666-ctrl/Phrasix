import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InputError } from '../src/core/errors.js';
import {
  applyLayer,
  getLayerFilePath,
  readLayerState,
  skipReasonForInput,
  writeLayerConfig,
} from '../src/layer/layer.js';
import { buildLaunchSpec, parseLaunchAgent } from '../src/layer/launch.js';
import {
  canResolvePhrasixLayer,
  installLayerFiles,
  LAYER_INSTALL_TARGETS,
} from '../src/layer/install.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliSource = path.join(root, 'src/cli/index.ts');
const tsxLoader = fileURLToPath(import.meta.resolve('tsx'));

let workDir = '';
let configDir = '';

beforeEach(() => {
  workDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-layer-'));
  configDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-layer-config-'));
});

afterEach(() => {
  rmSync(workDir, { recursive: true, force: true });
  rmSync(configDir, { recursive: true, force: true });
});

function runCli(args: string[], cwd: string = workDir) {
  const result = spawnSync(process.execPath, ['--import', tsxLoader, cliSource, ...args], {
    cwd,
    encoding: 'utf8',
    env: { ...process.env, PHRASIX_CONFIG_DIR: configDir },
    timeout: 30000,
  });
  return {
    status: result.status,
    stdout: typeof result.stdout === 'string' ? result.stdout : '',
    stderr: typeof result.stderr === 'string' ? result.stderr : '',
  };
}

describe('layer config', () => {
  it('defaults to off without creating a file', async () => {
    const state = await readLayerState(workDir);
    expect(state.exists).toBe(false);
    expect(state.config).toEqual({ enabled: false, level: 'standard' });
    expect(state.file).toBe(path.join(workDir, '.phrasix', 'layer.json'));
  });

  it('writes and toggles the shared project config', async () => {
    const enabled = await writeLayerConfig(workDir, { enabled: true, level: 'quick' });
    expect(enabled.exists).toBe(true);
    expect(JSON.parse(readFileSync(enabled.file, 'utf8'))).toEqual({
      enabled: true,
      level: 'quick',
    });

    const disabled = await writeLayerConfig(workDir, { enabled: false });
    expect(disabled.config).toEqual({ enabled: false, level: 'quick' });
    expect(JSON.parse(readFileSync(disabled.file, 'utf8'))).toEqual({
      enabled: false,
      level: 'quick',
    });
  });

  it('finds and updates a parent project config from a subdirectory', async () => {
    const parent = path.join(workDir, 'project');
    const child = path.join(parent, 'packages', 'app');
    mkdirSync(child, { recursive: true });
    await writeLayerConfig(parent, { enabled: true, domain: 'web' });

    expect(getLayerFilePath(child)).toBe(path.join(parent, '.phrasix', 'layer.json'));
    const state = await readLayerState(child);
    expect(state.config).toEqual({ enabled: true, level: 'standard', domain: 'web' });

    await writeLayerConfig(child, { enabled: false });
    expect(await readLayerState(parent)).toMatchObject({
      config: { enabled: false, level: 'standard', domain: 'web' },
    });
  });

  it('rejects invalid config files', async () => {
    const file = path.join(workDir, '.phrasix', 'layer.json');
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, '{not json');
    await expect(readLayerState(workDir)).rejects.toThrow(InputError);

    writeFileSync(file, JSON.stringify({ enabled: 'yes' }));
    await expect(readLayerState(workDir)).rejects.toThrow(InputError);
  });
});

describe('layer skip rules', () => {
  it.each([
    ['', 'empty'],
    ['   ', 'empty'],
    ['/help', 'command'],
    ['!ls', 'command'],
    ['# Compiled Prompt\n\n## Goal\n\nBuild a site', 'already-compiled'],
    ['Build a site\n```ts\nconsole.log(1)\n```', 'contains-code'],
    ['yes', 'trivial'],
    ['OK!', 'trivial'],
    ['continue', 'trivial'],
    ['hello', 'too-short'],
  ])('skips %j as %s', (input, reason) => {
    expect(skipReasonForInput(input)).toBe(reason);
  });

  it('allows normal requests', () => {
    expect(skipReasonForInput('Build a portfolio website')).toBeUndefined();
    expect(skipReasonForInput('Fix bug')).toBeUndefined();
    expect(skipReasonForInput('Fix the bug')).toBeUndefined();
  });
});

describe('applyLayer', () => {
  it('passes through when the layer is off', async () => {
    const result = await applyLayer('Build a portfolio website', workDir);
    expect(result).toEqual({
      action: 'passthrough',
      text: 'Build a portfolio website',
      reason: 'disabled',
    });
  });

  it('compiles eligible requests with the project level and domain', async () => {
    await writeLayerConfig(workDir, { enabled: true, level: 'quick', domain: 'image' });
    const result = await applyLayer('Build a portfolio website', workDir);
    expect(result.action).toBe('compiled');
    if (result.action !== 'compiled') return;
    expect(result.domain).toBe('image');
    expect(result.level).toBe('quick');
    expect(result.text).toContain('# Compiled Prompt');
    expect(result.text).toContain('Build a portfolio website');
  });

  it('passes through skipped inputs and invalid configs unchanged', async () => {
    await writeLayerConfig(workDir, { enabled: true });
    const command = await applyLayer('/help', workDir);
    expect(command).toEqual({ action: 'passthrough', text: '/help', reason: 'command' });

    const trivial = await applyLayer('yes', workDir);
    expect(trivial).toEqual({ action: 'passthrough', text: 'yes', reason: 'trivial' });

    const file = path.join(workDir, '.phrasix', 'layer.json');
    writeFileSync(file, '{broken');
    const invalid = await applyLayer('Build a portfolio website', workDir);
    expect(invalid).toEqual({
      action: 'passthrough',
      text: 'Build a portfolio website',
      reason: 'invalid-config',
    });
  });
});

describe('launch specs', () => {
  it('parses supported agents and aliases', () => {
    expect(parseLaunchAgent('opencode')).toBe('opencode');
    expect(parseLaunchAgent('kilo')).toBe('kilo');
    expect(parseLaunchAgent('kilocode')).toBe('kilo');
    expect(parseLaunchAgent('Freebuff')).toBe('freebuff');
    expect(() => parseLaunchAgent('unknown')).toThrow(InputError);
  });

  it('passes the compiled prompt to OpenCode and Kilo', () => {
    expect(buildLaunchSpec('opencode', '# Compiled Prompt')).toEqual({
      agent: 'opencode',
      command: 'opencode',
      args: ['--prompt', '# Compiled Prompt'],
    });
    expect(buildLaunchSpec('kilo', '# Compiled Prompt')).toEqual({
      agent: 'kilo',
      command: 'kilo',
      args: ['--prompt', '# Compiled Prompt'],
    });
  });

  it('explains the Freebuff limitation', () => {
    expect(() => buildLaunchSpec('freebuff', '# Compiled Prompt')).toThrow(
      /Freebuff 0\.2\.39 does not accept an initial prompt/,
    );
  });
});

describe('layer install', () => {
  it('installs the OpenCode plugin, Kilo plugin, and portable skill', async () => {
    const installed = await installLayerFiles(workDir);
    expect(installed).toHaveLength(LAYER_INSTALL_TARGETS.length);
    for (const entry of LAYER_INSTALL_TARGETS) {
      const target = path.join(workDir, entry.target);
      expect(existsSync(target)).toBe(true);
      expect(readFileSync(target, 'utf8')).toBe(
        readFileSync(path.join(root, 'integrations', entry.source), 'utf8'),
      );
    }
    expect(canResolvePhrasixLayer(workDir)).toBe(false);
  });

  it('refuses to overwrite without --force and overwrites with it', async () => {
    await installLayerFiles(workDir);
    const target = path.join(workDir, LAYER_INSTALL_TARGETS[0].target);
    writeFileSync(target, 'custom');

    await expect(installLayerFiles(workDir)).rejects.toThrow(/already exists/);
    expect(readFileSync(target, 'utf8')).toBe('custom');

    await installLayerFiles(workDir, { force: true });
    expect(readFileSync(target, 'utf8')).toContain('applyLayer');
  });
});

describe('layer CLI', () => {
  it('toggles and reports the shared project layer', () => {
    const initial = runCli(['layer', 'status']);
    expect(initial.status).toBe(0);
    expect(initial.stdout).toContain('Phrasix layer: off');
    expect(initial.stdout).toContain('(default, not created)');

    const on = runCli(['layer', 'on']);
    expect(on.status).toBe(0);
    expect(on.stdout).toContain('Phrasix layer enabled');
    expect(JSON.parse(readFileSync(path.join(workDir, '.phrasix', 'layer.json'), 'utf8'))).toEqual({
      enabled: true,
      level: 'standard',
    });

    const status = runCli(['layer', 'status']);
    expect(status.stdout).toContain('Phrasix layer: on');

    const off = runCli(['layer', 'off']);
    expect(off.status).toBe(0);
    expect(runCli(['layer', 'status']).stdout).toContain('Phrasix layer: off');
  });

  it('installs integrations and warns when phrasix is not resolvable', () => {
    const first = runCli(['layer', 'install']);
    expect(first.status).toBe(0);
    expect(first.stdout).toContain('.opencode/plugins/phrasix-layer.ts');
    expect(first.stdout).toContain('.kilo/plugin/phrasix-layer.ts');
    expect(first.stdout).toContain('.agents/skills/phrasix/SKILL.md');
    expect(first.stderr).toContain('not resolvable');

    const second = runCli(['layer', 'install']);
    expect(second.status).toBe(2);
    expect(second.stderr).toContain('already exists');

    const forced = runCli(['layer', 'install', '--force']);
    expect(forced.status).toBe(0);
  });

  it('rejects unknown layer actions and unsupported launches', () => {
    const badAction = runCli(['layer', 'bogus']);
    expect(badAction.status).toBe(2);
    expect(badAction.stderr).toContain('Usage: phrasix layer');

    const badAgent = runCli(['launch', 'unknown', 'Build a portfolio website']);
    expect(badAgent.status).toBe(2);
    expect(badAgent.stderr).toContain('Unknown agent');

    const freebuff = runCli(['launch', 'freebuff', 'Build a portfolio website']);
    expect(freebuff.status).toBe(2);
    expect(freebuff.stderr).toContain('Freebuff 0.2.39 does not accept an initial prompt');
  });
});
