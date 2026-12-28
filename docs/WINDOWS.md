# Windows

Status: **validated in GitHub Actions** — CI runs `npm ci`, `npm run build`, `npm run check` (159 tests), PowerShell stdin piping, `npm link`, and Kilo Code skill loading on `windows-latest` with Node.js 22 and 24. Not manually run on a local Windows desktop, and OpenCode skill loading was not directly tested on Windows.

## Design for Windows

- No shell-specific commands in runtime code; CLI is a Node executable.
- Path handling uses `node:path`.
- Config location uses `%APPDATA%\phrasix\config.json`.
- No Unix-only assumptions in compilation or file I/O.

## Setup (PowerShell)

```powershell
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd Phrasix
npm install
npm run build
npm run check
node dist/cli/index.js doctor
node dist/cli/index.js compile "Build a portfolio website"
```

Optional local command link:

```powershell
npm link
phrasix compile "Build a portfolio website"
```

## CI validation (`windows-latest`, Node 22/24)

- `Get-Content examples/idea.md -Raw | node dist/cli/index.js compile` produced a compiled prompt in PowerShell.
- `npm link` exposed `phrasix`: `--version` returned `0.1.0`, `doctor` reported `Platform: win32`, and `compile` returned a compiled prompt.
- Kilo Code `@kilocode/cli@7.10.0` (`kilo debug skill`) loaded `phrasix` from `integrations\agent-skills\phrasix\SKILL.md`.

## Validation checklist

- [x] `npm ci` and `npm run build` succeed (GitHub Actions `windows-latest`, Node 22/24)
- [x] `npm run check` passes (GitHub Actions `windows-latest`, Node 22/24)
- [x] Automated CLI tests cover inline text, `--input`, `--output`, `--force`, and piped stdin
- [x] `--help`, `--version`, `domains`, `config`, `doctor` work in automated CLI tests
- [x] Output files are UTF-8 and paths with spaces work in automated tests
- [x] PowerShell-native stdin piping (`Get-Content ... | node dist/cli/index.js compile`) verified in CI
- [x] `npm link` exposes `phrasix` command verified in CI
- [x] Kilo Code skill loading verified in Windows CI (`@kilocode/cli@7.10.0`)
- [ ] OpenCode skill loading on Windows directly tested
