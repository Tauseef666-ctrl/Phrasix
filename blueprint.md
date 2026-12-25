# Phrasix Integration Blueprint

## 1. Input Resolution (No Silent Blocking)

Precedence: positional argument -> `--input` file -> piped stdin (`process.stdin.isTTY === false`) -> interactive prompt (only when TTY). Reject empty or oversized input with exit code 2.

## 2. Stdin Streaming & Normalization

Read `process.stdin` as UTF-8 chunks with `StringDecoder`, enforce configurable byte cap (e.g. 1 MB default), strip trailing BOM, handle CRLF/LF cleanly, and treat all input as untrusted plain text.

## 3. Deterministic Word-to-Prompt Core

Run analyzer -> classifier (with General fallback) -> enricher -> compiler (QUICK / STANDARD / ADVANCED) -> validator (Zod). Keep stdout strictly free of logs, spinners, or diagnostics.

## 4. Stdout Output & Backpressure

Write compiled Markdown or JSON to `process.stdout` (or `--output` file with no silent overwrite unless `--force`). Emit diagnostics, warnings, and clarifications to `process.stderr` only. Handle drain and EPIPE cleanly.

## 5. Predictable Exit Codes

0 success, 1 internal/runtime error, 2 invalid args or empty input, 3 validation failure, 4 file I/O or overwrite-blocked error, 130 SIGINT.

## 6. Code Generator Layout

Single package under `src/`: `core/` (types, schemas, pipeline, analyzer, classifier, compiler, validator), `domains/` (registry + modular profiles), `output/` (markdown, json), `cli/` (index, io, exit-codes, commands/), `config/`, plus `integrations/agent-skills/` and `tests/`.
