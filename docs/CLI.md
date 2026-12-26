# CLI Reference

Command name: `phrasix` (provisional). Run `phrasix --help` for the built-in help.

## Global

| Command                            | Description                                                 |
| ---------------------------------- | ----------------------------------------------------------- |
| `phrasix --help`                   | Show help                                                   |
| `phrasix --version`, `-v`          | Show version                                                |
| `phrasix compile [text] [options]` | Compile a request into a prompt                             |
| `phrasix domains`                  | List supported domain IDs                                   |
| `phrasix config`                   | Show current local configuration                            |
| `phrasix config set <key> <value>` | Update a config value                                       |
| `phrasix doctor`                   | Show environment and config diagnostics                     |
| `phrasix serve [--port <n>]`       | Start the local web UI on 127.0.0.1                         |
| `phrasix layer [action]`           | Toggle, inspect, or install the shared project prompt layer |
| `phrasix launch <agent> <request>` | Compile a request and open it in an agent                   |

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
phrasix layer install
phrasix layer install --force
```

- `on` / `off` set `enabled` and preserve `level` and `domain`.
- `status` prints the current state and config file path.
- `install` copies the OpenCode plugin, Kilo plugin, and portable skill into the project. It refuses to overwrite existing files unless `--force` is passed, and warns if `phrasix/layer` is not resolvable from the project.
- `level` and `domain` can be set by editing `.phrasix/layer.json` directly.

See [`LAYER.md`](LAYER.md) for setup, skip rules, and verification details.

## `launch`

Compiles a request with the shared layer and opens an agent with `--prompt`:

```sh
phrasix launch opencode "Build a portfolio website"
phrasix launch kilo "Build a portfolio website"
```

Supported agents: `opencode`, `kilo` (alias `kilocode`), and `freebuff`. Freebuff is not supported by `launch` because Freebuff 0.2.39 has no initial-prompt flag; the command exits with code 2 and explains the manual fallback. If the layer is off, the original request is passed through and a note is written to stderr.

## Exit codes

| Code | Meaning                                                                                           |
| ---: | ------------------------------------------------------------------------------------------------- |
|    0 | Success (also `--help` / `--version`)                                                             |
|    1 | Internal/runtime error                                                                            |
|    2 | Invalid arguments/options, empty or oversized input, invalid config values or config file content |
|    3 | Validation failure of the compiled prompt or rendered output                                      |
|    4 | File I/O error or overwrite-blocked output                                                        |
|  130 | Interrupted by `SIGINT`                                                                           |
