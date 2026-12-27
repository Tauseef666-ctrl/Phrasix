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

Warnings (detected contradictions) and clarification questions are diagnostics, not part of the compiled prompt. The CLI writes them to **stderr**.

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

Both formats represent the same compiled prompt content. Diagnostics stay on stderr.

## File workflows

```sh
phrasix compile --input examples/idea.md --output prompt.md
phrasix compile --input examples/idea.md --output prompt.md --force
```

Files are read/written as UTF-8. Existing output files are protected unless `--force` is passed. Input is capped at 1 MiB by default; override with `--max-bytes <bytes>` or `PHRASIX_MAX_INPUT_BYTES`.

## Piping and scripts

```sh
printf 'Build a REST API with authentication\n' | phrasix compile --format json | jq .goal
```

stdout stays clean for pipes: it contains only the compiled prompt. Diagnostics (warnings and clarification questions), status messages, and errors go to stderr.

## Persistent defaults

```sh
phrasix config set level advanced
phrasix config set format json
phrasix config
phrasix compile "Refactor this function"   # uses configured defaults
```

CLI flags override config values.

## Local web UI

```sh
phrasix serve
```

Open `http://127.0.0.1:3210` in a browser. The page uses the same core compiler and stays local-only. See [`WEB.md`](WEB.md) for options, API details, and security boundaries.

## Using the Agent Skill

In OpenCode, the repo's `opencode.json` exposes the skill from `integrations/agent-skills`. Ask the agent to compile a prompt, or invoke the `phrasix` skill explicitly. The skill returns the prompt and must not execute the described task. See [`AGENT_INTEGRATION.md`](AGENT_INTEGRATION.md).

## Automatic agent layer

For OpenCode and Kilo Code, an optional project-local layer prepares eligible prompts before the agent sees them. It is shared through `.phrasix/layer.json` and is off by default. For a confirmation-first workflow, use `ask` and `launch`:

```sh
phrasix layer install
phrasix layer ask
phrasix layer level simple   # simple (quick), standard, or advanced
phrasix layer enhance on
phrasix layer team on
phrasix launch opencode "Build a portfolio website"
phrasix layer on      # optional: apply automatically in-session
phrasix layer off
```

In `ask` mode, in-session plugins pass through until you launch through Phrasix and confirm the preview (enhanced, deterministic, original, or cancel). In `on` mode, eligible prompts are applied automatically. `layer enhance on` or `launch --enhance` runs the configured planner CLI agent and falls back to the deterministic prompt if planning fails. Team mode supersedes planner enhancement for that request.

Freebuff has no verified prompt hook, so it remains manual/skill-based. See [`LAYER.md`](LAYER.md) for setup, modes, enhancement, skip rules, and the side-by-side workflow.

## Team plan addon

For larger requests, opt into a deterministic team plan with `--team` or `layer team on`:

```sh
phrasix compile "Build a full-stack portfolio website with React, Node.js, tests" --team --level advanced
phrasix layer team on
phrasix layer team off
phrasix device --format json > .phrasix/device.json
phrasix device --format json --report ai-report.json > .phrasix/device.json
phrasix launch opencode "Build a full-stack portfolio website" --team --yes
```

The plan appends an orchestrator protocol, role charters, task graph, per-task write ownership with shared-file integration ownership, handoff contract, engineering specification, and definition of done. `quick` uses an implementer + verifier, `standard` adds an architect and parallel implementers when domains allow, and `advanced` adds a reviewer plus the most detailed spec. Team limits (`maxAgents`, `maxRounds`, `maxChars`) live in `.phrasix/layer.json`.

`phrasix device` creates a safe allowlisted local profile with source and confidence. `--report` validates and merges a CLI-AI-collected report, redacting/rejecting usernames, hostnames, home paths, environment references, tokens, and credentials. With no profile, planning assumes sequential execution (1 active subagent). Host CLIs run subagents only where supported; otherwise the prompt directs sequential execution or manual handoff and never claims unsupported parallelism. See [`LAYER.md`](LAYER.md) for team details, ownership validation, device merge rules, and limits.
