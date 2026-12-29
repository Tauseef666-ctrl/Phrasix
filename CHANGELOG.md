# Changelog

All notable changes are documented here. The format follows Keep a Changelog and semantic versioning once public releases begin.

## [Unreleased]

### Added

- Added `NOTICE` with copyright attribution for Tauseef Khan and included it in the published package files.

## [0.1.0] — 2026-12-29

### Added

- Deterministic prompt compiler core: pipeline, analyzer, keyword classifier, enricher, compiler, validator, Markdown/JSON serializers, and Zod schemas.
- 11 domain profiles (`software`, `web`, `frontend`, `backend`, `application`, `design`, `animation`, `motion`, `3d`, `image`, `video`) plus `general` fallback.
- Quick, Standard, and Advanced output levels.
- Contradiction detection and focused clarification rules; warnings and clarifications are emitted as stderr diagnostics.
- Local config (`phrasix config`, `config set <key> <value>`).
- CLI commands: `compile`, `domains`, `device`, `config`, `doctor`, `serve`, `layer`, `launch`, `--help`, `--version`.
- Inline text, file input/output, bounded UTF-8 stdin streaming (1 MiB default cap, `--max-bytes`), interactive input, overwrite protection (`--force`), backpressure/EPIPE handling, and predictable exit codes (0/1/2/3/4/130).
- Local web UI via `phrasix serve` (loopback-only server, browser form, local `/api/compile`, separate diagnostics, input cap, security headers).
- Portable Agent Skill at `integrations/agent-skills/phrasix/SKILL.md`.
- OpenCode project integration via `opencode.json` (discovery, loading, and invocation verified with OpenCode v2.5.1).
- Optional project-local agent layer: shared `.phrasix/layer.json` config, `phrasix layer on|off|ask|level|enhance|team|status|install [--force]`, and `phrasix launch <agent> <request>`.
- OpenCode V2 plugin (`integrations/opencode/phrasix-layer.ts`) using the `prompt` session hook, verified with OpenCode v2.5.1 to persist the compiled prompt when on and pass through when off.
- Kilo Code plugin (`integrations/kilo/phrasix-layer.ts`) using the `chat.message` hook, verified with `kilo` 7.8.40 and `kilocode` 7.10.0 to persist the compiled prompt when on and pass through when off.
- Portable skill installation to `.agents/skills/phrasix/SKILL.md` for Freebuff/Kilo discovery; Freebuff has no verified prompt hook, so automatic interception is not claimed.
- Layer `off` / `ask` / `on` modes with `phrasix layer ask`, `phrasix layer enhance on|off`, legacy `{ enabled }` config compatibility, and `phrasix layer level simple|standard|advanced` (`simple` is an alias for `quick`) while preserving mode, domain, and enhancement settings.
- Explicit confirmation in `phrasix launch`: full prompt preview with enhanced / deterministic / original / cancel choices, `--enhance` for planner use, and `--yes` for non-interactive scripts.
- Optional prompt-architect enhancement stage (`src/layer/enhance.ts`): runs the configured OpenCode or Kilo CLI in plan mode with JSON-lines output parsing, bounded output, timeout, enhanced marker, recursion guard, and deterministic fallback; `ask` in-session hooks pass through unchanged.
- Optional team plan addon (`--team`, `phrasix layer team on|off`, `<!-- phrasix:team -->` skip marker): deterministic orchestrator + subagent role prompts, dependency task graph, per-task `owns`/`readOnly`/`forbidden` ownership, shared-file integration ownership, handoff contract, engineering specification, definition of done, level-based role budgets, configurable `team.maxAgents`/`maxRounds`/`maxChars`, and deterministic validation for write overlap, forbidden paths, cycles, role budget, and output length.
- `phrasix device [--format markdown|json] [--report <file>]`: safe allowlisted local device baseline with `schemaVersion`, source, and confidence; strict AI-report validation, redaction/rejection of personal/environment/credential data, local-facts-first merge, and conservative no-profile fallback.
- Team integration across `compile --team`, `launch --team`, `--device`, `.phrasix/layer.json` team config, `.phrasix/device.json` automatic loading, status output, and safe sequential/manual host fallback instructions.
- Golden fixtures covering all 12 domains (13 fixtures) plus domain registry invariant tests and unit/CLI tests for the layer, team plans, device profiles, and local web server.
- Linux CI tarball smoke test: pack, install into a temporary project, run CLI team/device/layer commands, and import library exports.
- Product identity invariant tests keeping `src/identity.ts` version/CLI name in sync with `package.json`, a release-workflow tag/version guard, release notes extraction, GitHub release creation, and npm OIDC trusted publishing support.
- `.gitattributes` enforcing LF line endings across platforms and the Apache-2.0 license.

