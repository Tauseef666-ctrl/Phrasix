# Windows

Status: **partially validated** — CI runs `npm ci`, `npm run build`, and `npm run check` (67 tests) on `windows-latest` with Node.js 22 and 24. Manual PowerShell terminal checks, `npm link`, and OpenCode skill loading on Windows remain unverified.

## Design for Windows

- No shell-specific commands in runtime code; CLI is a Node executable.
- Path handling uses `node:path`.
- Config location uses `%APPDATA%\phrasix\config.json`.
- No Unix-only assumptions in compilation or file I/O.

## Planned setup (PowerShell)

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

## Validation checklist before marking supported

- [x] `npm ci` and `npm run build` succeed (GitHub Actions `windows-latest`, Node 22/24)
- [x] `npm run check` passes (GitHub Actions `windows-latest`, Node 22/24)
- [x] Automated CLI tests cover inline text, `--input`, `--output`, `--force`, and piped stdin
- [x] `--help`, `--version`, `domains`, `config`, `doctor` work in automated CLI tests
- [x] Output files are UTF-8 and paths with spaces work in automated tests
- [ ] PowerShell-native stdin piping (`Get-Content ... | phrasix compile`) manually verified
- [ ] `npm link` exposes `phrasix` command
- [ ] OpenCode skill loading tested on Windows if applicable
