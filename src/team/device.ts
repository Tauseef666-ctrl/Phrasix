import { existsSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { IoError, InputError } from '../core/errors.js';
import {
  DEVICE_AGENTS,
  DEVICE_TOOLS,
  DeviceProfileSchema,
  DeviceReportSchema,
  type DeviceProfile,
  type DeviceReport,
} from './schema.js';

const SENSITIVE_PATTERNS: Array<[RegExp, string]> = [
  [/\/home\/[^/\s]+/gi, '[redacted-home]'],
  [/\/Users\/[^/\s]+/gi, '[redacted-home]'],
  [/\/root(?:\/|\b)/gi, '[redacted-home]'],
  [/[A-Za-z]:\\Users\\[^\\\s]+/gi, '[redacted-home]'],
  [/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[redacted-email]'],
  [/\b(?:sk|pk|ghp|gho|github_pat|xoxb|AKIA)[A-Za-z0-9_-]{8,}\b/g, '[redacted-token]'],
  [/\b(?:token|password|passwd|secret|api[_-]?key)\s*[:=]\s*\S+/gi, '[redacted-credential]'],
  [/\b(?:username|user|hostname|host)\s*[:=]\s*\S+/gi, '[redacted-identity]'],
  [/\$(?:HOME|USER|USERNAME|LOGNAME|HOSTNAME)\b/gi, '[redacted-env]'],
  [/%USERPROFILE%|%USERNAME%|%COMPUTERNAME%/gi, '[redacted-env]'],
  [/\0/g, ' '],
];

function sanitizeText(value: string): string {
  let cleaned = value;
  for (const [pattern, replacement] of SENSITIVE_PATTERNS) {
    cleaned = cleaned.replace(pattern, replacement);
  }
  return cleaned.replace(/\s+/g, ' ').trim();
}

function sanitizeOptional(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const cleaned = sanitizeText(value);
  return cleaned || undefined;
}

export function sanitizeDeviceReport(report: DeviceReport): DeviceReport {
  const sanitized: DeviceReport = { ...report };
  const textFields = ['platform', 'arch', 'release', 'node', 'gpu'] as const;
  for (const field of textFields) {
    if (sanitized[field] === undefined) continue;
    const cleaned = sanitizeOptional(sanitized[field]);
    if (cleaned === undefined) delete sanitized[field];
    else sanitized[field] = cleaned;
  }
  if (sanitized.notes) {
    const notes = sanitized.notes.map(sanitizeText).filter(Boolean);
    if (notes.length > 0) sanitized.notes = notes;
    else delete sanitized.notes;
  }
  return sanitized;
}

function commandExists(command: string, envPath: string | undefined): boolean {
  if (!envPath) return false;
  const dirs = envPath.split(path.delimiter).filter(Boolean);
  const extensions =
    process.platform === 'win32'
      ? (process.env.PATHEXT ?? '.EXE;.CMD;.BAT;.COM')
          .split(';')
          .filter(Boolean)
          .map((ext) => ext.toLowerCase())
      : [''];
  for (const dir of dirs) {
    for (const ext of extensions) {
      if (existsSync(path.join(dir, `${command}${ext}`))) return true;
    }
  }
  return false;
}

export function detectInstalledTools(envPath: string | undefined = process.env.PATH): string[] {
  return [...DEVICE_AGENTS, ...DEVICE_TOOLS].filter((command) => commandExists(command, envPath));
}

export function collectDeviceProfile(): DeviceProfile {
  const installed = detectInstalledTools();
  const memoryGb = Math.round((os.totalmem() / 1024 ** 3) * 10) / 10;
  const freeMemoryGb = Math.round((os.freemem() / 1024 ** 3) * 10) / 10;
  return DeviceProfileSchema.parse({
    schemaVersion: '1',
    source: 'detected',
    confidence: 'high',
    platform: process.platform,
    arch: process.arch,
    release: sanitizeText(os.release()) || undefined,
    cpuCount: os.availableParallelism(),
    memoryGb,
    freeMemoryGb,
    terminal: Boolean(process.stdout.isTTY),
    node: process.versions.node,
    agents: DEVICE_AGENTS.filter((agent) => installed.includes(agent)),
    tools: DEVICE_TOOLS.filter((tool) => installed.includes(tool)),
    notes: [],
  });
}

export function mergeDeviceReports(base: DeviceProfile, report: DeviceReport): DeviceProfile {
  const sanitized = sanitizeDeviceReport(report);
  const merged: DeviceProfile = {
    ...base,
    source: 'detected+ai',
    confidence: base.confidence === 'high' ? 'high' : 'medium',
    ...(base.platform || sanitized.platform
      ? { platform: base.platform ?? sanitized.platform }
      : {}),
    ...(base.arch || sanitized.arch ? { arch: base.arch ?? sanitized.arch } : {}),
    ...(base.release || sanitized.release ? { release: base.release ?? sanitized.release } : {}),
    ...(base.cpuCount || sanitized.cpuCount
      ? { cpuCount: base.cpuCount ?? sanitized.cpuCount }
      : {}),
    ...(base.memoryGb || sanitized.memoryGb
      ? { memoryGb: base.memoryGb ?? sanitized.memoryGb }
      : {}),
    ...(base.freeMemoryGb !== undefined || sanitized.freeMemoryGb !== undefined
      ? { freeMemoryGb: base.freeMemoryGb ?? sanitized.freeMemoryGb }
      : {}),
    ...(base.terminal !== undefined || sanitized.terminal !== undefined
      ? { terminal: base.terminal ?? sanitized.terminal }
      : {}),
    ...(base.node || sanitized.node ? { node: base.node ?? sanitized.node } : {}),
    agents: DEVICE_AGENTS.filter(
      (agent) => base.agents.includes(agent) || sanitized.agents?.includes(agent),
    ),
    tools: DEVICE_TOOLS.filter(
      (tool) => base.tools.includes(tool) || sanitized.tools?.includes(tool),
    ),
    notes: [...base.notes, ...(sanitized.notes ?? [])].filter(
      (note, index, list) => list.indexOf(note) === index,
    ),
  };
  if (base.gpu || sanitized.gpu) merged.gpu = base.gpu ?? sanitized.gpu;
  if (sanitized.diskFreeGb !== undefined) merged.diskFreeGb = sanitized.diskFreeGb;
  if (sanitized.contextWindowTokens !== undefined) {
    merged.contextWindowTokens = sanitized.contextWindowTokens;
  }
  return DeviceProfileSchema.parse(merged);
}

export function recommendedParallelAgents(profile: DeviceProfile | undefined): number {
  if (!profile?.cpuCount || !profile.memoryGb) return 1;
  if (profile.cpuCount >= 8 && profile.memoryGb >= 16) return 4;
  if (profile.cpuCount >= 4 && profile.memoryGb >= 8) return 3;
  if (profile.cpuCount >= 2 && profile.memoryGb >= 4) return 2;
  return 1;
}

export function parseDeviceReport(json: unknown, source = 'device report'): DeviceReport {
  const parsed = DeviceReportSchema.safeParse(json);
  if (!parsed.success) {
    throw new InputError(
      `Invalid ${source}: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'profile'}: ${issue.message}`)
        .join('; ')}`,
    );
  }
  return sanitizeDeviceReport(parsed.data);
}

export function parseDeviceProfile(json: unknown, source = 'device profile'): DeviceProfile {
  const parsed = DeviceProfileSchema.safeParse(json);
  if (!parsed.success) {
    throw new InputError(
      `Invalid ${source}: ${parsed.error.issues
        .map((issue) => `${issue.path.join('.') || 'profile'}: ${issue.message}`)
        .join('; ')}`,
    );
  }
  const result = DeviceProfileSchema.parse(parsed.data);
  const cleaned = sanitizeDeviceReport(result);
  return DeviceProfileSchema.parse({
    ...cleaned,
    schemaVersion: result.schemaVersion,
    source: result.source,
    confidence: result.confidence,
  });
}

export function getProjectDeviceProfilePath(cwd: string = process.cwd()): string {
  return path.join(path.resolve(cwd), '.phrasix', 'device.json');
}

export function readDeviceProfileFileSync(file: string): DeviceProfile {
  let raw: string;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (error) {
    throw new IoError(
      `Could not read device profile ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new InputError(`Device profile is not valid JSON: ${file}`);
  }
  return parseDeviceProfile(json, `device profile ${file}`);
}

export function readDeviceReportFileSync(file: string): DeviceReport {
  let raw: string;
  try {
    raw = readFileSync(file, 'utf8');
  } catch (error) {
    throw new IoError(
      `Could not read device report ${file}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    throw new InputError(`Device report is not valid JSON: ${file}`);
  }
  return parseDeviceReport(json, `device report ${file}`);
}

export function loadProjectDeviceProfile(cwd: string = process.cwd()): DeviceProfile | undefined {
  const file = getProjectDeviceProfilePath(cwd);
  if (!existsSync(file)) return undefined;
  try {
    return readDeviceProfileFileSync(file);
  } catch {
    return undefined;
  }
}

export function renderDeviceMarkdown(profile: DeviceProfile): string {
  const lines = [
    '# Device Profile',
    '',
    `- **Source:** ${profile.source} (confidence: ${profile.confidence})`,
    `- **Platform:** ${profile.platform ?? 'unknown'} ${profile.arch ?? ''}`.trimEnd(),
    `- **CPU logical cores:** ${profile.cpuCount ?? 'unknown'}`,
    `- **Memory (GiB):** ${profile.memoryGb ?? 'unknown'}`,
    `- **Recommended parallel agents:** ${recommendedParallelAgents(profile)}`,
    `- **Available agent CLIs:** ${profile.agents.length > 0 ? profile.agents.join(', ') : 'none detected'}`,
    `- **Available tools:** ${profile.tools.length > 0 ? profile.tools.join(', ') : 'none detected'}`,
  ];
  if (profile.gpu) lines.push(`- **GPU:** ${profile.gpu}`);
  if (profile.diskFreeGb !== undefined) lines.push(`- **Free disk (GiB):** ${profile.diskFreeGb}`);
  if (profile.contextWindowTokens !== undefined) {
    lines.push(`- **Context window tokens:** ${profile.contextWindowTokens}`);
  }
  if (profile.notes.length > 0) {
    lines.push('', '## Safe Notes', '', ...profile.notes.map((note) => `- ${note}`));
  }
  return `${lines.join('\n').trimEnd()}\n`;
}
