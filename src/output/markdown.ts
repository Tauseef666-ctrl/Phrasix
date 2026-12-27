import type { CompiledPrompt } from '../core/schema.js';
import { getDomainProfile } from '../domains/registry.js';
import { renderTeamMarkdown } from '../team/render.js';
import { TEAM_MARKER } from '../team/schema.js';

function section(title: string, items: string[]): string[] {
  if (items.length === 0) return [];
  return [`## ${title}`, '', ...items.map((item) => `- ${item}`), ''];
}

export function renderMarkdown(prompt: CompiledPrompt): string {
  const profile = getDomainProfile(prompt.domain);
  const lines: string[] = prompt.team
    ? [TEAM_MARKER, '', '# Compiled Prompt', '']
    : ['# Compiled Prompt', ''];
  lines.push(`- **Domain:** ${profile.label} (${prompt.domain})`);
  lines.push(`- **Level:** ${prompt.level}`);
  if (prompt.relatedDomains.length > 0) {
    const related = prompt.relatedDomains.map((id) => `${getDomainProfile(id).label} (${id})`);
    lines.push(`- **Related domains:** ${related.join(', ')}`);
  }
  lines.push('', '## Goal', '', prompt.goal, '');
  if (prompt.role) lines.push('## Role', '', prompt.role, '');

  lines.push(...section('Context', prompt.context));
  lines.push(...section('Requirements', prompt.requirements));
  lines.push(...section('Constraints', prompt.constraints));

  const suggested = [...prompt.suggestedRequirements, ...prompt.suggestedConstraints];
  lines.push(...section('Suggested Additions (inferred, optional)', suggested));
  lines.push(...section('Deliverables (suggested)', prompt.deliverables));
  lines.push(...section('Edge Cases', prompt.edgeCases));
  lines.push(...section('Acceptance Criteria', prompt.acceptanceCriteria));
  lines.push(...section('Validation', prompt.validation));
  lines.push(...section('Assumptions (adjust if incorrect)', prompt.assumptions));

  if (prompt.team) {
    lines.push(...renderTeamMarkdown(prompt.team));
  }

  return `${lines.join('\n').trimEnd()}\n`;
}
