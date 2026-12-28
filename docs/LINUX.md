# Linux

Status: **basic Linux validation completed** in this repository's development environment, including CachyOS Linux (kernel `7.3.9-1-cachyos`, Node.js 26.15.0, npm 12.2.3).

## Tested in this workspace

- Node.js 26.15.0, npm 12.2.3
- `npm install`
- `npm run build`
- `npm run typecheck`
- `npm run lint`
- `npm run check` — 159 tests passed across 9 files
- CLI smoke tests: `--help`, `--version`, `compile`, `domains`, `config`, `doctor`, `device`, `layer`, `launch`, team-plan compilation across all 12 domains and 3 levels, file input/output, stdin piping, overwrite protection, and exit-code/error paths
- Local web UI smoke test: `phrasix serve --port 3211` served the page and compiled a prompt through `POST /api/compile`; current loopback HTTP checks also passed
- Local web UI browser interaction check: headless Chromium 159 compiled Markdown + diagnostics and JSON + domain override, copied output, produced no console errors, and made only loopback requests to `GET /` and `POST /api/compile`
- Automated CI runs on `ubuntu-latest` with Node.js 22 and 24
- `npm pack` and installation of the tarball into a clean temporary project; installed `phrasix` binary, team plans, device profile merge/redaction, layer commands, and library exports executed successfully (also checked in Linux CI)
- OpenCode v2.5.1 skill discovery, loading, and actual invocation via `opencode.json`
- OpenCode v2.5.1, Kilo 7.8.40, and Kilo 7.10.0 real plugins in isolated projects persisted compiled prompts (including team prompts) when on and passed through when off; no model response was generated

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
