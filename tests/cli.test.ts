import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { CompiledPromptSchema } from '../src/core/schema.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliSource = path.join(root, 'src/cli/index.ts');

let configDir = '';
let workDir = '';

beforeEach(() => {
  configDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-config-'));
  workDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix work-'));
});

afterEach(() => {
  rmSync(configDir, { recursive: true, force: true });
  rmSync(workDir, { recursive: true, force: true });
});

interface CliResult {
  status: number | null;
  stdout: string;
  stderr: string;
}

function runCli(
  args: string[],
  options: { input?: string; env?: Record<string, string> } = {},
): CliResult {
  const result = spawnSync(process.execPath, ['--import', 'tsx', cliSource, ...args], {
    cwd: root,
    encoding: 'utf8',
    input: options.input,
    env: {
      ...process.env,
      PHRASIX_CONFIG_DIR: configDir,
      ...options.env,
    },
    timeout: 30000,
  });
  return {
    status: result.status,
    stdout: typeof result.stdout === 'string' ? result.stdout : '',
    stderr: typeof result.stderr === 'string' ? result.stderr : '',
  };
}

describe('CLI', () => {
  it('shows help and version', () => {
    const help = runCli(['--help']);
    expect(help.status).toBe(0);
    expect(help.stdout).toContain('compile');
    expect(help.stdout).toContain('domains');
    expect(help.stdout).toContain('config');
    expect(help.stdout).toContain('doctor');
    expect(help.stdout).toContain('serve');

    const version = runCli(['--version']);
    expect(version.status).toBe(0);
    expect(version.stdout.trim()).toBe('0.1.0');
  });

  it('compiles inline text to Markdown and JSON', () => {
    const markdown = runCli(['compile', 'Build a portfolio website']);
    expect(markdown.status).toBe(0);
    expect(markdown.stdout).toContain('# Compiled Prompt');
    expect(markdown.stdout).toContain('## Goal');
    expect(markdown.stdout).toContain('Build a portfolio website');
    expect(markdown.stdout).toContain('Website Development');
    expect(markdown.stdout).not.toContain('Clarification');
    expect(markdown.stderr).toContain('Clarification questions');

    const json = runCli(['compile', 'Create a dashboard', '--format', 'json']);
    expect(json.status).toBe(0);
    const parsed = CompiledPromptSchema.parse(JSON.parse(json.stdout));
    expect(parsed.domain).toBe('frontend');
    expect(parsed.level).toBe('standard');
  });

  it('supports stdin input and explicit options', () => {
    const result = runCli(['compile', '--domain', 'animation', '--level', 'quick'], {
      input: 'Create a cinematic animation with a gentle mood',
    });
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Animation (animation)');
    expect(result.stdout).toContain('Level:** quick');
    expect(result.stdout).toContain('Create a cinematic animation');
    expect(result.stdout).toContain('Include a gentle mood');
  });

  it('handles file input/output and refuses silent overwrite', () => {
    const inputFile = path.join(workDir, 'idea.md');
    const outputFile = path.join(workDir, 'prompt.md');
    writeFileSync(inputFile, 'Build a landing page with a contact form using HTML and CSS.');

    const first = runCli(['compile', '--input', inputFile, '--output', outputFile]);
    expect(first.status).toBe(0);
    expect(first.stdout).toBe('');
    expect(first.stderr).toContain('Wrote');
    expect(existsSync(outputFile)).toBe(true);
    const original = readFileSync(outputFile, 'utf8');
    expect(original).toContain('Build a landing page');

    const second = runCli(['compile', '--input', inputFile, '--output', outputFile]);
    expect(second.status).toBe(4);
    expect(second.stderr).toContain('already exists');
    expect(readFileSync(outputFile, 'utf8')).toBe(original);

    const third = runCli(['compile', '--input', inputFile, '--output', outputFile, '--force']);
    expect(third.status).toBe(0);
    expect(readFileSync(outputFile, 'utf8')).toContain('Build a landing page');
  });

  it('reports errors with predictable exit codes', () => {
    const empty = runCli(['compile'], { input: '' });
    expect(empty.status).toBe(2);
    expect(empty.stderr).toContain('No input provided');

    const invalidDomain = runCli(['compile', 'Build a site', '--domain', 'unknown']);
    expect(invalidDomain.status).toBe(2);
    expect(invalidDomain.stderr).toContain('Unknown domain');

    const invalidLevel = runCli(['compile', 'Build a site', '--level', 'extreme']);
    expect(invalidLevel.status).toBe(2);
    expect(invalidLevel.stderr).toContain('Invalid level');

    const missingFile = runCli(['compile', '--input', path.join(workDir, 'missing.md')]);
    expect(missingFile.status).toBe(4);
    expect(missingFile.stderr).toContain('Could not read input file');

    const positionalWins = runCli([
      'compile',
      'Build a site',
      '--input',
      path.join(workDir, 'x.md'),
    ]);
    expect(positionalWins.status).toBe(0);
    expect(positionalWins.stdout).toContain('Build a site');

    const oversized = runCli(['compile', 'Build a long site', '--max-bytes', '4']);
    expect(oversized.status).toBe(2);
    expect(oversized.stderr).toContain('Input exceeds maximum size');

    const oversizedEnv = runCli(['compile', 'Build a long site'], {
      env: { PHRASIX_MAX_INPUT_BYTES: '4' },
    });
    expect(oversizedEnv.status).toBe(2);
    expect(oversizedEnv.stderr).toContain('Input exceeds maximum size');

    const unknownOption = runCli(['compile', 'Build a site', '--nope']);
    expect(unknownOption.status).toBe(2);
  });

  it('lists domains including the general fallback', () => {
    const result = runCli(['domains']);
    expect(result.status).toBe(0);
    for (const id of [
      'software',
      'web',
      'frontend',
      'backend',
      'application',
      'design',
      'animation',
      'motion',
      '3d',
      'image',
      'video',
      'general',
    ]) {
      expect(result.stdout).toContain(id);
    }
  });

  it('shows and updates local configuration', () => {
    const initial = runCli(['config']);
    expect(initial.status).toBe(0);
    expect(initial.stderr).toContain('Config file:');
    expect(JSON.parse(initial.stdout)).toEqual({ level: 'standard', format: 'markdown' });

    const setLevel = runCli(['config', 'set', 'level', 'advanced']);
    expect(setLevel.status).toBe(0);
    expect(setLevel.stdout).toContain('level=advanced');

    const setFormat = runCli(['config', 'set', 'format', 'json']);
    expect(setFormat.status).toBe(0);

    const compiled = runCli(['compile', 'Write a short poem about rain']);
    expect(compiled.status).toBe(0);
    const parsed = CompiledPromptSchema.parse(JSON.parse(compiled.stdout));
    expect(parsed.level).toBe('advanced');

    const badKey = runCli(['config', 'set', 'color', 'blue']);
    expect(badKey.status).toBe(2);
    expect(badKey.stderr).toContain('Unknown config key');

    const badValue = runCli(['config', 'set', 'level', 'extreme']);
    expect(badValue.status).toBe(2);
    expect(badValue.stderr).toContain('must be one of');

    const upper = runCli(['config', 'set', 'level', 'QUICK']);
    expect(upper.status).toBe(0);
    const current = JSON.parse(runCli(['config']).stdout) as { level: string };
    expect(current.level).toBe('quick');
  });

  it('accepts leading-hyphen inline text after -- and writes diagnostics to stderr only', () => {
    const bullet = runCli(['compile', '--', '- Build a website\n- using no JavaScript with React']);
    expect(bullet.status).toBe(0);
    expect(bullet.stdout).not.toContain('Warnings');
    expect(bullet.stdout).not.toContain('Clarification');
    expect(bullet.stderr).toContain('Warnings');
    expect(bullet.stderr).toContain('JavaScript is excluded');
    expect(bullet.stderr).toContain('Clarification questions');

    const json = runCli(['compile', 'Build a React app without React.', '--format', 'json']);
    expect(json.status).toBe(0);
    const parsed = CompiledPromptSchema.parse(JSON.parse(json.stdout));
    expect(parsed.goal).toBeTruthy();
    expect(json.stdout).not.toContain('warnings');
    expect(json.stderr).toContain('Warnings');
  });

  it('validates serve port values', () => {
    const invalid = runCli(['serve', '--port', '0']);
    expect(invalid.status).toBe(2);
    expect(invalid.stderr).toContain('Invalid --port');
  });

  it('reports doctor diagnostics', () => {
    const result = runCli(['doctor']);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain('Phrasix doctor');
    expect(result.stdout).toContain(`Node: ${process.version}`);
    expect(result.stdout).toContain('Offline: yes');
    expect(result.stdout).toContain('Domains: 12');
    expect(result.stdout).toContain('(ok)');
  });

  it('fails clearly on invalid config files and unknown config actions', () => {
    writeFileSync(path.join(configDir, 'config.json'), '{not json');
    const broken = runCli(['compile', 'Build a site']);
    expect(broken.status).toBe(2);
    expect(broken.stderr).toContain('not valid JSON');

    const doctor = runCli(['doctor']);
    expect(doctor.status).toBe(0);
    expect(doctor.stdout).toContain('(invalid)');

    const action = runCli(['config', 'reset']);
    expect(action.status).toBe(2);
    expect(action.stderr).toContain('Unknown config action');
  });
});
