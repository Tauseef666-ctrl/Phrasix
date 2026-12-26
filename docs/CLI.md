# CLI Reference

Command name: `phrasix` (provisional). Run `phrasix --help` for the built-in help.

## Global

| Command                            | Description                                            |
| ---------------------------------- | ------------------------------------------------------ |
| `phrasix --help`                   | Show help                                              |
| `phrasix --version`, `-v`          | Show version                                           |
| `phrasix compile [text] [options]` | Compile a request into a prompt                        |
| `phrasix domains`                  | List supported domain IDs                              |
| `phrasix config`                   | Show current local configuration                       |
| `phrasix config set <key> <value>` | Update a config value                                  |
| `phrasix doctor`                   | Show environment and config diagnostics                |
| `phrasix serve [--port <n>]`       | Start the local web UI on 127.0.0.1                    |
| `phrasix layer [action]`           | Control, inspect, enhance, or install the shared layer |
| `phrasix launch <agent> <request>` | Prepare a prompt, confirm, and open it in an agent     |

## `compile`

```sh
phrasix compile "Build a portfolio website"
phrasix compile "Create a cinematic animation" --domain animation
phrasix compile "Build an application" --level advanced
phrasix compile "Create a dashboard" --format json
phrasix compile --input idea.md --output prompt.md
printf 'Build a dashboard\n' | phrasix compile
```

Options:

| Option                | Description                                                        |
| --------------------- | ------------------------------------------------------------------ |
| `--domain <domain>`   | Force a domain ID or alias (see `phrasix domains`)                 |
| `--level <level>`     | `quick`, `standard`, or `advanced` (default: config or `standard`) |
| `--format <format>`   | `markdown` or `json` (default: config or `markdown`)               |
| `-i, --input <file>`  | Read the request from a file                                       |
| `-o, --output <file>` | Write output to a file                                             |
| `--force`             | Allow overwriting an existing output file                          |
| `--max-bytes <bytes>` | Maximum input size in bytes (default: 1048576, 1 MiB)              |

Input rules:

- Input precedence: positional text -> `--input <file>` -> piped stdin -> interactive prompt (TTY only). If positional text is present, `--input` is ignored.
- The byte cap applies to every source. Set `PHRASIX_MAX_INPUT_BYTES` or pass `--max-bytes` to override the 1 MiB default.
- Stdin is streamed as UTF-8, stops reading as soon as the cap is exceeded, strips BOM characters, and normalizes CRLF/CR to LF.
- Input is treated as untrusted plain text; it is never executed or interpolated into a shell.
- Empty or oversized input is rejected with exit code 2.
- Inline text that starts with `-` must come after the `--` separator, e.g. `phrasix compile -- "- bullet one"`. For untrusted or multiline text, prefer `--input <file>` or stdin.

Output rules:

- stdout contains only the compiled prompt (Markdown or JSON), suitable for piping; it never contains logs, spinners, warnings, or clarification questions.
- Diagnostics, status messages, warnings, and clarification questions go to stderr.
- Output writing handles backpressure and treats a closed pipe (`EPIPE`) as a clean exit.
- Existing output files are never overwritten unless `--force` is passed.
- JSON output is validated against the runtime schema before printing.

## `domains`

Lists all domain IDs, labels, and descriptions.

## `config`

```sh
phrasix config                    # JSON config on stdout, config path on stderr
phrasix config set level advanced
phrasix config set format json
phrasix config set domain web
```

Config keys: `level`, `format`, `domain`. Values are validated before writing.

Config file location:

- `PHRASIX_CONFIG_DIR` env var if set (directory containing `config.json`)
- Windows: `%APPDATA%\phrasix\config.json`
- macOS: `~/Library/Application Support/phrasix/config.json`
- Linux / Termux: `$XDG_CONFIG_HOME/phrasix/config.json` or `~/.config/phrasix/config.json`

## `doctor`

Reports version, Node version, platform, config path/status, domain count, and offline status. It does not alter files.

## `serve`

Starts the local web UI bound to `127.0.0.1` on port `3210` by default.

```sh
phrasix serve
phrasix serve --port 4000
```

See [`WEB.md`](WEB.md) for the UI and local API details.

## `layer`

Manages the optional project-local prompt layer shared by supported agents. The config lives in `.phrasix/layer.json`; the CLI searches upward from the current directory to find an existing project config.

```sh
phrasix layer status
phrasix layer on
phrasix layer off
phrasix layer ask
phrasix layer level simple
phrasix layer level standard
phrasix layer level advanced
phrasix layer enhance on
phrasix layer enhance off
phrasix layer install
phrasix layer install --force
```

- `on` / `off` / `ask` set `mode` and preserve `level`, `domain`, and enhancement settings. Default when no file exists is `off`.
- `level <simple|standard|advanced>` sets the prompt level and preserves all other settings. `simple` is an alias for `quick` (stored as `"level": "quick"`).
- `enhance on|off` toggles the optional planner stage and preserves the current mode.
- `status` prints the current mode, level, enhancement settings, and config file path.
- `install` copies the OpenCode plugin, Kilo plugin, and portable skill into the project. It refuses to overwrite existing files unless `--force` is passed, and warns if `phrasix/layer` is not resolvable from the project.
- `domain` and `enhance.agent` / `agentMode` / `timeoutMs` / `maxChars` can be set by editing `.phrasix/layer.json` directly.
- Legacy `{"enabled": true|false}` configs are read as `on`/`off`.

See [`LAYER.md`](LAYER.md) for setup, modes, enhancement, skip rules, and verification details.

## `launch`

Prepares a request and opens an agent with `--prompt`:

```sh
phrasix launch opencode "Build a portfolio website"
phrasix launch kilo "Build a portfolio website"
phrasix launch kilo "Build a portfolio website" --enhance
phrasix launch opencode "Build a portfolio website" --yes
```

Options:

| Option      | Description                                                                     |
| ----------- | ------------------------------------------------------------------------------- |
| `--enhance` | Run the configured planner CLI agent to define a detailed prompt for launch     |
| `--yes`     | Skip the confirmation prompt and use enhanced (when available) or deterministic |

Behavior by layer mode:

- `off` — original request passes through with a stderr note. `--enhance` opts into preview/confirmation for that launch.
- `ask` — shows a full preview on stderr and asks: `e` enhanced (if available), `d` deterministic, `o` original, `c` cancel. Empty input or EOF cancels. `--yes` skips the prompt.
- `on` — applies enhanced (if available) or deterministic automatically, without asking.

Planner failures fall back to the deterministic prompt with a stderr note. Prompt text is passed to the agent as an argument and is never executed by Phrasix.

Supported agents: `opencode`, `kilo` (alias `kilocode`), and `freebuff`. Freebuff is not supported by `launch` because Freebuff 0.2.39 has no initial-prompt flag; the command exits with code 2 and explains the manual fallback.

## Exit codes

| Code | Meaning                                                                                           |
| ---: | ------------------------------------------------------------------------------------------------- |
|    0 | Success (also `--help` / `--version`)                                                             |
|    1 | Internal/runtime error                                                                            |
|    2 | Invalid arguments/options, empty or oversized input, invalid config values or config file content |
|    3 | Validation failure of the compiled prompt or rendered output                                      |
|    4 | File I/O error or overwrite-blocked output                                                        |
|  130 | Interrupted by `SIGINT`                                                                           |