### Fixed

- Video domain classification now recognizes `camera` as a video keyword, so requests like "30 second video … with slow camera panning" are classified as `video` instead of `3d`.
- Team plan file ownership for the `software` domain no longer overlaps generated domain paths.

### Documentation

- Added `docs/LAYER.md` covering the automatic layer workflow, skip rules, verification status, scope, future uses, scaling limits, side-by-side agent workflow, team plan addon, device profile safety/merge rules, and host execution fallback.
- Updated `docs/AGENT_INTEGRATION.md`, `docs/CLI.md`, `docs/USAGE.md`, `docs/PROMPT_ENGINE.md`, `README.md`, and `ROADMAP.md` for the layer commands, plugins, launch workflow, team plan addon, device profiles, and host fallback behavior.
- Added `docs/RELEASE.md` with release verification, npm trusted publishing bootstrap, tagging, and rollback steps.
- Finalized the product, npm package, CLI, and skill identity as `Phrasix` / `phrasix` on 2026-12-28.
- Recorded the user-confirmed visual check of the local web UI in the Android browser on their physical Termux device.
- Recorded a Linux headless Chromium 159 browser interaction pass for the local web UI: form compile in Markdown and JSON, diagnostics, domain override, Copy button, no console errors, and loopback-only requests.
- Recorded CachyOS Linux verification (159 tests across 9 files, CLI domain/level/format and team matrices, packed tarball, device privacy/merge, layer/launch flows, loopback web HTTP, and isolated OpenCode/Kilo plugin hooks) and extended the Linux CI tarball smoke test to cover team plans, device profiles, and the `layer team` toggle.
- Recorded physical Android 16 Termux validation (arm64-v8a, `nodejs-lts` 24.24.0-1, npm 12.2.3, git 2.98.0): CLI, `npm run check` (79 tests at validation time), local web server HTTP checks, and OpenCode v2.6.7 skill loading pass. Documented that the repo must live under Termux `$HOME` because Android shared storage does not support the symlinks `npm install` needs.

### Notes

- Linux and Windows CI verified, including Windows PowerShell stdin piping, `npm link`, and Kilo Code skill loading.
- Kilo Code skill discovery verified with `kilo 7.8.40` and `kilocode 7.10.0`; Freebuff 0.2.39 import/scan discovery verified.
- Termux rootfs built-CLI validation completed; physical Android validation covers the CLI, web server, and skill loading.
- Packed tarball install and CLI smoke test verified locally and in Linux CI.
- Published `phrasix@0.1.0` to npm on 2026-12-29 via GitHub Actions OIDC trusted publishing with SLSA provenance: https://www.npmjs.com/package/phrasix (attestation: https://registry.npmjs.org/-/npm/v1/attestations/phrasix@0.1.0). Clean registry installs verified with `phrasix --version` (`0.1.0`), `phrasix doctor`, and JSON compile. GitHub release: https://github.com/Tauseef666-ctrl/Phrasix/releases/tag/v0.1.0.
- Planned for future releases: macOS installation validation, Freebuff logged-in end-to-end skill invocation, real-model OpenCode/Kilo layer plugin sessions and Kilo planner enhancement, real-model team-plan execution inside OpenCode/Kilo, and in-session per-prompt confirmation when a safe UI hook is available.
