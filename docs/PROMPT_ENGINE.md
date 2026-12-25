# Prompt Engine

Phrasix uses one deterministic, local prompt-compilation core shared by every interface. No AI model, API key, account, or network connection is used.

## Pipeline

1. **Receive input** — trim and preserve the original request.
2. **Analyze** (`src/core/analyzer.ts`)
   - Split lines, bullets, and sentences.
   - Extract the goal (first request clause) from the original wording.
   - Pull explicit requirements from addition phrases (`using`, `with`, `including`, `featuring`, `built with`, etc.) and list items.
   - Pull explicit constraints from exclusion/limit cues (`without`, `do not`, `must not`, `avoid`, `no`, `only`, `max`, `offline`, etc.).
   - Pull context from supplied background phrases (`for ...`, `aimed at ...`, `used by ...`).
   - Detect contradictions:
     - a term both excluded and requested;
     - “no dependencies” plus a named framework/library;
     - “offline” plus a remote API/service;
     - dark-only plus light-only;
     - JavaScript excluded plus React requested.
3. **Classify** (`src/core/classifier.ts`)
   - Score keyword matches with word-boundary matching; multi-word terms score higher.
   - Pick the highest-scoring profile; record up to two related domains.
   - Fall back to `general` when nothing matches.
   - An explicit `--domain` overrides classification.
4. **Enrich and compile** (`src/core/compiler.ts`)
   - Domain profiles supply suggested requirements/constraints, deliverables, assumptions, clarification rules, edge cases, acceptance criteria, and validation checks.
   - User facts (`requirements`, `constraints`, `context`) stay separate from inferred items (`suggestedRequirements`, `suggestedConstraints`, `assumptions`, `deliverables`).
   - Suggestions are explicitly labeled optional in Markdown.
5. **Validate** (`src/core/validator.ts`)
   - Runtime Zod schema validation of the compiled prompt.
   - Invariants: non-empty goal, goal preserves original wording, no empty/duplicate list items.
   - Rendered output validation: JSON parses and matches the schema; Markdown includes the Goal section.
6. **Serialize** (`src/output/markdown.ts`, `src/output/json.ts`)
   - Markdown and JSON render the same compiled prompt object.

## Levels

| Level    | Included                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Quick    | Goal, explicit requirements/constraints, up to 2 suggested requirements + 1 suggested constraint, 1 deliverable, up to 1 clarification |
| Standard | Adds role, context, more suggestions, all deliverables, matched assumptions, up to 2 clarifications                                    |
| Advanced | Full suggestions, edge cases, acceptance criteria, validation checks, up to 3 clarifications                                           |

Advanced adds completeness, not filler.

## Clarification policy

Questions come from domain rules and are asked only when key terms are missing from the input. Contradictions add a priority-resolution question. The number of questions is capped by level, and clarifications are not interrogations: optional details stay as labeled assumptions instead.

## Intent preservation

- `originalInput` is stored unchanged (trimmed).
- `goal` is derived from the original text and validated to appear in it.
- Named technologies and constraints are preserved in extracted items.
- Domain enrichment never gets promoted into the user's explicit requirement list.

## Limitations

- Extraction is deterministic heuristics, not full natural-language understanding. Subtle nuance or unusual phrasing may be missed.
- Classification is keyword-based; explicit `--domain` is available for borderline cases.
- Non-English text is preserved safely but English cue words drive extraction and classification.
- The compiler does not execute generated instructions, code, or shell commands.
