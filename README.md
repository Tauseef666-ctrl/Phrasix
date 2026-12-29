<p align="center">
  <img src="docs/assets/banner.png" alt="Phrasix — local-first prompt compiler. Say it simply. Build it clearly." width="100%">
</p>

<p align="center">
  <a href="https://github.com/Tauseef666-ctrl/Phrasix/actions/workflows/ci.yml"><img src="https://github.com/Tauseef666-ctrl/Phrasix/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <img src="https://img.shields.io/badge/version-0.1.0-6366f1" alt="Version 0.1.0">
  <img src="https://img.shields.io/badge/node-%3E%3D22.13-0f172a" alt="Node.js 22.13 or newer">
  <img src="https://img.shields.io/badge/license-Apache--2.0-14b8a6" alt="Apache-2.0 license">
  <img src="https://img.shields.io/badge/network-none-22c55e" alt="Offline by default">
</p>

<p align="center">
  <strong>Phrasix improves the instruction. The existing AI performs the task.</strong>
</p>

---

## Contents

- [What is Phrasix?](#what-is-phrasix)
- [How it works](#how-it-works)
- [Output levels](#output-levels)
- [Automatic agent layer](#automatic-agent-layer)
- [Team plan addon](#team-plan-addon)
- [Quick start](#quick-start)
- [Examples](#examples)
- [Project structure](#project-structure)
- [Documentation](#documentation)
- [Status and verification](#status-and-verification)
- [License](#license)

## What is Phrasix?

Phrasix is a local-first prompt compiler. It turns ordinary human language into clear, complete, technically useful prompts for existing AI systems.

| It is                                                                 | It is not                                                                  |
| --------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| A deterministic prompt compiler and transformation CLI                | A chatbot, autonomous coding agent, model host, or OpenCode replacement    |
| A reusable Agent Skill for supported coding agents                    | Something that builds websites, edits repositories, or runs shell commands |
| An optional project-local prompt layer for OpenCode and Kilo Code     | A service that needs a database, Docker, cloud backend, or API key         |
| Optional deterministic team-plan addon with roles and file ownership  | An autonomous multi-agent runtime or hosted orchestrator                   |
| Markdown and JSON output with Quick, Standard, and Advanced levels    | An executor of the generated prompt                                        |
| Offline by default: no paid API, account, telemetry, or network calls | A replacement for Freebuff's missing prompt hook                           |

## How it works

<p align="center">
  <img src="docs/assets/workflow.png" alt="Pipeline: analyze, classify, compile, validate, output" width="100%">
</p>

```text
Human idea → analyze intent → classify domain → extract explicit requirements
→ enrich with labeled suggestions → compile → validate → Markdown/JSON
```

The compiler never executes the task it describes. See [`docs/PROMPT_ENGINE.md`](docs/PROMPT_ENGINE.md) for the full pipeline.

## Output levels

<p align="center">
  <img src="docs/assets/levels.png" alt="Quick, Standard, and Advanced output levels" width="100%">
</p>

| Level      | Best for                                  | What it adds                                       |
| ---------- | ----------------------------------------- | -------------------------------------------------- |
| `quick`    | Short, simple, or well-specified requests | Goal, explicit items, a few optional suggestions   |
| `standard` | Everyday requests                         | Role, context, deliverables, labeled assumptions   |
| `advanced` | Complex or high-constraint work           | Edge cases, acceptance criteria, validation checks |

## Automatic agent layer

An optional project-local layer prepares prompts before OpenCode or Kilo Code sees them. It is off by default and shared through `.phrasix/layer.json`:

```sh
phrasix layer install
phrasix layer ask
phrasix layer level standard
phrasix layer enhance on
phrasix launch opencode "Build a portfolio website"
phrasix launch kilo "Build a portfolio website" --enhance
phrasix layer on
phrasix layer off
```

- `ask` shows a preview in `phrasix launch` and asks whether to use the enhanced prompt, deterministic prompt, original request, or cancel. In-session plugins pass through in `ask` mode.
- `on` applies eligible prompts automatically; `off` disables the layer. Missing config defaults to `off`.
- `layer level simple|standard|advanced` picks the layer prompt level (`simple` is stored as `quick`).
- The optional planner stage runs the configured OpenCode/Kilo CLI in plan mode, validates bounded output, and falls back to the deterministic prompt on failure, with a recursion guard.
- OpenCode and Kilo Code plugins are verified with the real installed plugin to persist the compiled prompt when on and pass through when off. Full model-provider sessions are scheduled for the next validation phase.
- Freebuff 0.2.39 discovers the installed portable skill, and `phrasix launch freebuff` provides the manual fallback. Logged-in Freebuff end-to-end invocation is scheduled for the next validation phase.
- The layer never executes the request and does not modify global agent configuration.

See [`docs/LAYER.md`](docs/LAYER.md) for setup, modes, enhancement, skip rules, scope, future uses, scaling notes, and the side-by-side workflow.

## Team plan addon

The optional `--team` addon compiles larger requests into an orchestrated team plan appended to the normal compiled prompt. It stays off by default; single-agent output is unchanged unless `--team` or `phrasix layer team on` is used.

```sh
phrasix compile "Build a full-stack portfolio website with React, Node.js, tests" --team --level advanced
phrasix device --format json > .phrasix/device.json
phrasix device --report ai-report.json --format json > .phrasix/device.json
phrasix launch opencode "Build a full-stack portfolio website" --team --yes
phrasix layer team on
phrasix layer team off
```

The team plan includes orchestrator and subagent role charters, a dependency task graph, per-task write ownership (`owns`, `readOnly`, `forbidden`), shared-file ownership for the integration task, a structured handoff contract, engineering specification sections, and a definition of done. The deterministic validator rejects concurrent write overlap, ownership/forbidden conflicts, dependency cycles, unknown roles/dependencies, and role-budget overflow.

- `quick` uses an implementer + verifier; `standard` adds an architect and parallel implementers when domains allow; `advanced` adds the full role set, reviewer, and the most detailed engineering specification.
- Team limits live under `team` in `.phrasix/layer.json` (`maxAgents`, `maxRounds`, `maxChars`, defaults `5`, `1`, `60000`). `compile --team` and `launch --team` read those limits and `.phrasix/device.json` when present.
- `phrasix device` prints a safe allowlisted local baseline with source and confidence. `--report` merges a CLI-AI-collected report after strict schema validation and redaction; unknown identity/credential fields are rejected, and usernames, hostnames, home paths, environment references, tokens, and credentials are removed or redacted. Without a device profile the plan assumes sequential execution (1 active subagent).
- Host CLIs execute subagents only where they support them; otherwise the prompt directs sequential execution in one session or manual handoff, never claiming unsupported parallelism. Phrasix generates the plan and protocol; it does not execute it. Real-model team-plan runs inside host tools are scheduled for the next validation phase.

See [`docs/LAYER.md`](docs/LAYER.md) for the team configuration, device merge rules, ownership model, handoff schema, and verification status.

## Quick start

Requirements: **Node.js 22.13 or newer** and **npm** (tested locally with Node.js 26.15.0).

Install from npm (verified on 2026-12-29):

```sh
npm install -g phrasix
phrasix --version
```

- npm package: https://www.npmjs.com/package/phrasix
- npm provenance attestation: https://registry.npmjs.org/-/npm/v1/attestations/phrasix@0.1.0
- GitHub release: https://github.com/Tauseef666-ctrl/Phrasix/releases/tag/v0.1.0

From source:

```sh
npm install
npm run build
npm run check
node dist/cli/index.js --help
```

Optional local command link:

```sh
npm link
phrasix compile "Build a portfolio website"
```

## Examples

```sh
phrasix compile "Build a portfolio website" --level standard
phrasix compile "Create a cinematic animation" --domain animation
phrasix compile "Build an application" --level advanced
phrasix compile "Create a dashboard" --format json
phrasix compile --input examples/idea.md --output prompt.md
phrasix compile "Build a site" --max-bytes 4096
phrasix compile "Build a full-stack website" --team --level advanced
phrasix domains
phrasix device --format json
phrasix config
phrasix doctor
phrasix serve
phrasix layer status
phrasix layer ask
phrasix layer level simple
phrasix layer enhance on
phrasix layer team on
phrasix launch opencode "Build a portfolio website"
phrasix layer on
phrasix layer off
```

Example Markdown output for `phrasix compile "Build a portfolio website"`:

```md
# Compiled Prompt

- **Domain:** Website Development (web)
- **Level:** standard

## Goal

Build a portfolio website

## Role

Web developer

## Suggested Additions (inferred, optional)

- Use semantic HTML
- Ensure a responsive layout across mobile, tablet, and desktop
- Meet basic accessibility requirements: keyboard navigation, landmarks, and alt text
- Avoid unnecessary heavy dependencies
- Avoid layout shift and broken links or assets

## Deliverables (suggested)

- Complete website files ready to run or host
- Brief setup and run instructions

## Assumptions (adjust if incorrect)

- No specific framework, hosting target, or content was provided; sensible defaults are suggestions.
```

Warnings and clarification questions are diagnostics written to **stderr**; stdout contains only the compiled prompt. More generated examples are in [`examples/`](examples/).

## Project structure

```text
Phrasix/
├── src/
│   ├── cli/            # Entry point, I/O, exit codes, command modules
│   ├── config/         # Local config load/save
│   ├── core/           # Pipeline, analyzer, classifier, enricher, compiler, validator, schema, types
│   ├── domains/        # 11 domain profiles + General fallback
│   ├── layer/          # Shared project layer, launch specs, plugin installer
│   ├── output/         # Markdown/JSON renderers and diagnostics formatter
│   ├── team/           # Team plan compiler, ownership validator, device profile
│   ├── web/            # Local-only HTTP server and browser UI
│   └── identity.ts     # Product name and version
├── integrations/
│   ├── agent-skills/
│   │   └── phrasix/    # Portable Agent Skill (SKILL.md)
│   ├── kilo/           # Kilo Code chat.message plugin
│   └── opencode/       # OpenCode V2 prompt hook plugin
├── docs/
│   ├── assets/         # README banner and diagrams
│   └── *.md            # Guides and reference documentation
├── examples/           # Sample ideas and golden outputs
├── tests/              # Vitest unit and CLI tests
├── blueprint.md        # Integration blueprint
└── .github/            # CI, release workflow, issue/PR templates
```

## Documentation

| Getting started                      | Reference                              | Project                                        |
| ------------------------------------ | -------------------------------------- | ---------------------------------------------- |
| [Installation](docs/INSTALLATION.md) | [CLI reference](docs/CLI.md)           | [Agent integration](docs/AGENT_INTEGRATION.md) |
| [Usage guide](docs/USAGE.md)         | [Domains](docs/DOMAINS.md)             | [Agent layer](docs/LAYER.md)                   |
| [Linux](docs/LINUX.md)               | [Prompt engine](docs/PROMPT_ENGINE.md) | [Contributing](CONTRIBUTING.md)                |
| [Windows](docs/WINDOWS.md)           | [Local web UI](docs/WEB.md)            | [Security](SECURITY.md)                        |
| [Android Termux](docs/TERMUX.md)     | [Integration blueprint](blueprint.md)  | [Roadmap](ROADMAP.md)                          |
|                                      |                                        | [Release checklist](docs/RELEASE.md)           |
|                                      |                                        | [Changelog](CHANGELOG.md)                      |

## Release 0.1.0 — shipped and verified

**Phrasix 0.1.0** is published and available through npm and GitHub:

| Channel          | Link                                                                                          |
| ---------------- | --------------------------------------------------------------------------------------------- |
| npm package      | https://www.npmjs.com/package/phrasix (`phrasix@0.1.0`, dist-tag `latest`)                    |
| Provenance       | https://registry.npmjs.org/-/npm/v1/attestations/phrasix@0.1.0 (SLSA provenance v1)           |
| GitHub release   | https://github.com/Tauseef666-ctrl/Phrasix/releases/tag/v0.1.0                                |
| Release workflow | https://github.com/Tauseef666-ctrl/Phrasix/actions/runs/52473817239 (OIDC trusted publishing) |

### Delivered and verified

**Core compiler**

- Deterministic TypeScript core: pipeline, analyzer, classifier, enricher, compiler, validator, and Zod schemas.
- 11 domain profiles plus a General Purpose fallback; Quick, Standard, and Advanced output levels; Markdown and JSON output.
- 13 golden fixtures covering quick/standard/advanced Markdown and JSON across all 12 domains, plus schema invariant tests.

**CLI and I/O**

- Commands: `compile`, `domains`, `device`, `config`, `doctor`, `serve`, `layer`, `launch`, `--help`, `--version`.
- Inline and file input/output, bounded UTF-8 stdin streaming, interactive input, EPIPE-safe output, predictable exit codes, and safe overwrite protection.
- 159 automated tests across 9 test files; typecheck, ESLint, Prettier formatting, and build pass (`npm run check`).
- Packed tarball (`npm pack`) install, CLI smoke test (including team plans, device profiles, and layer commands), and library import verified locally and in Linux CI.
- Identity/version sync tests, release-workflow tag/version guard, and release checklist (`docs/RELEASE.md`).

**Local web UI**

- `phrasix serve`: loopback-only server, browser form, Markdown/JSON output, separate diagnostics, and capped input.
- Verified by automated tests, a manual Linux smoke test, and a headless Chromium 159 interaction pass on Linux (form compile in Markdown and JSON, diagnostics, domain override, Copy button, no console errors, loopback-only requests).

**Agent integration**

- Portable Agent Skill at `integrations/agent-skills/phrasix/SKILL.md`.
- OpenCode skill discovery, loading, and invocation verified with OpenCode v2.5.1 via `opencode.json`; skill loading verified on Termux with OpenCode v2.6.7.
- Kilo Code skill discovery verified with `kilo 7.8.40`, `kilocode 7.10.0`, and Windows CI (`@kilocode/cli@7.10.0`).
- Freebuff 0.2.39 import/scan discovery verified.
- Optional project-local agent layer: shared `.phrasix/layer.json` toggle, `phrasix layer on|off|ask|level|enhance|team|status|install`, and `phrasix launch`.
- OpenCode v2.5.1 and Kilo 7.8.40/7.10.0 plugins verified with the real installed plugin to persist the compiled prompt when on and pass through when off.
- OpenCode planner enhancement verified end-to-end with `opencode/deepseek-v4.1-flash-free` in an isolated temporary environment.

**Team plan addon**

- Deterministic role/task/ownership/handoff planning with orchestrator and subagent charters, dependency task graph, non-overlapping file ownership, shared-file integration ownership, handoff contract, engineering specification, and definition of done.
- Deterministic validation for write overlap, ownership/forbidden conflicts, dependency cycles, unknown roles/dependencies, and role-budget overflow.
- `compile --team`, `launch --team`, `layer team on|off`, team marker skip rules, and `team.maxChars` budget.
- `phrasix device` local allowlisted baseline, strict merged AI-report schema validation/redaction/rejection, source and confidence tracking, and project device-profile loading.
- Covered by unit and CLI tests locally and in CI.

**Platforms and CI**

- Linux and Windows CI with Node.js 22 and 24 (4 jobs), including identity sync tests, layer/team/device tests, web UI server tests, PowerShell stdin piping, `npm link`, and Kilo Code skill loading.
- Physical Android 16 Termux validation (`arm64-v8a`, `nodejs-lts` 24.24.0-1, npm 12.2.3, git 2.98.0): CLI, `npm run check` (79 tests at validation time), local web server HTTP checks, and OpenCode skill loading. The user confirmed the local web UI works visually in the Android browser on their physical device.
- Termux rootfs validation of the built CLI (Node.js 24.24.0, npm 12.2.3).

**Public release**

- Published `phrasix@0.1.0` on 2026-12-29 from GitHub Actions using OIDC trusted publishing with SLSA provenance: https://www.npmjs.com/package/phrasix.
- Clean registry installs (`npm install phrasix@0.1.0` and a temporary-prefix global install) verified with `phrasix --version` (`0.1.0`), `phrasix doctor`, and JSON compile.
- GitHub release `v0.1.0` published with synchronized release notes: https://github.com/Tauseef666-ctrl/Phrasix/releases/tag/v0.1.0.

### Planned for future releases

- macOS installation validation.
- Freebuff logged-in end-to-end skill invocation.
- Full model-provider sessions for the OpenCode/Kilo layer plugins and Kilo planner enhancement.
- Real-model team-plan execution inside OpenCode/Kilo, including host-native subagent dispatch where supported and sequential/manual fallback otherwise.
- Per-prompt confirmation inside OpenCode/Kilo sessions when a safe supported UI hook is available.

Product, npm package, CLI, and skill name: **Phrasix** / **phrasix**.

## License

Copyright 2026 Tauseef Khan. Licensed under Apache-2.0. See [`LICENSE`](LICENSE) and [`NOTICE`](NOTICE).
