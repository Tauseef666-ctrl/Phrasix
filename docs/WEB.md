# Local Web UI

Status: **verified locally on Linux** with automated server tests and a manual smoke test. The UI is a small local-only server that reuses the same deterministic core compiler as the CLI. Physical Termux browser validation is still pending.

## Start

```sh
phrasix serve
```

Open <http://127.0.0.1:3210> in a browser.

Options:

| Option           | Description                       |
| ---------------- | --------------------------------- |
| `-p, --port <n>` | Port to listen on (default: 3210) |

The server always binds to `127.0.0.1`. It is not exposed to the network. Stop it with `Ctrl+C`.

From source:

```sh
node dist/cli/index.js serve
```

## What the page does

- Enter a natural-language request.
- Choose Quick, Standard, or Advanced level.
- Pick a domain or leave Auto-detect.
- Choose Markdown or JSON output.
- Compile, copy the prompt, and view diagnostics separately.

The page makes no external requests and loads no external assets. Input is treated as plain text and is never executed. The default input cap is 1 MiB.

## Local API

`POST /api/compile`

Request body (`application/json`):

```json
{
  "input": "Build a portfolio website with React and TypeScript.",
  "level": "standard",
  "domain": "web",
  "format": "markdown"
}
```

`level` defaults to `standard`; `format` defaults to `markdown`; omit `domain` for automatic classification.

Response:

```json
{
  "format": "markdown",
  "output": "# Compiled Prompt\n...",
  "diagnostics": {
    "warnings": [],
    "clarificationQuestions": [],
    "text": ""
  }
}
```

Errors return `{ "error": "..." }` with `400` (invalid request), `405` (wrong method), `413` (oversized input), `415` (wrong content type), or `500`.

## Security boundaries

- Binds only to loopback (`127.0.0.1`).
- Sends `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: no-referrer`, and a restrictive Content-Security-Policy on the page.
- No external scripts, styles, fonts, images, telemetry, or API calls.
- Request body and input size are capped.
- Never executes generated instructions; it only returns prompt text.
- No files are written by the web UI.

## Termux

The same local server is intended to work in Termux:

```sh
phrasix serve
```

Then open `http://127.0.0.1:3210` in the Android browser. The server's page and `/api/compile` were verified in a Termux rootfs with Node `fetch`, but not yet in an Android browser on a physical device; use the checklist in [`TERMUX.md`](TERMUX.md).
