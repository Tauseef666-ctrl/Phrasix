# Roadmap

Status legend: **Done** (implemented and verified), **Partial** (implemented, some validation pending), **Planned**.

| Stage                               | Status  | Notes                                                                                                                                                                               |
| ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Milestone 0 — Repository foundation | Done    | Apache-2.0 license, TypeScript/npm setup, tests, lint, formatting, CI config, community docs                                                                                        |
| Milestone 1 — Deterministic core    | Done    | Types/Zod schema, pipeline, analyzer, enricher, compiler, validator, Markdown/JSON output, golden-style tests                                                                       |
| Milestone 2 — Domain enrichment     | Done    | 11 profiles + General fallback, 3 levels, assumptions/suggestions separation, clarification and contradiction detection                                                             |
| Milestone 3 — CLI MVP               | Partial | Streaming I/O, exit codes, all commands implemented; Linux/Windows CI and Windows PowerShell/`npm link` verified; Termux rootfs validated; macOS and physical Termux device pending |
| Milestone 4 — Agent Skill           | Partial | Portable skill written; OpenCode v2.5.1 and Kilo Code verified; Freebuff 0.2.39 discovery verified, in-session invocation blocked by login                                          |
| Milestone 5 — Public MVP release    | Planned | Cross-platform testing, final naming checks, npm publish, GitHub release                                                                                                            |
| Later — Web interface               | Planned | Must reuse the same core compiler; not part of MVP                                                                                                                                  |

## Open items before public release

- Finalize permanent brand, npm package name, CLI name, and skill name after availability checks.
- Validate macOS installation.
- Complete physical-device Termux validation, OpenCode-on-Termux if available, and resolve the Termux Vitest/rolldown native-binding dev-tooling limitation.
- Complete Freebuff end-to-end skill invocation once a logged-in account is available.
- Publish npm package and GitHub release notes with reproducible install instructions.
- Consider richer golden fixtures and any real-use domain additions.
