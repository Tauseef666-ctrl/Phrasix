# Phrasix

> **Say it simply. Build it clearly.**

Phrasix is a local-first prompt compiler. It turns ordinary human language into clear, complete, technically useful prompts for existing AI systems.

**Phrasix improves the instruction. The existing AI performs the task.**

## What it is

- A deterministic prompt compiler / transformation CLI.
- A reusable Agent Skill for supported coding agents.
- Markdown and JSON output with Quick, Standard, and Advanced levels.
- Offline by default: no paid API, account, telemetry, or network calls.

## What it is not

- Not a chatbot, autonomous coding agent, model host, or OpenCode replacement.
- Does not build websites, edit repositories, run shell commands, or execute the generated prompt.
- Does not require a database, Docker, cloud backend, or API key.

## Status

**MVP / 0.1.0 (provisional name).**

Implemented and verified in this repository:

- Deterministic TypeScript core: analyzer, classifier, compiler, validator.
- 11 domain profiles plus a General Purpose fallback.
- Quick, Standard, and Advanced output levels.
- Markdown and JSON output.
- CLI: `compile`, `domains`, `config`, `doctor`, `--help`, `--version`.
- File input/output, stdin piping, interactive input, safe overwrite protection.
- Portable Agent Skill at `integrations/agent-skills/phrasix/SKILL.md`.
- OpenCode skill discovery, loading, and invocation verified with OpenCode v2.5.1 via `opencode.json`.
- Automated tests, linting, formatting, and type checking.

Not yet verified:

- Freebuff and Kilo Code skill compatibility.
- Android Termux, Windows, and macOS runtime validation.
- npm publication and public GitHub release.
- Permanent brand, npm package, and CLI name.

`Phrasix` / `phrasix` is a **temporary name**; product identity is centralized so it can be renamed before publication.

## Requirements

- Node.js 22.13 or newer (tested locally with Node.js 26.15.0)
- npm

## Quick start from source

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
phrasix domains
phrasix config
phrasix doctor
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

## Clarification Needed

- Is there a preferred framework, hosting target, or existing codebase?
```

Generated examples are in [`examples/`](examples/).

## How it works

```text
Human idea → analyze intent → classify domain → extract explicit requirements
→ enrich with labeled suggestions → compile → validate → Markdown/JSON
```

The compiler never executes the task it describes. See [`docs/PROMPT_ENGINE.md`](docs/PROMPT_ENGINE.md).

## Documentation

- [`docs/INSTALLATION.md`](docs/INSTALLATION.md)
- [`docs/CLI.md`](docs/CLI.md)
- [`docs/USAGE.md`](docs/USAGE.md)
- [`docs/PROMPT_ENGINE.md`](docs/PROMPT_ENGINE.md)
- [`docs/DOMAINS.md`](docs/DOMAINS.md)
- [`docs/AGENT_INTEGRATION.md`](docs/AGENT_INTEGRATION.md)
- [`docs/LINUX.md`](docs/LINUX.md) · [`docs/TERMUX.md`](docs/TERMUX.md) · [`docs/WINDOWS.md`](docs/WINDOWS.md)
- [`CONTRIBUTING.md`](CONTRIBUTING.md) · [`SECURITY.md`](SECURITY.md) · [`ROADMAP.md`](ROADMAP.md) · [`CHANGELOG.md`](CHANGELOG.md)

## License

Apache-2.0. See [`LICENSE`](LICENSE).
