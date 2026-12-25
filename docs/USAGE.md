# Usage

Phrasix compiles a request; it does not perform the request. Copy the output and give it to the AI system you already use.

## Basic flow

```sh
phrasix compile "Build a portfolio website"
```

The output separates:

- **Goal** — the user's preserved request.
- **Role** — a relevant expert perspective (Standard/Advanced).
- **Requirements / Constraints** — only what the user explicitly stated.
- **Suggested Additions (inferred, optional)** — domain-specific improvements clearly not presented as user requirements.
- **Deliverables** — suggested expected output.
- **Edge Cases / Acceptance Criteria / Validation** — Advanced level only.
- **Assumptions** — labeled, only when relevant details are missing.
- **Clarification Needed** — focused questions only when missing info is material.
- **Warnings** — detected contradictions.

## Choosing a level

| Level      | Use when                       | Output                                                   |
| ---------- | ------------------------------ | -------------------------------------------------------- |
| `quick`    | Simple or well-specified ask   | Concise instruction + few suggestions                    |
| `standard` | Most everyday requests         | Structured requirements, role, deliverables, assumptions |
| `advanced` | Complex / high-constraint work | Adds edge cases, acceptance criteria, validation         |

```sh
phrasix compile "Write a haiku about rain" --level quick
phrasix compile "Build a SaaS dashboard" --level advanced
```

## Choosing a domain

Automatic classification is the default. Override when you know the intended domain:

```sh
phrasix compile "Create a cinematic animation" --domain animation
phrasix compile "Make a poster" --domain image
```

Run `phrasix domains` to see IDs and descriptions.

## Formats

Markdown is ready to paste. JSON is structured for scripts and integrations:

```sh
phrasix compile "Create a dashboard" --format json > prompt.json
```

Both formats represent the same compiled prompt content.

## File workflows

```sh
phrasix compile --input examples/idea.md --output prompt.md
phrasix compile --input examples/idea.md --output prompt.md --force
```

Files are read/written as UTF-8. Existing output files are protected unless `--force` is passed.

## Piping and scripts

```sh
printf 'Build a REST API with authentication\n' | phrasix compile --format json | jq .goal
```

stdout stays clean for pipes: it contains only the compiled prompt (contradiction warnings are a section inside that prompt). Status messages and errors go to stderr.

## Persistent defaults

```sh
phrasix config set level advanced
phrasix config set format json
phrasix config
phrasix compile "Refactor this function"   # uses configured defaults
```

CLI flags override config values.

## Using the Agent Skill

In OpenCode, the repo's `opencode.json` exposes the skill from `integrations/agent-skills`. Ask the agent to compile a prompt, or invoke the `phrasix` skill explicitly. The skill returns the prompt and must not execute the described task. See [`AGENT_INTEGRATION.md`](AGENT_INTEGRATION.md).
