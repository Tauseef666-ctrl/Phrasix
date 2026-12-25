# Android Termux

Status: **unverified** — instructions and design constraints are in place, but this repository has not yet been exercised on a real Termux installation. Do not treat Termux as supported until the checklist below passes.

## Design for Termux

- CLI and core runtime are pure TypeScript/JavaScript.
- Runtime dependencies are pure JS (`commander`, `zod`) with no mandatory native binaries.
- No Docker, database, GUI, browser, or network is needed for basic compilation.
- File handling uses Node `path` and UTF-8.

Note: development/test tooling includes Vitest/esbuild, which may require platform support. The built CLI itself does not need dev tooling to run.

## Planned setup

```sh
pkg update
pkg install nodejs-lts git
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd Phrasix
npm install
npm run build
node dist/cli/index.js doctor
node dist/cli/index.js compile "Build a portfolio website"
```

If `npm run test` hits a native-binary issue in dev tooling on Termux, use the built CLI smoke commands to validate the shipped runtime and record the failure openly.

## Validation checklist before marking supported

- [ ] `npm install` completes
- [ ] `npm run build` completes
- [ ] `phrasix --help`, `--version`, `domains`, `doctor` work
- [ ] `compile` works with inline text, stdin, `--input`, `--output`
- [ ] `npm test` passes or any tooling limitation is documented
- [ ] Config path resolves under Termux home directory
- [ ] OpenCode skill loading tested on Termux if OpenCode is available there
