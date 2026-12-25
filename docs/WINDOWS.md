# Windows

Status: **unverified** — expected to work with native Node.js and PowerShell, but not yet tested on a Windows machine.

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

- [ ] `npm install` and `npm run build` succeed
- [ ] `npm run check` passes
- [ ] Inline text, `--input`, `--output`, `--force`, and stdin piping work in PowerShell
- [ ] `--help`, `--version`, `domains`, `config`, `doctor` work
- [ ] Output files are UTF-8 and paths with spaces work
- [ ] `npm link` exposes `phrasix` command
- [ ] OpenCode skill loading tested on Windows if applicable
