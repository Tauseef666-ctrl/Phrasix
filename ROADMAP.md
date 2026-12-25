# Roadmap

Status legend: **Done** (implemented and verified), **Partial** (implemented, some validation pending), **Planned**.

| Stage                               | Status  | Notes                                                                                                                   |
| ----------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------------- |
| Milestone 0 — Repository foundation | Done    | Apache-2.0 license, TypeScript/npm setup, tests, lint, formatting, CI config, community docs                            |
| Milestone 1 — Deterministic core    | Done    | Types/Zod schema, pipeline, analyzer, enricher, compiler, validator, Markdown/JSON output, golden-style tests           |
| Milestone 2 — Domain enrichment     | Done    | 11 profiles + General fallback, 3 levels, assumptions/suggestions separation, clarification and contradiction detection |
| Milestone 3 — CLI MVP               | Partial | Streaming I/O, exit codes, all commands implemented; Linux/Windows CI verified; Termux/macOS validation pending         |
| Milestone 4 — Agent Skill           | Partial | Portable skill written; OpenCode v2.5.1 discovery, loading, and invocation verified; Freebuff and Kilo Code unverified  |
| Milestone 5 — Public MVP release    | Planned | Cross-platform testing, final naming checks, npm publish, GitHub release                                                |
| Later — Web interface               | Planned | Must reuse the same core compiler; not part of MVP                                                                      |

## Open items before public release

- Finalize permanent brand, npm package name, CLI name, and skill name after availability checks.
- Validate Termux and macOS installations; Windows manual PowerShell checks and skill loading.
- Validate Freebuff and Kilo Code skill loading against real versions.
- Publish npm package and GitHub release notes with reproducible install instructions.
- Consider richer golden fixtures and any real-use domain additions.
