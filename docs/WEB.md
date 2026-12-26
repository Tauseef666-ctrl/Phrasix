# Local Web UI

Status: **verified locally on Linux** with automated server tests, a manual smoke test, and a headless Chromium 159 browser interaction pass, and the server's page and `/api/compile` were verified with HTTP requests on physical Termux. The user also confirmed the local web UI works visually in the Android browser on their physical device. The UI is a small local-only server that reuses the same deterministic core compiler as the CLI.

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

## Browser interaction check (Linux)

Verified with headless Chromium 159 driven through Chrome DevTools against `node dist/cli/index.js serve --port 3215`:

- Loaded `/`, filled the form, selected level, format, and domain, and compiled.
- Markdown output rendered with auto-detected `web` domain and a contradiction warning plus clarification question in the separate Diagnostics section.
- JSON output rendered with an explicit `web` domain override and Quick level.
- Copy button reported "Copied to clipboard." in the page status.
- Browser console showed no messages; network requests were only `GET /` and `POST /api/compile` on `127.0.0.1`.

Physical Android browser interaction was confirmed visually by the user on their device; see [`TERMUX.md`](TERMUX.md).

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

Then open `http://127.0.0.1:3210` in the Android browser. The server's page (security headers, title) and `/api/compile` (Markdown, JSON, and `415` for a wrong content type) were verified on a physical Android 16 device in Termux with HTTP requests. The user confirmed the local web UI works visually in the Android browser on their physical device; see the checklist in [`TERMUX.md`](TERMUX.md).
