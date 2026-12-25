# Project Plan

> **Repository:** `Tauseef666-ctrl/Phrasix` (temporary repository name)  
> **Status:** Planning / initial implementation  
> **License target:** Apache-2.0  
> **Product:** Local-first prompt engineering utility

This document is the working baseline for product scope, behavior, architecture, integrations, implementation, testing, and release. **Phrasix is only the current repository name. It is not the confirmed permanent brand, npm package, or CLI command.**

## 1. Product definition

Build a focused utility that transforms ordinary human language into clear, complete, technically useful prompts for existing AI systems.

**The utility improves the instruction. The existing AI performs the task.**

It is a prompt compiler / prompt transformation tool—not a chatbot, autonomous coding agent, model host, or replacement for OpenCode or other agents.

### Problem

Users often know what they want but express it with incomplete context, missing constraints, unclear deliverables, or ambiguous requirements. This can lead to weak or misaligned AI results.

### Core workflow

1. Accept a natural-language request.
2. Detect the likely task domain, with a General purpose fallback.
3. Extract intent, requirements, constraints, and expected deliverables.
4. Identify material ambiguities or contradictions.
5. Ask a concise clarification only when the answer would materially change the result; otherwise label reasonable assumptions.
6. Compile a structured, ready-to-use prompt.
7. Return it as Markdown or JSON for the user to copy, export, or pass to an existing AI.

The tool must not execute the task described by the generated prompt.

## 2. Product principles

- Preserve the user's original intent; do not silently replace their goal.
- Add useful specificity, not arbitrary complexity or verbosity.
- Keep the basic experience low-friction.
- Separate user-provided requirements from inferred suggestions and assumptions.
- Make output portable plain text.
- Work locally and offline for the MVP.
- Do not require a paid API, hosted model, account, or provider.
- Keep the core deterministic and independently testable.
- Never execute generated code, shell commands, or task instructions automatically.

## 3. Scope

### MVP includes

- Natural-language input.
- General-purpose prompt improvement and fallback.
- Domain classification and requirement extraction.
- Prompt compilation and validation.
- Ambiguity/contradiction detection and focused clarification.
- Quick, Standard, and Advanced output levels.
- Markdown and JSON output.
- File input/output and standard input/output where practical.
- Basic local configuration.
- CLI help, diagnostics, and version command.
- One reusable Agent Skill for supported agents.
- Automated tests and documented platform validation.

### Explicitly excluded from MVP

- Chatbot or conversational AI product.
- Autonomous coding agent or task executor.
- Model hosting, inference, or model management.
- Mandatory cloud backend, API server, accounts, or authentication.
- Database or user profiles.
- Multi-agent orchestration or workflow engine.
- Docker requirement.
- Full web application.
- Plugin marketplace or complex extension framework.
- Automatic shell/code execution or project modification.

A web interface may be considered later and must reuse the same core compiler. It must not become a separate implementation of prompt logic.

## 4. Initial task domains

Start with a compact set:

1. **Software development:** application development, programming, architecture, debugging, refactoring, tests.
2. **Frontend and websites:** web pages, responsive UI, frontend frameworks, accessibility, browser behavior.
3. **Backend and APIs:** services, API contracts, validation, authentication requirements, errors, integrations.
4. **UI/UX and visual design:** user flows, design systems, layouts, interactions, visual direction.
5. **Animation and 3D:** motion, scenes, assets, timing, rendering, interaction, technical constraints.
6. **Image and video generation:** subject, composition, style, camera, motion, aspect ratio, exclusions, output requirements.
7. **General purpose:** writing, planning, explanation, research, and requests that do not fit elsewhere.

Use domain guidance only when relevant. Do not force software terminology into creative or general requests. Add domains later only when real use demonstrates the need.

## 5. Output levels and formats

| Level | Intended use | Expected behavior |
|---|---|---|
| Quick | Simple or well-specified requests | Concise and ready to paste |
| Standard | Most everyday requests | Requirements, constraints, and deliverables clearly structured |
| Advanced | Complex or high-constraint requests | More complete context, technical/workflow details, edge cases, validation, and acceptance criteria |

