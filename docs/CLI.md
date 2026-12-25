# CLI Reference

Command name: `phrasix` (provisional). Run `phrasix --help` for the built-in help.

## Global

| Command                            | Description                             |
| ---------------------------------- | --------------------------------------- |
| `phrasix --help`                   | Show help                               |
| `phrasix --version`, `-v`          | Show version                            |
| `phrasix compile [text] [options]` | Compile a request into a prompt         |
| `phrasix domains`                  | List supported domain IDs               |
| `phrasix config`                   | Show current local configuration        |
| `phrasix config set <key> <value>` | Update a config value                   |
| `phrasix doctor`                   | Show environment and config diagnostics |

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

Input rules:

- Pass inline text, `--input <file>`, or pipe text to stdin.
- Inline text and `--input` cannot be used together.
- When run interactively in a terminal with no text/file/stdin, the CLI prompts for input.
- Empty input is rejected.
- Inline text that starts with `-` must come after the `--` separator, e.g. `phrasix compile -- "- bullet one"`. For untrusted or multiline text, prefer `--input <file>` or stdin.

Output rules:

- stdout contains only the compiled prompt (Markdown or JSON), suitable for piping.
- Diagnostics and errors go to stderr.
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

## Exit codes

| Code | Meaning                                                                                                       |
| ---: | ------------------------------------------------------------------------------------------------------------- |
|    0 | Success (also `--help` / `--version`)                                                                         |
|    1 | User/operational error: invalid input, file error, unknown domain, invalid/missing config value, config error |
|    2 | CLI parse/usage error from argument parsing (unknown option or command, missing required option argument)     |
