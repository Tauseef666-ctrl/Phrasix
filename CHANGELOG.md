# Changelog

All notable changes are documented here. The format follows Keep a Changelog and semantic versioning once public releases begin.

## [Unreleased]

### Added

- Golden fixtures for the remaining 8 domains (software, frontend, application, design, motion, 3d, video, general), bringing coverage to all 12 domains.
- Domain registry invariant tests for profile completeness, clarification/assumption rules, and explicit domain overrides.
- Linux CI tarball smoke test: pack, install into a temporary project, run the CLI, and import library exports.
- Product identity invariant tests keeping `src/identity.ts` version/CLI name in sync with `package.json`.
- Release workflow guard verifying the pushed tag matches `package.json` version, and a release checklist in `docs/RELEASE.md`.

### Fixed

- Video domain classification now recognizes `camera` as a video keyword, so requests like "30 second video … with slow camera panning" are classified as `video` instead of `3d`.

### Documentation

- Recorded a Linux headless Chromium 159 browser interaction pass for the local web UI: form compile in Markdown and JSON, diagnostics, domain override, Copy button, no console errors, and loopback-only requests; physical Android browser interaction remains pending.
- Recorded physical Android 16 Termux validation (arm64-v8a, `nodejs-lts` 24.24.0-1, npm 12.2.3, git 2.98.0): CLI, `npm run check` (79 tests at validation time), local web server HTTP checks, and OpenCode v2.6.7 skill loading pass. Documented that the repo must live under Termux `$HOME` because Android shared storage does not support the symlinks `npm install` needs; Android browser interaction remains pending.

## [0.1.0] — 2026-12-25

### Added

- Deterministic prompt compiler core: pipeline, analyzer, keyword classifier, enricher, compiler, validator.
- 11 domain profiles (`software`, `web`, `frontend`, `backend`, `application`, `design`, `animation`, `motion`, `3d`, `image`, `video`) plus `general` fallback.
- Quick, Standard, and Advanced output levels.
- Markdown and JSON serializers with schema validation.
- Contradiction detection and focused clarification rules; warnings and clarifications are emitted as stderr diagnostics.
- Local config (`phrasix config`, `config set <key> <value>`).
- CLI commands: `compile`, `domains`, `config`, `doctor`, `serve`, `--help`, `--version`.
- Local web UI via `phrasix serve` (loopback-only HTTP server, browser form, local `/api/compile`, separate diagnostics, input cap, security headers).
- Inline text, file input/output, bounded UTF-8 stdin streaming (1 MiB default cap, `--max-bytes`), interactive input, overwrite protection (`--force`), backpressure/EPIPE handling, and predictable exit codes (0/1/2/3/4/130).
- Portable Agent Skill at `integrations/agent-skills/phrasix/SKILL.md`.
- OpenCode project integration via `opencode.json` (discovery, loading, and invocation verified with OpenCode v2.5.1).
- Vitest test suite (79 tests) including golden fixture and local web server coverage, ESLint, Prettier, strict TypeScript config, CI on Linux and Windows (Node 22/24), release workflow template.
- `.gitattributes` enforcing LF line endings across platforms.
- Apache-2.0 license and project documentation.

### Notes

- Package/CLI/brand names are provisional.
- Linux and Windows CI verified, including Windows PowerShell stdin piping, `npm link`, and Kilo Code skill loading.
- Kilo Code skill discovery verified with `kilo 7.8.40` and `kilocode 7.10.0`; Freebuff 0.2.39 import/scan discovered the skill, but in-session invocation requires login and was not tested.
- Termux rootfs built-CLI validation completed; `npm test` is blocked by a Vitest/rolldown native-binding issue, and physical Android devices (including web UI browser testing) are pending.
- macOS validation pending.
- Packed tarball install and CLI smoke test verified locally; not yet published to npm.
