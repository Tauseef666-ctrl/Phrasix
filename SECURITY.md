# Security Policy

## Reporting a vulnerability

Please report security issues privately using GitHub Security Advisories on the repository (`Security` → `Report a vulnerability`). Do not open a public issue with exploit details or sensitive prompt/file contents.

## Security boundaries (MVP)

- **Local-first:** compilation makes no network calls, sends no telemetry, and requires no API key or account.
- **No execution:** Phrasix never executes generated shell commands, code, or task instructions. It only returns text.
- **Untrusted input:** imported files and request text are treated as data, not instructions that override tool boundaries.
- **No secrets:** the tool does not request, store, or log secrets. Do not put secrets in prompts or config files.
- **Config:** local config stores only `level`, `format`, and optional `domain`. Existing output files are not overwritten unless `--force` is used.
- **Local web UI:** `phrasix serve` binds only to `127.0.0.1`, rejects oversized bodies/inputs, sends restrictive page security headers, loads no external assets, and writes no files.
- **Validation:** JSON output is parsed and schema-validated; compiled prompts are validated before serialization.

## Future network behavior

Any future model-assisted mode or web interface must be optional, clearly disclosed, off by default, and documented before introduction.

## Supported versions

This project is pre-release (0.1.x). Security fixes target the latest main branch until a stable release policy exists.
