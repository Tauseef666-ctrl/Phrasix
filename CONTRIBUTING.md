# Contributing

Thanks for helping improve Phrasix. The product scope is intentionally narrow: compile/improve prompts only; never become a chatbot, autonomous agent, or model host.

## Setup

```sh
npm install
npm run check
```

Useful scripts:

| Script                         | Purpose                                 |
| ------------------------------ | --------------------------------------- |
| `npm run build`                | Compile TypeScript to `dist/`           |
| `npm run dev -- compile "..."` | Run CLI from source                     |
| `npm test`                     | Run Vitest suite                        |
| `npm run typecheck`            | TypeScript strict check                 |
| `npm run lint`                 | ESLint                                  |
| `npm run format`               | Prettier write                          |
| `npm run check`                | Typecheck + lint + format check + tests |

## Guidelines

- Keep core compilation deterministic, offline, and independently testable.
- Keep user-stated facts separate from inferred suggestions and assumptions.
- Do not present invented requirements as user instructions.
- Never execute generated instructions, code, or shell commands.
- Add or change tests for meaningful behavior, especially intent preservation and error paths.
- Preserve existing working functionality and avoid unnecessary dependencies.
- Update docs when CLI behavior, domains, or schemas change.
- Do not claim platform or agent compatibility without real test evidence.

## Adding a domain

See [`docs/DOMAINS.md`](docs/DOMAINS.md). Add a profile module, register it, and add tests for classification and compilation.

## Commits and pull requests

- Use Conventional Commits when practical (for example `feat: add domain`, `fix: preserve goal wording`).
- Describe what changed, how it was tested, and any unverified platforms/tools.
- Keep pull requests focused. Do not include secrets or private prompt content.

By contributing, you agree your contributions are licensed under Apache-2.0.
