# Prompt Engine

Phrasix uses one deterministic, local prompt-compilation core shared by every interface. No AI model, API key, account, or network connection is used.

## Pipeline

1. **Receive input** (`src/cli/io.ts`) — resolve positional text -> `--input` -> piped stdin -> interactive prompt; stream UTF-8, enforce the byte cap (1 MiB default), strip BOM, normalize line endings, and preserve the original request.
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
4. **Enrich** (`src/core/enricher.ts`)
   - Domain profiles supply suggested requirements/constraints, deliverables, assumptions, clarification rules, edge cases, acceptance criteria, and validation checks.
   - User facts (`requirements`, `constraints`, `context`) stay separate from inferred items (`suggestedRequirements`, `suggestedConstraints`, `assumptions`, `deliverables`).
5. **Compile** (`src/core/compiler.ts`, orchestrated by `src/core/pipeline.ts`)
   - Assembles the level-specific compiled prompt from the analyzed request and enrichment.
   - When explicitly enabled, the optional team addon (`src/team/`) builds a deterministic team plan (role charters, ownership/task graph, handoff contract, device-aware limits, engineering specification) from the compiled prompt and attaches it as `team` / appends it to Markdown.
   - Warnings and clarification questions are returned as diagnostics, not embedded in the prompt.
6. **Validate** (`src/core/validator.ts`)
   - Runtime Zod schema validation of the compiled prompt and optional team plan.
   - Invariants: non-empty goal, goal preserves original wording, no empty/duplicate list items. Team invariants: unique role/task IDs, orchestrator present, no dependency cycles, known dependencies/roles, non-overlapping concurrent write paths, owned paths do not match forbidden paths, role count within budget.
   - Rendered output validation: JSON parses and matches the schema; Markdown includes the Goal section.
7. **Serialize** (`src/output/markdown.ts`, `src/output/json.ts`)
   - Markdown and JSON render the same compiled prompt object.
   - Diagnostics (warnings and clarification questions) are formatted separately (`src/output/diagnostics.ts`) and written to stderr by the CLI; stdout stays clean.

## Levels

| Level    | Included                                                                                                                               |
| -------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Quick    | Goal, explicit requirements/constraints, up to 2 suggested requirements + 1 suggested constraint, 1 deliverable, up to 1 clarification |
| Standard | Adds role, context, more suggestions, all deliverables, matched assumptions, up to 2 clarifications                                    |
| Advanced | Full suggestions, edge cases, acceptance criteria, validation checks, up to 3 clarifications                                           |

Advanced adds completeness, not filler.

## Clarification policy

Questions come from domain rules and are asked only when key terms are missing from the input. Contradictions add a priority-resolution question. The number of questions is capped by level, and clarifications are not interrogations: optional details stay as labeled assumptions instead. Clarification questions and warnings are emitted as diagnostics to stderr, never mixed into the compiled prompt.

## Intent preservation

- `originalInput` is stored unchanged (trimmed).
- `goal` is derived from the original text and validated to appear in it.
- Named technologies and constraints are preserved in extracted items.
- Domain enrichment never gets promoted into the user's explicit requirement list.

## Optional team plan

Team mode is off by default and never changes single-agent output when off. When enabled, the same deterministic prompt is extended with an orchestrated plan rather than replaced. Device profiles are validated allowlisted inputs; if absent, the plan assumes sequential execution. Phrasix only compiles the team plan and protocol — it does not execute roles, spawn subagents, or enforce ownership/concurrency at runtime. See [`LAYER.md`](LAYER.md) for configuration, device privacy rules, and host fallback behavior.

## Limitations

- Extraction is deterministic heuristics, not full natural-language understanding. Subtle nuance or unusual phrasing may be missed.
- Classification is keyword-based; explicit `--domain` is available for borderline cases.
- Non-English text is preserved safely but English cue words drive extraction and classification.
- The compiler does not execute generated instructions, code, or shell commands.
