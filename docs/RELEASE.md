# Release Checklist

Status: **not yet published**. This document is the checklist for the first public `0.1.0` release. Do not mark a step complete without running it and recording the real result.

## Current blockers

- [x] Confirm the permanent brand, npm package name, CLI name, and skill name. Confirmed by the user on 2026-12-28: `Phrasix` / npm `phrasix` / CLI `phrasix` / skill `phrasix`.
- [ ] Publish the npm bootstrap package and configure trusted publishing. npm only allows trusted publishers for a package that already exists, so a maintainer must complete the one-time bootstrap first (see below).
- [ ] Complete macOS validation (GitHub-hosted macOS runners were capacity-constrained when CI was set up).
- [x] Complete Android browser interaction testing for `phrasix serve` on the physical Termux device. The user confirmed the local web UI works visually in the Android browser on their physical device.
- [ ] Complete Freebuff end-to-end skill invocation with a logged-in account (discovery is verified; in-session invocation is not).
- [ ] Run the OpenCode and Kilo layer plugins with a real model provider. Hook execution and persisted compiled prompts were verified with an unavailable model; no model response was generated.
- [ ] Verify Kilo planner enhancement with a real model provider and run the layer plugins with a real model. OpenCode planner enhancement was verified end-to-end with `opencode/deepseek-v4.1-flash-free` in an isolated temporary environment; Kilo real-model planning and real-model plugin sessions remain unverified.
- [ ] Verify real-model team-plan execution inside OpenCode/Kilo, including host-native subagent dispatch where supported and sequential/manual fallback otherwise. Deterministic team plans, ownership validation, device profiles, and prompt delivery are locally tested; Phrasix does not run or enforce subagents.

## npm trusted publishing bootstrap

npm trusted publishing cannot create a brand-new package: the package must exist on the npm registry before a trusted publisher can be configured. The one-time bootstrap is:

1. Sign in as the maintainer on the machine: `npm login --auth-type=web`.
2. Publish a minimal `0.0.0` placeholder package named `phrasix` (package.json only, Apache-2.0, repository metadata) with `npm publish --access public`. This claims the package name without publishing the real release.
3. Configure the GitHub Actions trusted publisher for the existing package:

   ```sh
   npm trust github phrasix --file release.yml --repo Tauseef666-ctrl/Phrasix --allow-publish -y
   npm trust list phrasix
   ```

   Equivalent npmjs.com settings: package **Settings → Trusted publishing → GitHub Actions**, organization/user `Tauseef666-ctrl`, repository `Phrasix`, workflow filename `release.yml`, environment blank, and **Allow npm publish** enabled. Configurations created after 2026-09-03 allow only staged publishing by default.

4. A new trusted publisher configuration expires if it is not used for a successful publish within 2 days, so push the `v0.1.0` tag promptly after configuring it.
5. After the first successful OIDC publish, consider restricting token-based publishing in package settings to "Require two-factor authentication and disallow tokens".

The release workflow has no long-lived npm token and uses GitHub OIDC (`id-token: write`) with npm CLI `12.2.3` and Node.js 24.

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

4. The `.github/workflows/release.yml` workflow runs on `v*` tags. It checks that the tag matches `package.json` version, installs dependencies, runs `npm run check`, builds, publishes to npm using OIDC trusted publishing (`npm publish --access public`, which generates provenance automatically), extracts the matching `CHANGELOG.md` section, and creates the GitHub release from the tag.

## After publishing

- [ ] Verify `npm view phrasix version` reports the published version.
- [ ] Verify the npm provenance attestation with `npm view phrasix@0.1.0 dist.attestations` (or the npmjs.com package page).
- [ ] Install from npm in a clean temporary directory and run `phrasix --version`, `phrasix doctor`, and one compile command.
- [ ] Verify the GitHub release notes and links match `CHANGELOG.md`.
- [ ] Update README/INSTALLATION to the verified npm install command and record the package and release URLs.

## Rollback notes

- npm versions cannot be overwritten; if a bad version is published, publish a fixed patch version rather than reusing the tag. Unpublishing is only for severe cases and is subject to npm policy.
- Delete or mark the GitHub release/tag as pre-release if the release notes are wrong; do not move a published npm tag.
- Never commit tokens or credentials; trusted publishing needs no long-lived npm token.
