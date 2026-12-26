# Linux

Status: **basic Linux validation completed** in this repository's development environment; CachyOS-specific testing not yet recorded.

## Tested in this workspace

- Node.js 26.15.0, npm 12.2.3
- `npm install`
- `npm run build`
- `npm run typecheck`
- `npm run lint`
- `npm test` — 93 tests passed
- CLI smoke tests: `--help`, `--version`, `compile`, `domains`, `config`, `doctor`, file input/output, stdin piping, overwrite protection
- Local web UI smoke test: `phrasix serve --port 3211` served the page and compiled a prompt through `POST /api/compile`
- Local web UI browser interaction check: headless Chromium 159 compiled Markdown + diagnostics and JSON + domain override, copied output, produced no console errors, and made only loopback requests to `GET /` and `POST /api/compile`
- Automated CI runs on `ubuntu-latest` with Node.js 22 and 24
- `npm pack` and installation of the tarball into a clean temporary project; installed `phrasix` binary and library exports executed successfully (also checked in Linux CI)
- OpenCode v2.5.1 skill discovery, loading, and actual invocation via `opencode.json`

## Setup

```sh
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd Phrasix
npm install
npm run build
npm link
phrasix doctor
```

Works with Bash and Zsh. Runtime dependencies (`commander`, `zod`) are pure JavaScript; no native binaries or Docker are required.

## Config location

`$XDG_CONFIG_HOME/phrasix/config.json`, or `~/.config/phrasix/config.json` by default. Override with `PHRASIX_CONFIG_DIR`.
