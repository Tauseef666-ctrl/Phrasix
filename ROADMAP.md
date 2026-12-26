# Roadmap

Status legend: **Done** (implemented and verified), **Partial** (implemented, some validation pending), **Planned**.

| Stage                               | Status  | Notes                                                                                                                                                                                                                |
| ----------------------------------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Milestone 0 — Repository foundation | Done    | Apache-2.0 license, TypeScript/npm setup, tests, lint, formatting, CI config, community docs, GitHub description/topics                                                                                              |
| Milestone 1 — Deterministic core    | Done    | Types/Zod schema, pipeline, analyzer, enricher, compiler, validator, Markdown/JSON output, 5 golden fixtures verified by exact-output tests                                                                          |
| Milestone 2 — Domain enrichment     | Done    | 11 profiles + General fallback, 3 levels, assumptions/suggestions separation, clarification and contradiction detection                                                                                              |
| Milestone 3 — CLI MVP               | Partial | Streaming I/O, exit codes, all commands implemented; Linux/Windows CI and Windows PowerShell/`npm link` verified; Termux rootfs validated; packed tarball install verified; macOS and physical Termux device pending |
| Milestone 4 — Agent Skill           | Partial | Portable skill written; OpenCode v2.5.1 and Kilo Code verified; Freebuff 0.2.39 discovery verified, in-session invocation blocked by login                                                                           |
| Milestone 5 — Public MVP release    | Partial | Docs, CI, release workflow, repo metadata, and packed tarball verified; npm publish and GitHub release blocked on final brand confirmation, npm authentication, and macOS/physical Termux/Freebuff validation        |
| Later — Web interface               | Partial | Local-only `phrasix serve` UI reuses the core compiler; automated tests and Linux smoke pass; physical Termux browser validation pending                                                                             |

## Open items before public release

- [ ] Confirm permanent brand, npm package name, CLI name, and skill name. (`phrasix` was unclaimed on npm when checked, but the name remains provisional until confirmed.)
- [ ] Validate macOS installation.
- [ ] Complete physical-device Termux validation (CLI and local web UI browser), OpenCode-on-Termux if available, and resolve the Termux Vitest/rolldown native-binding dev-tooling limitation.
- [ ] Complete Freebuff end-to-end skill invocation once a logged-in account is available.
- [ ] Publish npm package and GitHub release notes with reproducible install instructions. Packed tarball install is verified locally; release workflow needs `NPM_TOKEN` (or npm trusted publishing) and no `NPM_TOKEN` secret is currently configured.
- [ ] Expand golden fixtures and domain coverage as additional real-world use cases emerge. (Five golden fixtures now cover quick/standard/advanced Markdown and JSON across animation, web, image, and backend.)
