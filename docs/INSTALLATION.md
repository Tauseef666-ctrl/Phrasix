# Installation

Phrasix `0.1.0` is published to npm. Install from the public registry or from source.

## From npm

Requirements: Node.js 22.13+ and npm.

```sh
npm install -g phrasix
phrasix --version
```

Or install it in a project:

```sh
npm install phrasix
./node_modules/.bin/phrasix --version
```

- npm package: https://www.npmjs.com/package/phrasix
- npm provenance attestation: https://registry.npmjs.org/-/npm/v1/attestations/phrasix@0.1.0
- GitHub release: https://github.com/Tauseef666-ctrl/Phrasix/releases/tag/v0.1.0

Verified on 2026-12-29: `phrasix@0.1.0` installed from the public registry into a clean temporary project and a temporary global prefix, with `phrasix --version` reporting `0.1.0`, `phrasix doctor`, a JSON compile, and the npm provenance attestation checked.

## From source

Requirements: Node.js 22.13+ and npm.

```sh
git clone https://github.com/Tauseef666-ctrl/Phrasix.git
cd Phrasix
npm install
npm run build
npm run check
```

Run the built CLI directly:

```sh
node dist/cli/index.js --help
```

Or expose the `phrasix` command locally:

```sh
npm link
phrasix --version
```

`npm link` is a local development convenience. It is not required to use the CLI.

## From a packed tarball

```sh
npm pack
npm install -g ./phrasix-0.1.0.tgz
phrasix --help
```

Verified locally and in Linux CI: `npm pack` produces `phrasix-0.1.0.tgz`, and installing that tarball in a temporary project exposes the `phrasix` CLI and library exports (`compileRequest`, `runPipeline`).

## Run without building (development)

```sh
npm run dev -- compile "Build a portfolio website"
```

## Verify the installation

```sh
phrasix --version
phrasix domains
phrasix doctor
phrasix serve   # open http://127.0.0.1:3210 in a browser
npm test
```

## Platform notes

- Linux: validated locally on Node.js 26.15.0 and in CI (`ubuntu-latest`, Node 22/24). See [`LINUX.md`](LINUX.md).
- Termux: validated on physical Android 16 `arm64-v8a` (`nodejs-lts` 24.24.0-1, npm 12.2.3, git 2.98.0) — CLI, `npm run check` (79 tests at validation time), OpenCode skill loading, and local web server HTTP checks pass. The user also confirmed the local web UI works visually in the Android browser on their physical device. Clone into `$HOME` (Android shared storage does not support the symlinks `npm install` needs). See [`TERMUX.md`](TERMUX.md) and [`WEB.md`](WEB.md).
- Windows: validated in CI (`windows-latest`, Node 22/24), including PowerShell stdin piping, `npm link`, and Kilo Code skill loading. See [`WINDOWS.md`](WINDOWS.md).
- macOS: expected to work with standard Node.js; CI validation blocked by GitHub-hosted runner capacity, not yet tested.

No native binaries, database, Docker, or network connection are required for basic compilation.