Advanced means more complete, not merely longer. Remove repeated or low-value instructions.

- **Markdown:** readable and portable for pasting into AI systems.
- **JSON:** structured output for scripts and future integrations.

Both formats must represent the same compiled content consistently.

## 6. Prompt construction behavior

When relevant, a compiled prompt may contain:

- Goal and context.
- Appropriate role or perspective.
- Functional requirements.
- Technical or creative constraints.
- Inputs and expected outputs.
- Edge cases.
- Acceptance criteria / definition of done.
- Testing or validation expectations.
- Explicit exclusions and things that must not change.

Do not mechanically include every section in every prompt.

### Clarification policy

Ask only if the missing information could materially change the output. Do not interrogate users about optional details. If an assumption is safe and reversible, state it clearly rather than blocking compilation.

### Intent-preservation policy

Do not invent requirements and present them as user instructions. Mark suggestions and assumptions. Preserve named technologies and constraints unless the user asks to reconsider them.

## 7. CLI interface

Command and executable names are provisional until the permanent brand is selected.

Example commands:

```sh
<tool> --help
<tool> --version
<tool> compile "Build a portfolio website"
<tool> compile "Create a cinematic animation" --domain animation
<tool> compile "Build an application" --level advanced
<tool> compile "Create a dashboard" --format json
<tool> compile --input idea.md --output prompt.md
<tool> domains
<tool> config
<tool> doctor
```

Expected CLI behavior:

- Clear help and actionable error messages.
- Explicit domain, level, and format options.
- File input/output and stdin/stdout where practical.
- No silent destructive overwrite behavior.
- stdout should remain suitable for piping; diagnostics go to stderr.
- Non-interactive use should be possible for scripts.
- No browser, GUI, database, container, or network connection required for basic compilation.

## 8. Agent integrations

### Strategy

Implement one portable **Agent Skill** following the Agent Skills convention. Do not create separate copies of the prompt-engineering logic for each agent.

The skill should describe when to invoke compilation, how to preserve intent, when clarification is justified, and how to return the compiled prompt without executing it.

### Initial priorities

1. **OpenCode:** first integration to implement and test.
2. **Freebuff:** compatibility target; verify its current skill-loading behavior before documenting setup.
3. **Kilo Code:** compatibility target; verify its current skill-loading behavior before documenting setup.

Claude Code and Qwen Code may be evaluated later using the same portable skill where supported. Do not claim compatibility until tested against a real supported version.

### Important distinctions

- Open-source agent software does not make every model or inference provider free.
- This prompt utility itself must not require a paid model or API.
- If an agent cannot load the skill directly, the standalone CLI can still generate a prompt for the user to paste into that agent.
- Termux compatibility of this utility must be tested independently; do not infer it from agent compatibility.
- The skill may suggest compilation for complex instructions, but must not intercept every casual request.
- Generating a prompt must not trigger execution of the described task.
- Add agent-specific adapters only when the shared skill format is insufficient.

## 9. Platform targets

Target:

- Android through Termux.
- Linux, including CachyOS.
- Windows.
- macOS, where practical.

Implementation constraints:

- Prefer portable Node.js and TypeScript.
- Avoid native dependencies unless justified.
- Avoid shell-specific assumptions and hard-coded paths.
- Handle path separators and text encoding correctly.
- Keep core logic independent of terminal UI features.
- Document runtime versions and platform limitations honestly.

A platform is supported only after installation, basic commands, file operations, and tests have been exercised on it.

## 10. Technical direction

### Proposed stack

- TypeScript.
- Node.js.
- Commander (or another small, stable CLI framework).
- Zod for input/output validation.
- Vitest for tests.
- ESLint and Prettier.
- npm initially.

Avoid unnecessary dependencies. Evaluate portability, bundle size, maintenance, and Termux compatibility before adding packages.

### Initial architecture

Start as one package. A monorepo is unnecessary for the MVP.

