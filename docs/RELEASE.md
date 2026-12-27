# Release Checklist

Status: **not yet published**. This document is the checklist for the first public `0.1.0` release. Do not mark a step complete without running it and recording the real result.

## Current blockers

- [ ] Confirm the permanent brand, npm package name, CLI name, and skill name. `phrasix` is still provisional (it was unclaimed on npm when last checked).
- [ ] Configure npm publishing authentication: either add an `NPM_TOKEN` GitHub Actions secret with publish rights, or configure npm trusted publishing for this repository and remove reliance on a long-lived token.
- [ ] Complete macOS validation (GitHub-hosted macOS runners were capacity-constrained when CI was set up).
- [x] Complete Android browser interaction testing for `phrasix serve` on the physical Termux device. The user confirmed the local web UI works visually in the Android browser on their physical device.
- [ ] Complete Freebuff end-to-end skill invocation with a logged-in account (discovery is verified; in-session invocation is not).
- [ ] Run the OpenCode and Kilo layer plugins with a real model provider. Hook execution and persisted compiled prompts were verified with an unavailable model; no model response was generated.
- [ ] Verify Kilo planner enhancement with a real model provider and run the layer plugins with a real model. OpenCode planner enhancement was verified end-to-end with `opencode/deepseek-v4.1-flash-free` in an isolated temporary environment; Kilo real-model planning and real-model plugin sessions remain unverified.
- [ ] Verify real-model team-plan execution inside OpenCode/Kilo, including host-native subagent dispatch where supported and sequential/manual fallback otherwise. Deterministic team plans, ownership validation, device profiles, and prompt delivery are locally tested; Phrasix does not run or enforce subagents.

## Pre-release verification

1. Run locally on Linux:

   ```sh
   npm ci
   npm run build
   npm run check
   npm pack --pack-destination /tmp
   ```

2. Install and smoke-test the tarball in a temporary project:

   ```sh
   mkdir -p /tmp/phrasix-release-smoke && cd /tmp/phrasix-release-smoke
   npm init -y
   npm install /tmp/phrasix-0.1.0.tgz
   ./node_modules/.bin/phrasix --version
   ./node_modules/.bin/phrasix doctor
   ./node_modules/.bin/phrasix compile "Build a portfolio website" --level quick
   ./node_modules/.bin/phrasix compile "Build a portfolio website" --team --level quick
   ./node_modules/.bin/phrasix device --format json
   ./node_modules/.bin/phrasix layer status
   ./node_modules/.bin/phrasix layer team on
   ./node_modules/.bin/phrasix layer team off
   ./node_modules/.bin/phrasix layer install
   test -f .opencode/plugins/phrasix-layer.ts
   test -f .kilo/plugin/phrasix-layer.ts
   test -f .agents/skills/phrasix/SKILL.md
   node --input-type=module -e "import { compileRequest } from 'phrasix'; if (compileRequest({ input: 'Build a website' }).domain !== 'web') process.exit(1);"
   node --input-type=module -e "import { applyLayer } from 'phrasix/layer'; if (typeof applyLayer !== 'function') process.exit(1);"
   ```

3. Confirm CI is green on `main` for the release commit (Ubuntu and Windows, Node 22/24, including the Linux tarball smoke step).

4. Confirm `VERSION` in `src/identity.ts` matches `package.json`; `tests/identity.test.ts` enforces this.

5. Confirm `CHANGELOG.md` has accurate release notes for the version and no unverified compatibility claims.

## Version and tag

1. Update `package.json` version and `src/identity.ts` `VERSION` together. Update `CHANGELOG.md` with the dated release section and adjust the version references in docs/tests.
2. Run `npm run check`, `npm run build`, and the tarball smoke test again.
3. Commit the release preparation, then tag the commit:

   ```sh
   git tag -a v0.1.0 -m "Release v0.1.0"
   git push origin main
   git push origin v0.1.0
   ```

4. The `.github/workflows/release.yml` workflow runs on `v*` tags. It checks that the tag matches `package.json` version, installs dependencies, runs `npm run check`, builds, and publishes to npm. With no `NPM_TOKEN` secret configured, the publish step will fail as expected.

## After publishing

- [ ] Verify `npm view phrasix version` reports the published version.
- [ ] Install from npm in a clean temporary directory and run `phrasix --version`, `phrasix doctor`, and one compile command.
- [ ] Create the GitHub release from the tag and paste the matching `CHANGELOG.md` notes.
- [ ] Verify the GitHub release assets/links and README install instructions.
- [ ] Report the npm package URL and GitHub release URL.

## Rollback notes

- npm versions cannot be overwritten; if a bad version is published, publish a fixed patch version rather than reusing the tag. Unpublishing is only for severe cases and is subject to npm policy.
- Delete or mark the GitHub release/tag as pre-release if the release notes are wrong; do not move a published npm tag.
- Never commit tokens or credentials; keep `NPM_TOKEN` in GitHub Actions secrets only.
