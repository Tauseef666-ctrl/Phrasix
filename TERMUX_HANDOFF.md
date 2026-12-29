# Termux Handoff — Phrasix

Audience: the OpenCode agent running on the physical Android Termux device.

Repo: <https://github.com/Tauseef666-ctrl/Phrasix> · branch: `main`
Baseline verified on Linux before handoff: commit `e79e8cd` (plus this handoff file).
Read this file first, then `README.md`, `docs/TERMUX.md`, `docs/INSTALLATION.md`, `docs/WEB.md`, `ROADMAP.md`, `CHANGELOG.md`, `SECURITY.md`, and `package.json`.

## Project in one paragraph

Phrasix is a local-first, offline, deterministic prompt compiler. It turns a plain-language request into a structured Markdown or JSON prompt for an existing AI. It is **not** an agent, chatbot, executor, or model host. It never executes the generated prompt and makes no network calls at runtime. Runtime dependencies: `commander`, `zod`. Node.js requirement: `>=22.13.0`. License: Apache-2.0. Product/package/CLI/skill name is `Phrasix` / `phrasix`.

## Current state (verified on Linux and CI)

- Latest code feature commit before handoff: `76e9088 feat: add local-only web UI`.
- Latest docs commit before handoff: `e79e8cd docs: record Termux rootfs web UI validation`.
- Local Linux verification: `npm run check` passed — 79 tests across 5 files (`tests/web.test.ts` included); `npm run build` passed; `phrasix serve` manual Linux smoke test passed.
- GitHub Actions CI passed on Ubuntu and Windows (Node 22/24), including PowerShell stdin piping, `npm link`, and Kilo Code skill loading. Latest runs before handoff: `51914335399` (web UI commit), `51915312234` (docs commit).
- Termux **rootfs** validation (not physical Android): extracted `termux/termux-docker` `linux amd64` rootfs under `bwrap`, Node `v24.24.0`, npm `12.2.3`, git `2.98.0`. Built CLI and local web server (`/` page + `POST /api/compile`) worked. `npm test` failed there on the Vitest/rolldown native binding for `android x64`. Details in `docs/TERMUX.md`.
- Agent Skill: `integrations/agent-skills/phrasix/SKILL.md`, discovered by OpenCode via `opencode.json` (`"skills": ["./integrations/agent-skills"]`), Kilo Code, and Freebuff `/import` scanner. OpenCode v2.6.7 skill loading verified on physical Termux.
- Public release: `phrasix@0.1.0` published to npm on 2026-12-29 via GitHub Actions OIDC trusted publishing with SLSA provenance (https://www.npmjs.com/package/phrasix), and GitHub release `v0.1.0` published (https://github.com/Tauseef666-ctrl/Phrasix/releases/tag/v0.1.0).
- Planned for future validation: macOS installation, Freebuff logged-in end-to-end invocation, real-model OpenCode/Kilo layer plugin sessions and Kilo planner enhancement, and real-model team-plan execution inside host tools.

## Immediate blocker reported by the user on physical Termux

1. Running `node dist/cli/index.js doctor` failed with "no such file" for `dist/cli/index.js` — `dist/` is gitignored and must be built with `npm install && npm run build`.
2. The user then reported `npm install` is "giving error", but the **exact error output has not been captured yet**.
   Do not guess or claim a fix without seeing the real output. Run the diagnostic block below, capture the full error, fix the cause, and document the exact result.
3. It is unclear whether the user's `node`, `npm`, or `pkg` setup is healthy, whether they are inside `~/Phrasix`, or whether the error is network/DNS/platform related. Check first.

Diagnostic block to run in Termux:

```sh
cd ~/Phrasix
pwd
ls -l package.json
uname -a
node --version
which node
npm --version
which npm
npm config get registry
df -h "$HOME" "$PREFIX"
npm install --ignore-scripts 2>&1 | tee /tmp/phrasix-npm-install.log | tail -40
```

If `npm install --ignore-scripts` succeeds:

```sh
npm run build
ls -l dist/cli/index.js
node dist/cli/index.js doctor
```

Known workarounds already observed in the rootfs (use only if the actual failure matches):

- `npm run build` fails with `tsc: not found` / `npm error code 127` on Termux bootstrap without termux-exec setup:
  `export LD_PRELOAD=$PREFIX/lib/libtermux-exec.so && npm run build`.
- Bypass shell shebang wrapper:
  `node node_modules/typescript/bin/tsc -p tsconfig.build.json`.
- Pure-JS runtime deps mean `npm install --ignore-scripts` is safe for building the CLI; dev tooling (`esbuild`, `rolldown`, Vitest) may still have platform issues on Android/Termux.

## Your job on Termux

Work in the repo, keep changes minimal and evidence-based, and update documentation in the same commits as changes.

1. **Diagnose and fix the physical-Termux install/build.**
   - Capture exact `node --version`, `npm --version`, `uname -m`, Android/Termux package versions, and the full `npm install` error.
   - Check network/DNS if it is a registry failure; check folder, permissions, disk space, and Node/npm install if not.
   - Try `npm install --ignore-scripts`, then `npm run build`. Try the `LD_PRELOAD` and direct `tsc` workarounds above if relevant.
   - If a repo/config fix is genuinely needed, make the smallest change that works and add a test only if the change is non-trivial logic.
   - Document the root cause and working steps in `docs/TERMUX.md` (and `docs/INSTALLATION.md` if relevant).

2. **Validate the built CLI on the physical device.**
   - `node dist/cli/index.js --version` (expect `0.1.0`), `--help`, `domains` (12 domains).
   - `node dist/cli/index.js doctor` — check platform, config path, offline status.
   - `node dist/cli/index.js compile "Build a portfolio website" --level quick`.
   - `node dist/cli/index.js compile "Create a cinematic animation" --level quick --format json`.
   - Stdin piping: `printf 'Build a dashboard\n' | node dist/cli/index.js compile`.
   - File I/O with `--input examples/idea.md --output /tmp/phrasix-prompt.md --force`, plus overwrite protection (run again without `--force` should fail).
   - `config set` / `config` and confirm config is under Termux home (`$HOME/.config/phrasix/config.json` unless `XDG_CONFIG_HOME` is set).

3. **Validate the local web UI on the physical device.**
   - `node dist/cli/index.js serve --port 3210` (or another free port), open `http://127.0.0.1:3210` in the Android browser.
   - Compile a prompt, test level/domain/format selectors, Copy button, diagnostics display, and JSON output.
   - Also verify via `curl`/Node `fetch` from Termux if browser testing is limited.
   - Confirm it binds only to `127.0.0.1` and stop it cleanly with Ctrl+C.

4. **Check dev tooling and OpenCode integration.**
   - Try `npm run typecheck`, `npm run lint`, `npm run format:check`.
   - Try `npm test`; if it fails on a native binding, capture the exact package/binding name and whether `@rolldown/binding-android-arm64` (present in `package-lock.json`) resolves on the real device. Do not delete tests or weaken the suite to make it pass.
   - Verify OpenCode on Termux discovers the repo skill: `opencode.json` points to `./integrations/agent-skills`, skill ID should be `phrasix`. Use the `skill` tool with ID `phrasix` and confirm it returns the compiled prompt without executing the described task. Record what actually passed; if not available/testable, say so.

5. **Update docs and commit/push.**
   - Update `docs/TERMUX.md` status, validation results, checklist, and exact versions/steps. Update `README.md` / `ROADMAP.md` / `CHANGELOG.md` only with verified facts. Keep test counts accurate if tests change.
   - Run `npm run format` (or `npx prettier --write` on touched files), then `npm run check` and `npm run build` if available.
   - Commit with a clear message and push to `main` if git credentials are configured. If push fails, keep the commit local and tell the user the exact commit hash and changed files so it can be pushed from the Linux environment.
   - Never commit secrets/tokens, `node_modules/`, `dist/`, `.local/`, or temp logs.

## Rules and constraints

- Never invent metrics, numbers, users, validation results, or compatibility claims. Only write what was actually observed on the device.
- Do not claim physical Termux is fully supported until the checklist items actually pass; keep unchecked items honest.
- Keep the tool local/offline and deterministic; never execute generated instructions.
- Do not publish to npm, rename the product/package/CLI/skill, create a GitHub release, or make destructive changes to the user's global tools/config without explicit user approval.
- Keep `PLAN.md` / `prompt.md` local only under ignored `.local/`; they are not part of the repo.
- Do not remove existing user tools/configs (`~/.config/opencode`, OpenCode data, etc.) or install-script caches. Clean up only temporary validation files you create.
- If something is blocked (login, missing credential, network), record the blocker and exact error instead of working around it silently.
- Minimal changes: prefer the smallest complete diff and reuse existing helpers/patterns.

## Useful commands

```sh
npm install
npm run build
npm run check          # typecheck + lint + format:check + test
npm run typecheck
npm run lint
npm run format
npm run format:check
npm test
node dist/cli/index.js doctor
node dist/cli/index.js serve --port 3210
```

## Report back

When done, report to the user:

- Device architecture, Termux/Node/npm versions, and exact root cause of the `npm install` error.
- Every command that passed/failed (CLI, web UI, tests, OpenCode skill).
- Files changed, commit hash, and whether it was pushed.
- Remaining unchecked Termux checklist items and any blocker.