```text
src/
  core/
    compiler.ts
    analyzer.ts
    classifier.ts
    validator.ts
  domains/
    software.ts
    web.ts
    backend.ts
    design.ts
    animation.ts
    visual.ts
    general.ts
  cli/
    index.ts
  output/
    markdown.ts
    json.ts
  config/
integrations/
  agent-skills/
    <final-name>/
      SKILL.md
tests/
examples/
docs/
```

This is a proposed layout, not a reason to create empty placeholder files. Add modules when there is real functionality for them.

### Component responsibilities

- **Analyzer:** extract intent, requirements, constraints, and uncertainties.
- **Classifier:** select a domain or General purpose fallback.
- **Compiler:** transform analyzed input into a structured prompt.
- **Validator:** check output shape, required content, contradictions, and format validity.
- **Domain modules:** provide relevant domain guidance without duplicating core logic.
- **Output adapters:** serialize the compiled prompt as Markdown or JSON.
- **CLI:** handle arguments, files, configuration, and diagnostics.

Keep core compilation deterministic and independently testable. Any future model-assisted mode must be optional, clearly disclosed, and separate from the offline baseline.

## 11. Security and privacy

- Do not transmit prompts or files to remote services in the MVP.
- No analytics or telemetry by default.
- Do not request or store secrets.
- Treat imported files and generated content as untrusted input.
- Never execute generated shell commands, code, or instructions automatically.
- Prompt content must not override the tool's own safety or execution boundaries.
- Avoid logging sensitive prompt contents unnecessarily.
- Document any future network behavior before introducing it.

## 12. Testing strategy

### Core cases

- Short, long, incomplete, ambiguous, and contradictory requests.
- Explicit domain selection versus automatic classification.
- Multi-domain requests and General purpose fallback.
- Quick, Standard, and Advanced levels.
- Markdown and JSON validity.
- File input/output and stdin/stdout.
- Invalid arguments, missing files, and error paths.
- Unicode and non-English input if advertised.
- Preservation of the user's core intent.
- No accidental execution of the described task.

### Integration/platform cases

- Install and run on Termux.
- Install and run on Linux/CachyOS.
- Install and run on Windows.
- Validate OpenCode skill behavior with a real supported version.
- Test Freebuff and Kilo Code against documented versions.
- Mark untested platforms and integrations as unverified, not supported.

Use representative golden input/output fixtures, output schema validation, and invariant tests. Never claim tests passed unless they were actually run.

## 13. Development milestones

### Milestone 0 — Repository foundation

- Inspect repository state and default branch.
- Add and verify Apache-2.0 license.
- Add README and basic contributor/security/community documentation.
- Set up TypeScript, linting, formatting, tests, and CI.
- Ensure the temporary repository name is not hard-coded into product-facing interfaces.

### Milestone 1 — Deterministic core

- Define input and compiled-prompt types.
- Implement General purpose compilation.
- Extract requirements and constraints.
- Validate compiler output.
- Add Markdown and JSON serializers.
- Create golden test fixtures.

### Milestone 2 — Domain enrichment

- Add initial domain classification and domain guidance.
- Implement Quick, Standard, and Advanced levels.
- Add ambiguity and contradiction handling.
- Verify that enrichment does not distort intent.

### Milestone 3 — CLI MVP

- Add compile, domains, config, doctor, help, and version commands.
- Add file and standard input/output support.
- Add safe errors and diagnostics.
- Test on Linux and Termux first.

### Milestone 4 — Agent Skill

- Write the portable Agent Skill.
- Document OpenCode installation and usage.
- Test actual invocation and output.
- Evaluate Freebuff and Kilo Code and document only verified compatibility.

### Milestone 5 — Public MVP release

- Complete cross-platform testing.
- Finalize package and CLI naming after availability checks.
- Add release notes and versioning.
- Publish reproducible installation instructions.
- Provide real terminal demonstrations and examples.

A web UI is a later phase and must not delay a stable CLI.

## 14. Repository and release standards

Recommended repository files:

- `README.md` — purpose, boundaries, install, examples, current status.
- `LICENSE` — Apache-2.0, once added and verified.
- `CONTRIBUTING.md` — setup, tests, style, pull request expectations.
- `CODE_OF_CONDUCT.md` — community expectations.
- `SECURITY.md` — vulnerability reporting and security boundaries.
- `CHANGELOG.md` — user-visible changes.
- `ROADMAP.md` — milestone status and future direction.
- `PLAN.md` — this baseline plan.
- GitHub issue and pull request templates where useful.
- GitHub Actions CI for tests, linting, and type checking.

