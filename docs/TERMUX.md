# Android Termux

Status: **validated on a physical Android Termux device for the CLI, dev tooling/tests, and local web server API; the user confirmed the local web UI works visually in the Android browser on their device.** Verified on Android 16 (`arm64-v8a`, kernel `6.6.118-android15`), Termux `nodejs-lts` 24.24.0-1 (Node.js `v24.24.0`), npm `12.2.3`, and git `2.98.0`.

## Important: clone into Termux home, not shared storage

Install the repository under the Termux home directory (`~/Phrasix`). On Android shared storage (`/storage/emulated/0/...`), `npm install` fails while creating `node_modules/.bin` symlinks:

```text
npm error code EACCES
npm error syscall symlink
npm error path ../acorn/bin/acorn
npm error dest /storage/emulated/0/.../node_modules/.bin/acorn
npm error errno -13
npm error Error: EACCES: permission denied, symlink ...
```

Android shared storage does not support symlinks. This is an environment/permission limit, not a repository bug; no repo change is needed. Clone or move the repo into `$HOME` and run install there. A checkout on shared storage can still be edited with git, and the built CLI in `$HOME` can be run with `node dist/cli/index.js`.

## Design for Termux

- CLI and core runtime are pure TypeScript/JavaScript.
- Runtime dependencies are pure JS (`commander`, `zod`) with no mandatory native binaries.
- No Docker, database, GUI, browser, or network is needed for basic compilation.
- File handling uses Node `path` and UTF-8.

Note: development/test tooling includes Vitest/esbuild, which need platform-specific native packages. The built CLI itself does not need dev tooling to run.

## Setup

```sh
pkg upgrade -y
pkg update
pkg install nodejs-lts git
cd ~
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd ~/Phrasix
npm install
npm run build
node dist/cli/index.js doctor
node dist/cli/index.js compile "Build a portfolio website"
```

On the physical device, `npm install` and `npm run build` worked directly with no `LD_PRELOAD` or `--ignore-scripts` workaround.

## Validation results (physical Android device)

Environment: Android 16, `arm64-v8a` / `aarch64`, Termux `nodejs-lts` 24.24.0-1, npm 12.2.3, git 2.98.0. Repo cloned to `~/Phrasix`.

- `npm install` from `~/Phrasix` added 135 packages with 0 vulnerabilities. npm blocked `esbuild@0.28.2`'s postinstall script under its install-scripts policy, but the `@esbuild/android-arm64` and `@rolldown/binding-android-arm64` native packages resolved from the lockfile and everything below still worked.
- `npm run build` succeeded without any workaround and produced `dist/cli/index.js`.
- CLI smoke checks passed: `--version` (`0.1.0`), `--help`, `domains` (12 domains), and `doctor` (`Platform: android arm64`, `Node: v24.24.0`, `Offline: yes`).
- `compile` worked with inline text (`--level quick`), JSON output (`--format json`), stdin piping, and `--input examples/idea.md --output ... --force`. Running again without `--force` refused to overwrite and exited with code 4.
- Config path resolved to `/data/data/com.termux/files/home/.config/phrasix/config.json`; `config set level advanced` persisted and was reset to `standard`.
- Local web UI: `node dist/cli/index.js serve --port 3210` started, printed `http://127.0.0.1:3210`, served `/` with status 200 and the expected security headers and title, and `POST /api/compile` returned valid Markdown and JSON. A wrong content type returned `415`. The server stopped cleanly when killed. Loopback binding is set in `src/web/server.ts` (`127.0.0.1`); `/proc/net/tcp` is not readable without root on Android 16, so socket inspection was not possible.
- Dev tooling: `npm run typecheck`, `npm run lint`, and `npm run format:check` all passed.
- `npm test` passed on the physical device: 5 test files, 79 tests (`vitest run`, v5.1.2; test count at validation time — the suite has since grown). `@rolldown/binding-android-arm64` resolved, unlike the `android x64` Termux rootfs below.
- OpenCode v2.6.7 on Termux loaded the project skill via `opencode.json` (`"skills": ["./integrations/agent-skills"]`). The `skill` tool with ID `phrasix` returned the skill instructions from `integrations/agent-skills/phrasix/SKILL.md` without executing the described task.
- User-confirmed: the local web UI opens and works visually in the Android browser on the physical device (visual check; not an automated interaction run).

## Validation results (Termux rootfs)

The built CLI was also exercised inside an extracted `termux/termux-docker` rootfs (`linux amd64`, Node.js v24.24.0, npm 12.2.3, git 2.98.0) under `bwrap`. This approximates Termux but is not a physical Android device or kernel.

- `pkg upgrade -y`, `pkg update`, and `pkg install nodejs-lts git` completed.
- `npm install` added 133 packages with 0 vulnerabilities.
- `npm run build` succeeded with `LD_PRELOAD=$PREFIX/lib/libtermux-exec.so`. The bootstrap skipped termux-exec setup because Android `getprop` was unavailable, so `npm run build` failed with `sh: 1: tsc: not found` until the Termux exec wrapper was preloaded:

  ```sh
  export LD_PRELOAD=$PREFIX/lib/libtermux-exec.so
  npm run build
  ```

- CLI smoke checks passed: `--version` (`0.1.0`), `--help`, `domains` (12 domains), and `doctor` (`Platform: android x64`, `Offline: yes`).
- `compile` worked with inline text, stdin, and `--input`/`--output`; the output file was valid UTF-8/ASCII.
- Config path resolved to `/data/data/com.termux/files/home/.config/phrasix/config.json` with host `XDG_CONFIG_HOME` unset; `config set` persisted.
- `npm run typecheck`, `npm run lint`, and `npm run format:check` passed.
- `npm test` failed before running tests because Vitest's rolldown dependency could not load a native binding for `android x64` (`Error: Cannot find native binding`, missing `@rolldown/binding-wasm32-wasi`). This affects dev/test tooling in the x64 rootfs only; the built CLI works and tests pass on physical `android arm64`.
- Local web UI: `node dist/cli/index.js serve --port 3212` started, served the page containing the compile form, and `POST /api/compile` returned valid Markdown (`# Compiled Prompt`). Verified with Node `fetch` inside the rootfs, not a real browser.

## Local web UI on Termux

The web UI uses Node's built-in `http` module, so it adds no native dependencies:

```sh
node dist/cli/index.js serve
```

Open `http://127.0.0.1:3210` in the Android browser. The page and `/api/compile` were verified with HTTP requests on the physical device, and the user confirmed the UI works visually in the Android browser on their device; see the checklist below.

## Validation checklist

- [x] `npm install` completes (in Termux home; shared storage fails with `EACCES` on symlinks)
- [x] `npm run build` completes (directly on physical Termux; with the termux-exec `LD_PRELOAD` workaround in the x64 rootfs)
- [x] `phrasix --help`, `--version`, `domains`, `doctor` work
- [x] `compile` works with inline text, stdin, `--input`, `--output`
- [x] `npm test` passes on physical Android arm64 (79 tests at validation time); still blocked in the `android x64` rootfs by the Vitest/rolldown native binding
- [x] Config path resolves under Termux home directory
- [x] Local web server serves the page and compiles via `/api/compile` on physical Termux (HTTP requests)
- [x] Local web UI opens and works visually in the Android browser on the physical device (user-confirmed visual check)
- [x] OpenCode skill loading tested on Termux (OpenCode v2.6.7, skill ID `phrasix`)
- [x] Physical Android device/kernel tested (Android 16, arm64-v8a)
