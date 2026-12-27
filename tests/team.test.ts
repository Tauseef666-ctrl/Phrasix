import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { InputError } from '../src/core/errors.js';
import { runPipeline } from '../src/core/pipeline.js';
import { CompiledPromptSchema } from '../src/core/schema.js';
import { validatePrompt } from '../src/core/validator.js';
import { renderJson } from '../src/output/json.js';
import { renderMarkdown } from '../src/output/markdown.js';
import {
  collectDeviceProfile,
  detectInstalledTools,
  loadProjectDeviceProfile,
  mergeDeviceReports,
  parseDeviceProfile,
  parseDeviceReport,
  recommendedParallelAgents,
  renderDeviceMarkdown,
  sanitizeDeviceReport,
} from '../src/team/device.js';
import { renderTeamMarkdown } from '../src/team/render.js';
import { DeviceProfileSchema, TEAM_MARKER, type TeamPlan } from '../src/team/schema.js';
import { validateTeamOutputLength } from '../src/team/team.js';
import { validateTeamPlan } from '../src/team/validate.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cliSource = path.join(root, 'src/cli/index.ts');
const tsxLoader = import.meta.resolve('tsx');

let workDir = '';
let configDir = '';

beforeEach(() => {
  workDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-team-'));
  configDir = mkdtempSync(path.join(os.tmpdir(), 'phrasix-team-config-'));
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

function clonePlan(plan: TeamPlan): TeamPlan {
  return JSON.parse(JSON.stringify(plan)) as TeamPlan;
}

const FULL_STACK_REQUEST =
  'Build a full-stack portfolio website with React frontend, Node.js REST API, authentication, and tests.';

describe('team plan', () => {
  it('builds level-appropriate roles, tasks, ownership, and handoff contracts', () => {
    const plans = new Map<string, TeamPlan>();
    const lengths = new Map<string, number>();
    for (const level of ['quick', 'standard', 'advanced'] as const) {
      const { prompt } = runPipeline({
        input: FULL_STACK_REQUEST,
        level,
        team: { enabled: true },
      });
      expect(prompt.team).toBeDefined();
      if (!prompt.team) return;
      plans.set(level, prompt.team);
      expect(validatePrompt(prompt)).toEqual({ valid: true, errors: [] });

      const plan = prompt.team;
      expect(plan.device.source).toBe('none');
      expect(plan.device.confidence).toBe('none');
      expect(plan.device.maxParallelAgents).toBe(1);
      expect(plan.roles.some((role) => role.id === 'orchestrator')).toBe(true);
      expect(plan.roles.some((role) => role.id === 'verifier')).toBe(true);
      expect(plan.tasks.some((task) => task.id === 'integration')).toBe(true);
      expect(plan.tasks.some((task) => task.id === 'verify')).toBe(true);
      expect(plan.tasks.find((task) => task.id === 'integration')?.roleId).toBe('orchestrator');
      expect(plan.handoff.requiredFields).toContain('filesChanged');
      expect(plan.handoff.requiredFields).toContain('testResults');
      expect(plan.definitionOfDone.length).toBeGreaterThan(0);

      const markdown = renderMarkdown(prompt);
      expect(markdown.startsWith(TEAM_MARKER)).toBe(true);
      expect(markdown).toContain('# Compiled Prompt');
      expect(markdown).toContain('## Team Orchestration Plan');
      expect(markdown).toContain('### Orchestrator Protocol');
      expect(markdown).toContain('### Task Graph and File Ownership');
      expect(markdown).toContain('### Handoff Contract');
      expect(markdown).toContain('### Engineering Specification');
      expect(markdown).toContain('### Definition of Done');
      expect(markdown).toContain('host-native subagent');
      lengths.set(level, markdown.split(/\s+/).filter(Boolean).length);

      const parsedJson = CompiledPromptSchema.parse(JSON.parse(renderJson(prompt)));
      expect(parsedJson.team?.roles.length).toBe(plan.roles.length);
    }

    expect(plans.get('quick')?.maxAgents).toBe(2);
    expect(plans.get('standard')?.maxAgents).toBe(4);
    expect(plans.get('advanced')?.maxAgents).toBe(5);
    expect(plans.get('quick')?.roles.some((role) => role.id === 'architect')).toBe(false);
    expect(plans.get('standard')?.roles.some((role) => role.id === 'architect')).toBe(true);
    expect(plans.get('advanced')?.roles.some((role) => role.id === 'reviewer')).toBe(true);
    expect(lengths.get('advanced') ?? 0).toBeGreaterThan(2500);
    expect(lengths.get('advanced') ?? 0).toBeGreaterThan(lengths.get('standard') ?? 0);
    expect(lengths.get('standard') ?? 0).toBeGreaterThan(lengths.get('quick') ?? 0);
  });

  it('generates non-overlapping ownership across domains and related-domain plans', () => {
    const requests = [
      'Implement a CLI tool in TypeScript',
      'Build a full-stack app with React frontend, Node backend, database, auth, tests',
      'Build a REST API with Node.js and a React frontend and PostgreSQL database',
      'Build a desktop Electron app with a Python backend',
      'Design a logo and brand identity',
      'Create a 3D product scene with Three.js',
    ];
    for (const input of requests) {
      for (const level of ['quick', 'standard', 'advanced'] as const) {
        const { prompt } = runPipeline({ input, level, team: { enabled: true } });
        expect(prompt.team).toBeDefined();
        expect(validatePrompt(prompt)).toEqual({ valid: true, errors: [] });
        expect(validateTeamPlan(prompt.team!)).toEqual([]);
      }
    }
  });

  it('is deterministic, opt-in, and respects configured limits', () => {
    const first = runPipeline({
      input: FULL_STACK_REQUEST,
      level: 'advanced',
      team: { enabled: true, maxAgents: 2, maxRounds: 2, maxChars: 50_000 },
    });
    const second = runPipeline({
      input: FULL_STACK_REQUEST,
      level: 'advanced',
      team: { enabled: true, maxAgents: 2, maxRounds: 2, maxChars: 50_000 },
    });
    expect(renderMarkdown(first.prompt)).toBe(renderMarkdown(second.prompt));
    expect(first.prompt.team?.maxAgents).toBe(2);
    expect(first.prompt.team?.maxRounds).toBe(2);
    expect(first.prompt.team?.maxChars).toBe(50_000);
    expect(first.prompt.team?.protocol.join(' ')).toContain('2 corrective rounds');

    const plain = runPipeline({ input: FULL_STACK_REQUEST, level: 'standard' });
    expect(plain.prompt.team).toBeUndefined();
    expect(renderMarkdown(plain.prompt).startsWith(TEAM_MARKER)).toBe(false);
    expect(plain.prompt).not.toHaveProperty('team');
  });

  it('rejects overlapping concurrent writes, cycles, forbidden owns, and role budget overflow', () => {
    const { prompt } = runPipeline({
      input: FULL_STACK_REQUEST,
      level: 'quick',
      team: { enabled: true },
    });
    const plan = prompt.team;
    expect(plan).toBeDefined();
    if (!plan) return;

    const implementationTasks = plan.tasks.filter((task) => task.id.startsWith('implement-'));
    expect(implementationTasks.length).toBeGreaterThanOrEqual(2);
    const a = implementationTasks[0];
    const b = implementationTasks[1];
    if (!a || !b) return;

    const overlap = clonePlan(plan);
    const overlapTasks = overlap.tasks.filter((task) => task.id.startsWith('implement-'));
    const overlapA = overlapTasks[0];
    const overlapB = overlapTasks[1];
    if (!overlapA || !overlapB) return;
    overlapB.owns = [overlapA.owns[0] ?? 'src/**'];
    expect(validateTeamPlan(overlap).join(' ')).toContain('overlapping write paths');

    const cycle = clonePlan(plan);
    const cycleA = cycle.tasks.find((task) => task.id === a.id);
    const cycleB = cycle.tasks.find((task) => task.id === b.id);
    if (!cycleA || !cycleB) return;
    cycleA.dependsOn = [cycleB.id];
    cycleB.dependsOn = [cycleA.id];
    expect(validateTeamPlan(cycle).join(' ')).toContain('cycle');

    const forbidden = clonePlan(plan);
    const forbiddenTask = forbidden.tasks.find((task) => task.id === a.id);
    if (!forbiddenTask) return;
    forbiddenTask.owns = ['.env'];
    forbiddenTask.forbidden = ['.env'];
    expect(validateTeamPlan(forbidden).join(' ')).toContain('matches forbidden path');

    const noOrchestrator = clonePlan(plan);
    noOrchestrator.roles = noOrchestrator.roles.filter((role) => role.id !== 'orchestrator');
    expect(validateTeamPlan(noOrchestrator).join(' ')).toContain('orchestrator role');

    const tooManyRoles = clonePlan(plan);
    tooManyRoles.maxAgents = 2;
    tooManyRoles.roles.push({
      ...tooManyRoles.roles[1]!,
      id: 'extra-role',
      kind: 'implementer',
    });
    expect(validateTeamPlan(tooManyRoles).join(' ')).toContain('exceed maxAgents');

    expect(validateTeamOutputLength('x'.repeat(11), { ...plan, maxChars: 10 })).toContain(
      'limit 10',
    );
    expect(validateTeamOutputLength('short', { ...plan, maxChars: 10 })).toBeUndefined();
  });

  it('applies device limits, confidence, and context constraints to the team plan', () => {
    const profile = parseDeviceProfile({
      schemaVersion: '1',
      source: 'ai-reported',
      platform: 'linux',
      arch: 'x64',
      cpuCount: 8,
      memoryGb: 16,
      agents: ['opencode'],
      tools: ['node'],
      gpu: 'RTX 4090',
      contextWindowTokens: 128_000,
    });
    expect(profile.confidence).toBe('medium');

    const { prompt } = runPipeline({
      input: FULL_STACK_REQUEST,
      level: 'standard',
      team: { enabled: true },
      device: profile,
    });
    const plan = prompt.team;
    expect(plan).toBeDefined();
    if (!plan) return;
    expect(plan.device.source).toBe('ai-reported');
    expect(plan.device.confidence).toBe('medium');
    expect(plan.device.recommendedParallelAgents).toBe(4);
    expect(plan.device.maxParallelAgents).toBe(4);
    expect(plan.sections.map((section) => section.title)).toContain(
      'Performance, device, and context limits',
    );
    const markdown = renderTeamMarkdown(plan).join('\n');
    expect(markdown).toContain('RTX 4090');
    expect(markdown).toContain('128000');
    expect(markdown).toContain('confidence: medium');
  });
});

describe('device profile', () => {
  it('collects a safe local baseline without identity or credential fields', () => {
    const profile = collectDeviceProfile();
    expect(DeviceProfileSchema.parse(profile)).toEqual(profile);
    expect(profile.platform).toBe(process.platform);
    expect(profile.arch).toBe(process.arch);
    expect(profile.cpuCount).toBeGreaterThan(0);
    expect(profile.memoryGb).toBeGreaterThan(0);
    expect(profile.source).toBe('detected');
    expect(profile.confidence).toBe('high');
    const json = JSON.stringify(profile);
    expect(json).not.toContain(os.homedir());
    expect(Object.keys(profile)).not.toContain('username');
    expect(Object.keys(profile)).not.toContain('hostname');
    expect(Object.keys(profile)).not.toContain('env');
    expect(renderDeviceMarkdown(profile)).toContain('confidence: high');
  });

  it('detects allowlisted tools from PATH and ignores unknown commands', () => {
    const binDir = path.join(workDir, 'bin');
    mkdirSync(binDir, { recursive: true });
    const suffix = process.platform === 'win32' ? '.EXE' : '';
    writeFileSync(path.join(binDir, `git${suffix}`), '');
    writeFileSync(path.join(binDir, `opencode${suffix}`), '');
    writeFileSync(path.join(binDir, 'not-a-real-tool'), '');
    expect(detectInstalledTools(binDir)).toEqual(['opencode', 'git']);
    expect(detectInstalledTools('')).toEqual([]);
  });

  it('redacts sensitive text, rejects unknown fields, and merges local facts first', () => {
    const report = parseDeviceReport({
      platform: 'linux /home/alice',
      gpu: 'GPU for alice@example.com',
      notes: [
        'hostname: secret-host',
        'token=supersecret',
        'key sk-abcdefgh12345678',
        '$HOME/.config',
        'C:\\Users\\alice\\file',
        'usable note',
      ],
      agents: ['kilo'],
      tools: ['node'],
    });
    const reportJson = JSON.stringify(report);
    expect(reportJson).not.toContain('alice');
    expect(reportJson).not.toContain('secret-host');
    expect(reportJson).not.toContain('sk-abcdefgh');
    expect(reportJson).not.toContain('$HOME');
    expect(report.platform).toBe('linux [redacted-home]');
    expect(report.notes).toContain('usable note');
    expect(report.notes?.join(' ')).toContain('[redacted-');

    expect(() => parseDeviceReport({ platform: 'linux', username: 'alice' })).toThrow(InputError);
    expect(() => parseDeviceReport({ platform: 'linux', env: { HOME: '/home/alice' } })).toThrow(
      InputError,
    );
    expect(() => parseDeviceReport({ cpuCount: 0 })).toThrow(InputError);
    expect(sanitizeDeviceReport({ notes: [''] }).notes).toBeUndefined();

    const base = DeviceProfileSchema.parse({
      schemaVersion: '1',
      source: 'detected',
      confidence: 'high',
      platform: 'linux',
      arch: 'x64',
      cpuCount: 4,
      memoryGb: 8,
      agents: ['opencode'],
      tools: ['node'],
      notes: [],
    });
    const merged = mergeDeviceReports(base, {
      platform: 'win32',
      cpuCount: 1,
      gpu: 'RTX /home/bob',
      contextWindowTokens: 128_000,
      diskFreeGb: 50,
      agents: ['kilo', 'opencode'],
      tools: ['git'],
      notes: ['safe note'],
    });
    expect(merged.source).toBe('detected+ai');
    expect(merged.confidence).toBe('high');
    expect(merged.platform).toBe('linux');
    expect(merged.cpuCount).toBe(4);
    expect(merged.gpu).toBe('RTX [redacted-home]');
    expect(merged.agents).toEqual(['opencode', 'kilo']);
    expect(merged.tools).toEqual(['git', 'node']);
    expect(merged.contextWindowTokens).toBe(128_000);
    expect(merged.diskFreeGb).toBe(50);
    expect(merged.notes).toEqual(['safe note']);
  });

  it('defaults profile confidence, falls back conservatively, and validates bad project profiles', () => {
    const aiProfile = parseDeviceProfile({
      schemaVersion: '1',
      source: 'ai-reported',
      platform: 'linux',
    });
    expect(aiProfile.confidence).toBe('medium');
    expect(aiProfile.agents).toEqual([]);
    expect(aiProfile.tools).toEqual([]);
    expect(aiProfile.notes).toEqual([]);

    expect(
      recommendedParallelAgents(
        DeviceProfileSchema.parse({
          schemaVersion: '1',
          source: 'detected',
          cpuCount: 8,
          memoryGb: 16,
        }),
      ),
    ).toBe(4);
    expect(
      recommendedParallelAgents(
        DeviceProfileSchema.parse({
          schemaVersion: '1',
          source: 'detected',
          cpuCount: 4,
          memoryGb: 8,
        }),
      ),
    ).toBe(3);
    expect(
      recommendedParallelAgents(
        DeviceProfileSchema.parse({
          schemaVersion: '1',
          source: 'detected',
          cpuCount: 2,
          memoryGb: 4,
        }),
      ),
    ).toBe(2);
    expect(recommendedParallelAgents(undefined)).toBe(1);
    expect(() => parseDeviceProfile({ schemaVersion: '1', source: 'guessed' })).toThrow(InputError);

    const deviceDir = path.join(workDir, '.phrasix');
    mkdirSync(deviceDir, { recursive: true });
    expect(loadProjectDeviceProfile(workDir)).toBeUndefined();
    writeFileSync(path.join(deviceDir, 'device.json'), '{bad');
    expect(loadProjectDeviceProfile(workDir)).toBeUndefined();
    writeFileSync(
      path.join(deviceDir, 'device.json'),
      JSON.stringify({ schemaVersion: '1', source: 'detected', password: 'nope' }),
    );
    expect(loadProjectDeviceProfile(workDir)).toBeUndefined();
    writeFileSync(
      path.join(deviceDir, 'device.json'),
      JSON.stringify({ schemaVersion: '1', source: 'detected', cpuCount: 4, memoryGb: 8 }),
    );
    expect(loadProjectDeviceProfile(workDir)?.confidence).toBe('high');
  });
});

describe('team CLI and device integration', () => {
  it('compiles team plans in Markdown and JSON with --team only', () => {
    const markdown = runCli(['compile', FULL_STACK_REQUEST, '--team']);
    expect(markdown.status).toBe(0);
    expect(markdown.stdout.startsWith(TEAM_MARKER)).toBe(true);
    expect(markdown.stdout).toContain('## Team Orchestration Plan');

    const json = runCli([
      'compile',
      FULL_STACK_REQUEST,
      '--team',
      '--level',
      'advanced',
      '--format',
      'json',
    ]);
    expect(json.status).toBe(0);
    const parsed = CompiledPromptSchema.parse(JSON.parse(json.stdout));
    expect(parsed.team?.roles.some((role) => role.id === 'reviewer')).toBe(true);
    expect(validatePrompt(parsed).valid).toBe(true);

    const plain = runCli(['compile', FULL_STACK_REQUEST, '--format', 'json']);
    expect(plain.status).toBe(0);
    expect(JSON.parse(plain.stdout)).not.toHaveProperty('team');
  });

  it('uses project team config and device profile for --team and supports --device override', () => {
    const layerDir = path.join(workDir, '.phrasix');
    mkdirSync(layerDir, { recursive: true });
    writeFileSync(
      path.join(layerDir, 'layer.json'),
      JSON.stringify({
        mode: 'off',
        level: 'advanced',
        team: { enabled: false, maxAgents: 2, maxRounds: 2, maxChars: 50_000 },
      }),
    );
    writeFileSync(
      path.join(layerDir, 'device.json'),
      JSON.stringify({
        schemaVersion: '1',
        source: 'detected',
        platform: 'linux',
        arch: 'x64',
        cpuCount: 8,
        memoryGb: 16,
        agents: ['opencode'],
        tools: ['node'],
      }),
    );

    const fromProject = runCli(['compile', FULL_STACK_REQUEST, '--team', '--format', 'json']);
    expect(fromProject.status).toBe(0);
    const parsed = CompiledPromptSchema.parse(JSON.parse(fromProject.stdout));
    expect(parsed.team?.maxAgents).toBe(2);
    expect(parsed.team?.maxRounds).toBe(2);
    expect(parsed.team?.maxChars).toBe(50_000);
    expect(parsed.team?.device.source).toBe('detected');
    expect(parsed.team?.device.recommendedParallelAgents).toBe(4);
    expect(parsed.team?.device.maxParallelAgents).toBe(2);
    expect(parsed.team?.roles.some((role) => role.id === 'architect')).toBe(false);

    const deviceFile = path.join(workDir, 'gpu-profile.json');
    writeFileSync(
      deviceFile,
      JSON.stringify({
        schemaVersion: '1',
        source: 'ai-reported',
        platform: 'linux',
        arch: 'x64',
        cpuCount: 4,
        memoryGb: 8,
        gpu: 'RTX 3060',
      }),
    );
    const overridden = runCli([
      'compile',
      FULL_STACK_REQUEST,
      '--team',
      '--format',
      'json',
      '--device',
      deviceFile,
    ]);
    expect(overridden.status).toBe(0);
    const overriddenPrompt = CompiledPromptSchema.parse(JSON.parse(overridden.stdout));
    expect(overriddenPrompt.team?.device.source).toBe('ai-reported');
    expect(overriddenPrompt.team?.device.confidence).toBe('medium');
    expect(overriddenPrompt.team?.device.gpu).toBe('RTX 3060');
    expect(overriddenPrompt.team?.device.maxParallelAgents).toBe(2);
  });

  it('fails with a validation error when the team prompt exceeds the configured limit', () => {
    const layerDir = path.join(workDir, '.phrasix');
    mkdirSync(layerDir, { recursive: true });
    writeFileSync(
      path.join(layerDir, 'layer.json'),
      JSON.stringify({
        mode: 'off',
        team: { enabled: true, maxAgents: 5, maxRounds: 1, maxChars: 1000 },
      }),
    );
    const result = runCli(['compile', 'Build a portfolio website', '--team', '--level', 'quick']);
    expect(result.status).toBe(3);
    expect(result.stderr).toContain('Team prompt is');
  });

  it('reports safe device output and validates --device and --report inputs', () => {
    const device = runCli(['device', '--format', 'json']);
    expect(device.status).toBe(0);
    const profile = DeviceProfileSchema.parse(JSON.parse(device.stdout));
    expect(profile.platform).toBe(process.platform);
    expect(profile.source).toBe('detected');
    expect(profile.confidence).toBe('high');
    expect(device.stdout).not.toContain(os.homedir());
    expect(device.stdout).not.toContain('"username"');
    expect(device.stdout).not.toContain('"hostname"');

    const markdown = runCli(['device']);
    expect(markdown.status).toBe(0);
    expect(markdown.stdout).toContain('# Device Profile');
    expect(markdown.stdout).toContain('Recommended parallel agents');

    const reportFile = path.join(workDir, 'report.json');
    writeFileSync(
      reportFile,
      JSON.stringify({
        cpuCount: 1,
        gpu: 'NVIDIA RTX 4090',
        contextWindowTokens: 128_000,
        agents: ['kilo'],
        notes: ['safe /home/alice note'],
      }),
    );
    const merged = runCli(['device', '--format', 'json', '--report', reportFile]);
    expect(merged.status).toBe(0);
    const mergedProfile = DeviceProfileSchema.parse(JSON.parse(merged.stdout));
    expect(mergedProfile.source).toBe('detected+ai');
    expect(mergedProfile.cpuCount).toBe(os.availableParallelism());
    expect(mergedProfile.gpu).toBe('NVIDIA RTX 4090');
    expect(mergedProfile.contextWindowTokens).toBe(128_000);
    expect(mergedProfile.notes.join(' ')).toContain('[redacted-home]');

    const badReport = path.join(workDir, 'bad-report.json');
    writeFileSync(badReport, JSON.stringify({ platform: 'linux', username: 'alice' }));
    const invalidReport = runCli(['device', '--report', badReport]);
    expect(invalidReport.status).toBe(2);
    expect(invalidReport.stderr).toContain('Invalid device report');

    const badDevice = path.join(workDir, 'bad-device.json');
    writeFileSync(badDevice, JSON.stringify({ schemaVersion: '1', source: 'guessed' }));
    const invalidDevice = runCli([
      'compile',
      'Build a portfolio website',
      '--team',
      '--device',
      badDevice,
    ]);
    expect(invalidDevice.status).toBe(2);
    expect(invalidDevice.stderr).toContain('Invalid device profile');

    const missingReport = runCli(['device', '--report', path.join(workDir, 'missing.json')]);
    expect(missingReport.status).toBe(4);
    expect(missingReport.stderr).toContain('Could not read device report');
    expect(readFileSync(reportFile, 'utf8')).toContain('NVIDIA RTX 4090');
  });
});
