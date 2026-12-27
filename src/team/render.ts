import type { TeamPlan } from './schema.js';

export function renderTeamMarkdown(plan: TeamPlan): string[] {
  const lines: string[] = ['## Team Orchestration Plan', ''];
  lines.push('### Execution Model', '');
  lines.push(`- **Detail tier:** ${plan.detail}`);
  lines.push(`- **Subagent role budget:** ${plan.maxAgents}`);
  lines.push(`- **Max corrective rounds:** ${plan.maxRounds}`);
  lines.push(`- **Prompt character budget:** ${plan.maxChars}`);
  lines.push(
    `- **Device profile source:** ${plan.device.source} (confidence: ${plan.device.confidence})`,
  );
  if (plan.device.platform || plan.device.arch) {
    lines.push(
      `- **Platform:** ${[plan.device.platform, plan.device.arch].filter(Boolean).join(' ')}`,
    );
  }
  if (plan.device.cpuCount) lines.push(`- **Logical CPU cores:** ${plan.device.cpuCount}`);
  if (plan.device.memoryGb) lines.push(`- **Memory (GiB):** ${plan.device.memoryGb}`);
  if (plan.device.gpu) lines.push(`- **GPU:** ${plan.device.gpu}`);
  if (plan.device.contextWindowTokens) {
    lines.push(`- **Context window tokens:** ${plan.device.contextWindowTokens}`);
  }
  lines.push(
    `- **Agents available on device:** ${plan.device.agents.length > 0 ? plan.device.agents.join(', ') : 'none detected'}`,
  );
  lines.push(
    `- **Tools available on device:** ${plan.device.tools.length > 0 ? plan.device.tools.join(', ') : 'none detected'}`,
  );
  lines.push(`- **Recommended parallel agents:** ${plan.device.recommendedParallelAgents}`);
  lines.push(`- **Active subagent concurrency limit:** ${plan.device.maxParallelAgents}`);
  if (plan.device.notes.length > 0) {
    lines.push(`- **Safe device notes:** ${plan.device.notes.join('; ')}`);
  }
  if (plan.device.source === 'none') {
    lines.push(
      '- **Device note:** no system profile was supplied; execute conservatively with one active subagent and sequential heavy commands.',
    );
  } else {
    lines.push(
      '- **Device note:** the profile is validated and allowlisted; it contains no usernames, home paths, credentials, or host identifiers.',
    );
  }
  lines.push(
    '- **Shared file rule:** only the orchestrator integration task may edit shared manifests, lockfiles, shared configuration, or README.',
    '- **Ownership rule:** concurrent tasks must have disjoint write paths; a subagent that needs a path it does not own must stop and report a blocked handoff.',
    '- **Monitoring rule:** the orchestrator reviews every handoff before dispatch continues and never accepts unsupported “done” claims.',
    '- **Evidence rule:** final results distinguish verified facts, failed checks, unverified areas, assumptions, and residual risks.',
    '',
  );

  lines.push('### Orchestrator Protocol', '');
  plan.protocol.forEach((step, index) => lines.push(`${index + 1}. ${step}`));
  lines.push('');

  lines.push('### Roles', '');
  for (const role of plan.roles) {
    lines.push(`#### ${role.name}`, '');
    lines.push(`- **Role ID:** ${role.id}`);
    lines.push(`- **Kind:** ${role.kind}`);
    lines.push(`- **Mission:** ${role.mission}`);
    lines.push('', '**Responsibilities:**', '');
    role.responsibilities.forEach((item) => lines.push(`- ${item}`));
    lines.push('', '**Inputs:**', '');
    role.inputs.forEach((item) => lines.push(`- ${item}`));
    lines.push('', '**Outputs:**', '');
    role.outputs.forEach((item) => lines.push(`- ${item}`));
    lines.push('', '**Constraints:**', '');
    role.constraints.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
  }

  lines.push('### Task Graph and File Ownership', '');
  lines.push('| Task | Role | Depends on | Write paths (owned) |');
  lines.push('| --- | --- | --- | --- |');
  for (const task of plan.tasks) {
    lines.push(
      `| ${task.id} — ${task.title} | ${task.roleId} | ${
        task.dependsOn.length > 0 ? task.dependsOn.join(', ') : 'none'
      } | ${task.owns.join(', ')} |`,
    );
  }
  lines.push('');

  for (const task of plan.tasks) {
    lines.push(`#### Task ${task.id}: ${task.title}`, '');
    lines.push(`- **Owner role:** ${task.roleId}`);
    lines.push(
      `- **Dependencies:** ${task.dependsOn.length > 0 ? task.dependsOn.join(', ') : 'none'}`,
    );
    lines.push(`- **Owned write paths:** ${task.owns.join(', ')}`);
    lines.push(
      `- **Read-only paths:** ${task.readOnly.length > 0 ? task.readOnly.join(', ') : 'none'}`,
    );
    lines.push(`- **Forbidden paths:** ${task.forbidden.join(', ')}`);
    lines.push('- **Deliverables:**');
    task.deliverables.forEach((item) => lines.push(`  - ${item}`));
    lines.push('- **Acceptance criteria:**');
    task.acceptance.forEach((item) => lines.push(`  - ${item}`));
    lines.push('');
  }

  lines.push('### Handoff Contract', '');
  lines.push(`- **Format:** ${plan.handoff.format}`);
  lines.push(`- **Required fields:** ${plan.handoff.requiredFields.join(', ')}`);
  lines.push('', '**Handoff rules:**', '');
  plan.handoff.rules.forEach((rule) => lines.push(`- ${rule}`));
  lines.push('');
  lines.push('**Handoff JSON shape:**', '');
  lines.push('```json');
  lines.push(
    JSON.stringify(
      {
        taskId: 'task-id',
        roleId: 'role-id',
        status: 'completed | blocked | failed',
        summary: 'concise summary of the work and result',
        filesChanged: ['path/inside/owned/scope'],
        commandsRun: [{ command: 'exact command', exitCode: 0, outcome: 'observed result' }],
        testResults: [
          {
            name: 'check name',
            status: 'passed | failed | skipped | unverified',
            details: 'observed output',
          },
        ],
        assumptions: ['explicit assumption'],
        blockers: ['unresolved blocker'],
        risks: ['residual risk'],
        nextStep: 'recommended next action',
      },
      null,
      2,
    ),
  );
  lines.push('```', '');

  lines.push('### Engineering Specification', '');
  for (const section of plan.sections) {
    lines.push(`#### ${section.title}`, '');
    section.items.forEach((item) => lines.push(`- ${item}`));
    lines.push('');
  }

  lines.push('### Definition of Done', '');
  plan.definitionOfDone.forEach((item) => lines.push(`- ${item}`));
  lines.push('');

  return lines;
}
