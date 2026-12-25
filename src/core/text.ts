export function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function normalizeForMatch(text: string): string {
  return text.toLowerCase().replace(/\s+/g, ' ').trim();
}

export function matchesTerm(textLower: string, term: string): boolean {
  const normalized = normalizeForMatch(term);
  if (!normalized) return false;
  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalized)}([^a-z0-9]|$)`, 'i');
  return pattern.test(textLower);
}

export function matchesAny(textLower: string, terms: string[]): boolean {
  return terms.some((term) => matchesTerm(textLower, term));
}

export function capitalizeFirst(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return trimmed;
  const first = trimmed.charAt(0);
  const upper = first.toUpperCase();
  // Skip expansions like ß -> SS so derived goals stay a substring of the original input.
  return (upper.length === first.length ? upper : first) + trimmed.slice(1);
}

export function dedupeStrings(values: string[]): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of values) {
    const value = raw.replace(/\s+/g, ' ').trim();
    if (!value) continue;
    const key = value.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(value);
  }
  return result;
}

export interface TextSegment {
  text: string;
  isBullet: boolean;
}

export function splitSegments(input: string): TextSegment[] {
  const segments: TextSegment[] = [];
  for (const line of input.split(/\r?\n/)) {
    const bulletMatch = line.match(/^\s*(?:[-*•]|\d+[.)])\s+(.*)$/);
    const isBullet = Boolean(bulletMatch);
    const cleaned = (bulletMatch?.[1] ?? line).replace(/^\s*#{1,6}\s+/, '').trim();
    if (!cleaned) continue;
    const pieces = cleaned.split(/(?<=[.!?])\s+|;\s+/);
    for (const piece of pieces) {
      const text = piece.trim();
      if (text) segments.push({ text, isBullet });
    }
  }
  return segments;
}

export interface TextAddition {
  cue: string;
  content: string;
}

const NO_SPLIT_BEFORE_WITH = new Set([
  'compatible',
  'compatibility',
  'work',
  'works',
  'working',
  'integrate',
  'integrates',
  'integrated',
  'connect',
  'connects',
  'connected',
  'share',
  'shares',
  'sync',
  'syncs',
  'syncing',
  'synchronize',
  'synchronizes',
  'begin',
  'begins',
  'beginning',
  'start',
  'starts',
  'starting',
  'play',
  'plays',
  'playing',
  'replace',
  'replaces',
  'filled',
  'packed',
  'deal',
  'deals',
  'interact',
  'interacts',
  'interacting',
]);

export function splitList(text: string): string[] {
  return text
    .split(/\s*(?:,\s*and\s+|,\s*|\s+and\s+)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function splitGoalAndAdditions(
  segment: string,
  extraCues = '',
): { goal: string; additions: TextAddition[] } {
  const cuePattern = new RegExp(
    `\\s+(using|built\\s+with|written\\s+in|powered\\s+by|that\\s+includes|that\\s+has|including|featuring|without|with${extraCues ? `|${extraCues}` : ''})\\s+`,
    'gi',
  );
  const rawMatches = [...segment.matchAll(cuePattern)];
  const matches = rawMatches.filter((match) => {
    const cue = match[1]?.toLowerCase().replace(/\s+/g, ' ');
    if (cue !== 'with') return true;
    const before = segment.slice(0, match.index ?? 0).trim();
    const lastWord = before.match(/[a-zA-Z-]+$/)?.[0]?.toLowerCase() ?? '';
    return !NO_SPLIT_BEFORE_WITH.has(lastWord);
  });
  if (matches.length === 0) {
    return { goal: segment.trim(), additions: [] };
  }
  const first = matches[0];
  const firstIndex = first?.index ?? 0;
  const goal = segment.slice(0, firstIndex).trim();
  if (!goal) {
    return { goal: segment.trim(), additions: [] };
  }
  const additions: TextAddition[] = [];
  for (let index = 0; index < matches.length; index += 1) {
    const match = matches[index];
    if (!match) continue;
    const cue = (match[1] ?? '').toLowerCase().replace(/\s+/g, ' ');
    const contentStart = (match.index ?? 0) + match[0].length;
    const nextMatch = matches[index + 1];
    const contentEnd = nextMatch?.index ?? segment.length;
    const content = segment
      .slice(contentStart, contentEnd)
      .trim()
      .replace(/[.!?;:]+$/, '');
    if (content) additions.push({ cue, content });
  }
  return { goal, additions };
}