Use semantic versioning when publishing releases. Conventional Commits are recommended.

Suggested repository topics, to adjust as implementation matures: `prompt-engineering`, `prompt-compiler`, `prompt-optimizer`, `typescript`, `nodejs`, `cli`, `agent-skills`, `open-source`.

## 15. Naming and package identity

The current GitHub slug **Phrasix** is temporary. The permanent brand is not yet selected.

Before choosing a permanent name, check:

1. GitHub repository and organization conflicts.
2. npm package availability and existing package usage.
3. Domain availability and confusingly similar domains.
4. Relevant trademark databases, including India and international databases where appropriate.
5. Existing software products and similar brands.

Search results are not legal clearance. An npm lookup that returns no package does not guarantee a name is safe or permanently available.

Keep these identifiers distinct:

- Brand name: public product identity.
- Repository slug: GitHub path; can be renamed.
- npm package: registry identifier; may need a suffix or scope.
- CLI executable: terminal command.
- Agent Skill directory/name: integration identifier.

After choosing a name, use a consistent scheme. Avoid scattering the temporary name through source, package metadata, docs, and skill instructions. Centralize name/version where practical.

## 16. Initial setup

Inspect the repository before running initialization commands. Do not run `npm init` if a `package.json` already exists; preserve existing files.

Example starting commands:

```sh
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd Phrasix
npm init -y
npm install commander zod
npm install -D typescript tsx vitest @types/node eslint prettier
npx tsc --init
```

Then configure scripts for development, tests, linting, formatting, and type checking. Implement the General purpose compiler and tests before expanding domain behavior.

## 17. Success criteria

The MVP is ready when:

- A user can submit ordinary language and receive a materially clearer prompt.
- The compiler preserves intent and does not present invented requirements as facts.
- It selects a sensible domain or falls back gracefully.
- It asks only necessary clarification questions.
- The three output levels are distinct and useful.
- Markdown and JSON are valid and consistent.
- File and terminal workflows work reliably.
- Core functionality works offline without a paid API.
- The utility never executes the task it describes.
- Termux and Linux behavior have been tested and documented.
- OpenCode integration has been demonstrated with a real supported version.
- Other integrations are labelled according to actual test evidence.
- Installation, limitations, security, and contribution instructions are documented.

## 18. Effort estimate

These are planning estimates, not deadlines or guarantees.

| Stage | Estimate |
|---|---:|
| Working prototype | 3–5 days |
| CLI MVP | 1–2 weeks |
| Agent skill and integration validation | 1–2 weeks |
| Polished, tested public MVP | 2–4 weeks total |
| Later web interface | Additional 2–4 weeks |

A usable CLI MVP may take roughly 30–50 focused hours; a more polished release may take 50–80 hours. Actual effort depends on debugging, platform issues, and available focused time.

## 19. Change control

This plan is the baseline. Do not expand the product into a chatbot, autonomous agent, model provider, or workflow platform without an explicit product decision.

Before accepting a feature, ask:

1. Does it directly improve prompt transformation?
2. Is it necessary for the MVP?
3. Can it work without a paid service?
4. Does it preserve local-first and provider-independent behavior?
5. Does it add meaningful maintenance or platform complexity?
6. Can it be postponed without weakening the core?

Prefer the smallest implementation that solves the actual problem. Update this plan when scope decisions change and record significant changes in the changelog.

## 20. Immediate next actions

- [ ] Inspect the empty repository and confirm the default branch.
- [ ] Add and verify the Apache-2.0 license.
- [ ] Add this `PLAN.md` as the project baseline.
- [ ] Add a concise README explaining the product boundary.
- [ ] Initialize the TypeScript CLI foundation.
- [ ] Implement and test the General purpose compiler first.
- [ ] Keep the permanent brand, npm package, and CLI name undecided until checks are complete.
