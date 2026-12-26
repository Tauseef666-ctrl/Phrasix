# Android Termux

Status: **partially validated (Termux rootfs)** — the built CLI was exercised inside an extracted `termux/termux-docker` rootfs (`linux amd64`, Node.js v24.24.0, npm 12.2.3, git 2.98.0) under `bwrap`. This approximates Termux but is not a physical Android device or kernel. Do not treat physical-device Termux as fully supported until the remaining checklist items pass.

## Design for Termux

- CLI and core runtime are pure TypeScript/JavaScript.
- Runtime dependencies are pure JS (`commander`, `zod`) with no mandatory native binaries.
- No Docker, database, GUI, browser, or network is needed for basic compilation.
- File handling uses Node `path` and UTF-8.

Note: development/test tooling includes Vitest/esbuild, which may require platform support. The built CLI itself does not need dev tooling to run.

## Setup

```sh
pkg upgrade -y
pkg update
pkg install nodejs-lts git
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd Phrasix
npm install
npm run build
node dist/cli/index.js doctor
node dist/cli/index.js compile "Build a portfolio website"
```

In the rootfs container, `pkg upgrade -y` was needed before `pkg install nodejs-lts git`. The bootstrap skipped termux-exec setup because Android `getprop` was unavailable, so `npm run build` failed with `sh: 1: tsc: not found` until the Termux exec wrapper was preloaded:

```sh
export LD_PRELOAD=$PREFIX/lib/libtermux-exec.so
npm run build
```

## Validation results (Termux rootfs)

- `pkg upgrade -y`, `pkg update`, and `pkg install nodejs-lts git` completed.
- `npm install` added 133 packages with 0 vulnerabilities.
- `npm run build` succeeded with `LD_PRELOAD=$PREFIX/lib/libtermux-exec.so`.
- CLI smoke checks passed: `--version` (`0.1.0`), `--help`, `domains` (12 domains), and `doctor` (`Platform: android x64`, `Offline: yes`).
- `compile` worked with inline text, stdin, and `--input`/`--output`; the output file was valid UTF-8/ASCII.
- Config path resolved to `/data/data/com.termux/files/home/.config/phrasix/config.json` with host `XDG_CONFIG_HOME` unset; `config set` persisted.
- `npm run typecheck`, `npm run lint`, and `npm run format:check` passed.
- `npm test` failed before running tests because Vitest's rolldown dependency could not load a native binding on Termux (`Error: Cannot find native binding`, missing `@rolldown/binding-wasm32-wasi`). This affects dev/test tooling only; the built CLI works.
- Local web UI: `node dist/cli/index.js serve --port 3212` started, served the page containing the compile form, and `POST /api/compile` returned valid Markdown (`# Compiled Prompt`). Verified with Node `fetch` inside the rootfs, not a real browser.
- Not tested: physical Android device/kernel, local web UI in an Android browser, OpenCode skill loading on Termux.

## Local web UI on Termux

The web UI uses Node's built-in `http` module, so it adds no native dependencies:

```sh
node dist/cli/index.js serve
```

Open `http://127.0.0.1:3210` in the Android browser. Browser validation on a physical Android device is still pending; this is part of the checklist below.

## Validation checklist

- [x] `npm install` completes
- [x] `npm run build` completes (with the termux-exec `LD_PRELOAD` workaround above in rootfs)
- [x] `phrasix --help`, `--version`, `domains`, `doctor` work
- [x] `compile` works with inline text, stdin, `--input`, `--output`
- [ ] `npm test` passes — blocked in rootfs by Vitest/rolldown native binding; built CLI verified instead
- [x] Config path resolves under Termux home directory
- [x] Local web server serves the page and compiles via `/api/compile` in the rootfs
- [ ] Local web UI opens and compiles in a physical Termux browser
- [ ] OpenCode skill loading tested on Termux if OpenCode is available there
- [ ] Physical Android device/kernel tested
