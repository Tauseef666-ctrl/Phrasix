# Installation

Phrasix is not published to npm yet. Install from source until the first public release.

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

Or expose the provisional `phrasix` command locally:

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

Verified locally: `npm pack` produces `phrasix-0.1.0.tgz`, and installing that tarball in a temporary project exposes the `phrasix` CLI and library exports (`compileRequest`, `runPipeline`).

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
- Termux: built CLI validated in a Termux rootfs (`nodejs-lts` 24.24.0, npm 12.2.3); physical Android device, web UI browser use, and `npm test` (Vitest/rolldown native binding) are not verified. See [`TERMUX.md`](TERMUX.md) and [`WEB.md`](WEB.md).
- Windows: validated in CI (`windows-latest`, Node 22/24), including PowerShell stdin piping, `npm link`, and Kilo Code skill loading. See [`WINDOWS.md`](WINDOWS.md).
- macOS: expected to work with standard Node.js; CI validation blocked by GitHub-hosted runner capacity, not yet tested.

No native binaries, database, Docker, or network connection are required for basic compilation.
