import { InputError } from '../core/errors.js';

export const LAUNCH_AGENTS = ['opencode', 'kilo', 'freebuff'] as const;
export type LaunchAgent = (typeof LAUNCH_AGENTS)[number];

export interface LaunchSpec {
  agent: Exclude<LaunchAgent, 'freebuff'>;
  command: string;
  args: string[];
}

export function parseLaunchAgent(value: string): LaunchAgent {
  const cleaned = value.trim().toLowerCase();
  if (cleaned === 'kilocode') return 'kilo';
  if ((LAUNCH_AGENTS as readonly string[]).includes(cleaned)) return cleaned as LaunchAgent;
  throw new InputError(`Unknown agent "${value}". Choose one of: ${LAUNCH_AGENTS.join(', ')}.`);
}

export function buildLaunchSpec(agent: LaunchAgent, prompt: string): LaunchSpec {
  if (agent === 'freebuff') {
    throw new InputError(
      'Freebuff 0.2.39 does not accept an initial prompt or expose a prompt hook. Run "phrasix compile <request>" and paste the result into freebuff instead.',
    );
  }
  return { agent, command: agent, args: ['--prompt', prompt] };
}
