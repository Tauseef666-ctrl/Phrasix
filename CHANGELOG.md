# Changelog

All notable changes are documented here. The format follows Keep a Changelog and semantic versioning once public releases begin.

## [0.1.0] — 2026-12-25

### Added

- Deterministic prompt compiler core: analyzer, keyword classifier, compiler, validator.
- 11 domain profiles (`software`, `web`, `frontend`, `backend`, `application`, `design`, `animation`, `motion`, `3d`, `image`, `video`) plus `general` fallback.
- Quick, Standard, and Advanced output levels.
- Markdown and JSON serializers with schema validation.
- Contradiction detection and focused clarification rules.
- Local config (`phrasix config`, `config set <key> <value>`).
- CLI commands: `compile`, `domains`, `config`, `doctor`, `--help`, `--version`.
- Inline text, file input/output, stdin piping, interactive input, and overwrite protection (`--force`).
- Portable Agent Skill at `integrations/agent-skills/phrasix/SKILL.md`.
- OpenCode project integration via `opencode.json` (discovery, loading, and invocation verified with OpenCode v2.5.1).
- Vitest test suite (36 tests), ESLint, Prettier, strict TypeScript config, CI workflow, release workflow template.
- Apache-2.0 license and project documentation.

### Notes

- Package/CLI/brand names are provisional.
- Termux, Windows, macOS, Freebuff, and Kilo Code validation pending.
- Not yet published to npm.
