import {
  capitalizeFirst,
  dedupeStrings,
  matchesTerm,
  normalizeForMatch,
  splitGoalAndAdditions,
  splitList,
  splitSegments,
  type TextAddition,
} from './text.js';

const NEGATIVE_CUE =
  /(?<![-\w])(?:must\s+not|mustn't|do\s+not|don't|should\s+not|shouldn't|avoid|without|never|exclude|forbid|prohibit|no(?![-\w])|only\b|max(?:imum)?|at\s+most|at\s+least|under|within|limit|cannot|can't|offline)\b/i;

const IMPERATIVE_START =
  /^(?:build|create|make|write|design|generate|fix|refactor|implement|add|develop|set\s+up|setup|draw|illustrate|animate|compile|plan|explain|analyze|analyse|research|review|draft|translate|summarize|summarise|compare|list|solve|improve)\b/i;

const CONTEXT_CUE =
  /^(?:(?:this|it)\s+is\s+for\b|for\b)|\baimed\s+at\b|\btarget(?:ed)?\s+at\b|\bused\s+by\b/i;

export interface AnalyzedRequest {
  originalInput: string;
  goal: string;
  context: string[];
  requirements: string[];
  constraints: string[];
}

function normalizeItem(value: string): string {
  return capitalizeFirst(
    value
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[.!?;:]+$/, ''),
  );
}

function addAddition(addition: TextAddition, requirements: string[], constraints: string[]): void {
  const { cue, content } = addition;
  if (cue === 'without') {
    constraints.push(normalizeItem(`without ${content}`));
    return;
  }
  if (/^no\b/i.test(content)) {
    constraints.push(normalizeItem(content));
    return;
  }
  if (cue === 'using' || cue === 'built with' || cue === 'written in' || cue === 'powered by') {
    for (const item of splitList(content)) {
      requirements.push(normalizeItem(`Use ${item}`));
    }
    return;
  }
  for (const item of splitList(content)) {
    requirements.push(normalizeItem(`Include ${item}`));
  }
}

export function analyzeInput(input: string): AnalyzedRequest {
  const originalInput = input.replace(/\r\n/g, '\n').trim();
  const segments = splitSegments(originalInput);
  const requirements: string[] = [];
  const constraints: string[] = [];
  const context: string[] = [];
  let goal = '';

  for (const segment of segments) {
    const text = segment.text.trim();
    if (!text) continue;

    if (!goal) {
      const negative = NEGATIVE_CUE.test(text);
      const imperative = IMPERATIVE_START.test(text);
      if (CONTEXT_CUE.test(text) && !imperative) {
        context.push(normalizeItem(text));
        continue;
      }
      if (negative && !imperative) {
        constraints.push(normalizeItem(text));
        continue;
      }
      const { goal: core, additions } = splitGoalAndAdditions(text);
      if (core) {
        goal = normalizeItem(core);
      }
      for (const addition of additions) {
        addAddition(addition, requirements, constraints);
      }
      continue;
    }

    if (CONTEXT_CUE.test(text)) {
      context.push(normalizeItem(text));
    } else if (NEGATIVE_CUE.test(text)) {
      constraints.push(normalizeItem(text));
    } else {
      requirements.push(normalizeItem(text));
    }
  }

  if (!goal) {
    goal = normalizeItem(originalInput.split(/\r?\n/)[0] ?? originalInput);
  }
  if (!goal) goal = originalInput;

  return {
    originalInput,
    goal,
    context: dedupeStrings(context),
    requirements: dedupeStrings(requirements),
    constraints: dedupeStrings(constraints),
  };
}

const NEGATED_TERM_PATTERN =
  /\b(?:no|without|avoid(?:\s+using)?|do\s+not\s+use|don't\s+use|must\s+not\s+use|should\s+not\s+use|never\s+use|exclude|forbid)\s+(?:using\s+)?([a-z0-9][a-z0-9+#-]*(?:\.[a-z0-9]+)*(?:\s+[a-z0-9][a-z0-9+#-]*(?:\.[a-z0-9]+)*)?)/gi;

export function detectContradictions(input: string): string[] {
  const warnings: string[] = [];
  const original = input.replace(/\r\n/g, '\n');
  const lower = normalizeForMatch(original);
  const matches = [...original.matchAll(NEGATED_TERM_PATTERN)];

  let outside = original;
  for (const match of matches) {
    outside = outside.replace(match[0], ' ');
  }
  const outsideLower = normalizeForMatch(outside);

  for (const match of matches) {
    const term = (match[1] ?? '')
      .trim()
      .toLowerCase()
      .replace(/\s+(?:and|or|but)$/, '');
    if (!term) continue;
    if (matchesTerm(outsideLower, term)) {
      const warning = `Possible contradiction: "${term}" is excluded but also requested.`;
      if (!warnings.includes(warning)) warnings.push(warning);
    }
  }

  if (
    /\b(?:no|zero)\s+(?:external\s+)?dependenc|\bdependenc(?:y|ies)[- ]free\b/i.test(lower) &&
    /\b(?:use|using|with|built\s+with)\s+(?:react|vue|angular|next\.?js|svelte|bootstrap|tailwind|jquery)\b/i.test(
      lower,
    )
  ) {
    warnings.push(
      'Possible contradiction: no dependencies were requested, but a framework or library is requested.',
    );
  }

  if (
    /\boffline\b/i.test(lower) &&
    (/\b(?:call|fetch|request|sync\w*|download|consume)\b[^.!?]{0,40}\b(?:api|server|network|cloud|remote)\b/i.test(
      lower,
    ) ||
      /\breal-time\s+(?:api|data|sync)\b/i.test(lower))
  ) {
    warnings.push(
      'Possible contradiction: offline use conflicts with calling a remote API or service.',
    );
  }

  if (
    /\b(?:must\s+be\s+dark|dark\s+mode\s+only|only\s+dark)\b/i.test(lower) &&
    /\b(?:must\s+be\s+light|light\s+mode\s+only|only\s+light)\b/i.test(lower)
  ) {
    warnings.push('Possible contradiction: dark and light appearance requirements conflict.');
  }

  if (
    /\b(?:no|without|avoid|do\s+not\s+use|don't\s+use)\s+(?:using\s+)?javascript\b/i.test(lower) &&
    matchesTerm(outsideLower, 'react')
  ) {
    warnings.push('Possible contradiction: JavaScript is excluded, but React is also requested.');
  }

  return dedupeStrings(warnings);
}
