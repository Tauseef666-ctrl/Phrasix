# Roadmap

Status legend: **Done** (implemented and verified), **Partial** (implemented, some validation pending), **Planned**.

| Stage                               | Status  | Notes                                                                                                                                                                                                                                                |
| ----------------------------------- | ------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Milestone 0 — Repository foundation | Done    | Apache-2.0 license, TypeScript/npm setup, tests, lint, formatting, CI config, community docs, GitHub description/topics                                                                                                                              |
| Milestone 1 — Deterministic core    | Done    | Types/Zod schema, pipeline, analyzer, enricher, compiler, validator, Markdown/JSON output, 13 golden fixtures across all 12 domains verified by exact-output tests                                                                                   |
| Milestone 2 — Domain enrichment     | Done    | 11 profiles + General fallback, 3 levels, assumptions/suggestions separation, clarification and contradiction detection                                                                                                                              |
| Milestone 3 — CLI MVP               | Partial | Streaming I/O, exit codes, all commands implemented; Linux/Windows CI and Windows PowerShell/`npm link` verified; Termux rootfs and physical Android arm64 validated (79 tests pass on device); packed tarball install verified; macOS pending       |
| Milestone 4 — Agent Skill           | Partial | Portable skill written; OpenCode v2.5.1 and Kilo Code verified; OpenCode v2.6.7 skill loading verified on physical Termux; Freebuff 0.2.39 discovery verified, in-session invocation blocked by login                                                |
| Milestone 4b — Agent layer          | Partial | Shared `.phrasix/layer.json` toggle, `phrasix layer on/off/status/install`, `phrasix launch`, OpenCode and Kilo plugins verified with persisted prompt on/off; Freebuff has no verified prompt hook (skill/manual only)                              |
| Milestone 5 — Public MVP release    | Partial | Docs, CI, release workflow, repo metadata, packed tarball, identity sync tests, tag/version guard, and release checklist verified; npm publish and GitHub release blocked on final brand confirmation, npm authentication, macOS/Freebuff validation |
| Later — Web interface               | Partial | Local-only `phrasix serve` UI reuses the core compiler; automated tests, Linux smoke, and headless Chromium interaction pass; page and `/api/compile` verified on physical Termux; Android browser UI confirmed visually by the user on their device |

## Open items before public release

- [ ] Confirm permanent brand, npm package name, CLI name, and skill name. (`phrasix` was unclaimed on npm when checked, but the name remains provisional until confirmed.)
- [ ] Validate macOS installation.
- [x] Complete Android browser testing of the local web UI on physical Termux. (User confirmed the local web UI works visually in the Android browser on their physical device. Physical-device CLI, `npm run check` with 79 tests at validation time, and OpenCode skill loading are verified on Android 16 arm64; the Vitest/rolldown native-binding limitation remains only in the `android x64` rootfs.)
- [ ] Complete Freebuff end-to-end skill invocation once a logged-in account is available.
- [ ] Run the OpenCode and Kilo layer plugins with a real model provider. Hook execution and persisted compiled prompts were verified with an unavailable model; no model response was generated.
- [ ] Publish npm package and GitHub release notes with reproducible install instructions. Packed tarball install is verified locally and in Linux CI; release workflow needs `NPM_TOKEN` (or npm trusted publishing) and no `NPM_TOKEN` secret is currently configured.
- [x] Expand golden fixtures and domain coverage as additional real-world use cases emerge. (13 golden fixtures now cover quick/standard/advanced Markdown and JSON across all 12 domains, plus registry invariant tests and CI tarball smoke.)
