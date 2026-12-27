import type { TeamPlan, TeamTask } from './schema.js';

function staticPrefix(pattern: string): string {
  const normalized = pattern.trim().replaceAll('\\', '/').replace(/^\.\//, '');
  const wildcardIndex = normalized.search(/[*?[]/);
  return (wildcardIndex === -1 ? normalized : normalized.slice(0, wildcardIndex))
    .replace(/\/+$/, '')
    .toLowerCase();
}

export function pathsOverlap(a: string, b: string): boolean {
  const pa = staticPrefix(a);
  const pb = staticPrefix(b);
  if (!pa || !pb) return true;
  if (pa === pb) return true;
  return pa.startsWith(`${pb}/`) || pb.startsWith(`${pa}/`);
}

function globToRegExp(pattern: string): RegExp {
  const normalized = pattern.trim().replaceAll('\\', '/').replace(/^\.\//, '').toLowerCase();
  let source = '';
  for (let index = 0; index < normalized.length; index += 1) {
    const char = normalized[index];
    if (char === '*') {
      if (normalized[index + 1] === '*') {
        if (normalized[index + 2] === '/') {
          source += '(?:.*/)?';
          index += 2;
        } else {
          source += '.*';
          index += 1;
        }
      } else {
        source += '[^/]*';
      }
    } else if (char === '?') {
      source += '[^/]';
    } else {
      source += char?.replace(/[.+^${}()|[\]\\]/g, '\\$&') ?? '';
    }
  }
  return new RegExp(`^${source}$`);
}

function literalPathMatchesGlob(owned: string, forbidden: string): boolean {
  if (/[*?[]/.test(owned)) return false;
  const normalized = owned.trim().replaceAll('\\', '/').replace(/^\.\//, '').toLowerCase();
  const regex = globToRegExp(forbidden);
  if (regex.test(normalized)) return true;
  const slashIndex = normalized.indexOf('/');
  return slashIndex > 0 && regex.test(normalized.slice(slashIndex + 1));
}

function dependencyClosure(tasks: TeamTask[]): Map<string, Set<string>> {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const cache = new Map<string, Set<string>>();

  const visit = (id: string, stack: Set<string>): Set<string> => {
    const cached = cache.get(id);
    if (cached) return cached;
    const result = new Set<string>();
    if (stack.has(id)) return result;
    stack.add(id);
    for (const dep of byId.get(id)?.dependsOn ?? []) {
      if (!byId.has(dep)) continue;
      result.add(dep);
      for (const nested of visit(dep, stack)) result.add(nested);
    }
    stack.delete(id);
    cache.set(id, result);
    return result;
  };

  for (const task of tasks) visit(task.id, new Set());
  return cache;
}

function findCycle(tasks: TeamTask[]): boolean {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string): boolean => {
    const current = state.get(id);
    if (current === 'visiting') return true;
    if (current === 'done') return false;
    state.set(id, 'visiting');
    for (const dep of byId.get(id)?.dependsOn ?? []) {
      if (byId.has(dep) && visit(dep)) return true;
    }
    state.set(id, 'done');
    return false;
  };
  return tasks.some((task) => visit(task.id));
}

export function validateTeamPlan(plan: TeamPlan): string[] {
  const errors: string[] = [];
  const roleIds = new Set(plan.roles.map((role) => role.id));
  if (roleIds.size !== plan.roles.length) errors.push('role IDs must be unique');
  if (!roleIds.has('orchestrator')) errors.push('plan must include an orchestrator role');
  const subagentRoles = plan.roles.filter((role) => role.kind !== 'orchestrator');
  if (subagentRoles.length > plan.maxAgents) {
    errors.push(`subagent roles (${subagentRoles.length}) exceed maxAgents (${plan.maxAgents})`);
  }

  const taskIds = new Set(plan.tasks.map((task) => task.id));
  if (taskIds.size !== plan.tasks.length) errors.push('task IDs must be unique');
  if (findCycle(plan.tasks)) errors.push('task dependency graph contains a cycle');

  for (const task of plan.tasks) {
    if (!roleIds.has(task.roleId)) {
      errors.push(`task ${task.id}: unknown role ${task.roleId}`);
    }
    if (task.dependsOn.includes(task.id)) {
      errors.push(`task ${task.id}: depends on itself`);
    }
    for (const dep of task.dependsOn) {
      if (!taskIds.has(dep)) errors.push(`task ${task.id}: unknown dependency ${dep}`);
    }
    for (const owned of task.owns) {
      for (const forbidden of task.forbidden) {
        if (literalPathMatchesGlob(owned, forbidden)) {
          errors.push(`task ${task.id}: owned path ${owned} matches forbidden path ${forbidden}`);
        }
      }
    }
  }

  const closures = dependencyClosure(plan.tasks);
  for (let i = 0; i < plan.tasks.length; i += 1) {
    const a = plan.tasks[i];
    if (!a) continue;
    for (let j = i + 1; j < plan.tasks.length; j += 1) {
      const b = plan.tasks[j];
      if (!b) continue;
      const concurrent = !closures.get(a.id)?.has(b.id) && !closures.get(b.id)?.has(a.id);
      if (!concurrent) continue;
      for (const ownA of a.owns) {
        for (const ownB of b.owns) {
          if (pathsOverlap(ownA, ownB)) {
            errors.push(
              `concurrent tasks ${a.id} and ${b.id} have overlapping write paths: ${ownA} / ${ownB}`,
            );
          }
        }
      }
    }
  }

  return errors;
}
