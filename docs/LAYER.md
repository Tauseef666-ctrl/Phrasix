# Automatic Agent Layer

Status: **implemented and verified** for OpenCode and Kilo Code; Freebuff uses the installed portable skill with a manual fallback. The deterministic layer, confirmation flow, team-plan addon, ownership validator, and safe device profile are verified with unit/CLI tests and stub executables. OpenCode/Kilo hook behavior was verified with the real installed plugins. Planner enhancement was verified with the real OpenCode CLI and `opencode/deepseek-v4.1-flash-free` in an isolated temporary environment. Planned for the next validation phase: full model-provider sessions with the layer plugins, Kilo planner enhancement validation, and real-model team-plan execution inside host tools.

The optional layer turns ordinary requests into compiled prompts before they reach a coding agent. It is opt-in per project, off by default, and shared by every agent that uses the same project folder. An optional planner stage can define a more detailed prompt before launch, with explicit confirmation in `ask` mode.

## How it works

1. `phrasix layer install` copies the OpenCode plugin, Kilo plugin, and portable skill into the project.
2. `phrasix layer on`, `phrasix layer ask`, or `phrasix layer off` writes `.phrasix/layer.json`.
3. When you send a prompt in OpenCode or Kilo, the plugin calls `applyLayer()` from `phrasix/layer`.
4. In `on` mode, eligible requests are replaced with the compiled Markdown prompt (or an enhanced prompt when enhancement is enabled). When team mode is also enabled, the compiled prompt includes the deterministic team orchestration plan; team plans supersede planner enhancement for that request. Skipped requests pass through unchanged.
5. In `ask` mode, in-session hooks pass through because they have no verified safe confirmation UI. Use `phrasix launch` to preview the prompt and confirm enhanced, deterministic, original, or cancel.
6. `phrasix layer off` disables the layer for every agent in the project.

The layer never executes the request. It only rewrites the prompt text. It returns the same Markdown prompt as `phrasix compile`; CLI warnings and clarification questions are not injected into the prompt.

## Setup

The plugins import `phrasix/layer`, so the project must be able to resolve the `phrasix` package. From a local checkout:

```sh
# once, in the Phrasix checkout
npm link

# in the project that will use the layer
npm link phrasix
phrasix layer install
phrasix layer ask
```

If `phrasix` is not resolvable from the project, `phrasix layer install` still copies the files and prints a warning. The plugins will not load until `phrasix/layer` resolves.

`phrasix layer install` writes:

```text
.opencode/plugins/phrasix-layer.ts   # OpenCode prompt hook
.kilo/plugin/phrasix-layer.ts        # Kilo chat.message hook
.agents/skills/phrasix/SKILL.md      # portable skill fallback
```

It refuses to overwrite existing files unless `--force` is passed. It does not modify global agent configuration.

## Shared project toggle

The toggle lives in `.phrasix/layer.json` at the project root. The CLI searches upward from the current directory, so commands run in a subdirectory still find and update the same project config.

```json
{
  "mode": "ask",
  "level": "standard",
  "domain": "web",
  "enhance": {
    "enabled": false,
    "agent": "opencode",
    "agentMode": "plan",
    "timeoutMs": 120000,
    "maxChars": 12000
  },
  "team": {
    "enabled": false,
    "maxAgents": 5,
    "maxRounds": 1,
    "maxChars": 60000
  }
}
```

- `mode` — `off` (default when no file exists), `ask`, or `on`.
- `level` — `simple` (alias for `quick`), `standard`, or `advanced`; defaults to `standard`.
- `domain` — optional domain ID override; omit for automatic classification.
- `enhance.enabled` — run the optional planner stage; defaults to `false`.
- `enhance.agent` — planner CLI: `opencode` or `kilo`; defaults to `opencode`.
- `enhance.agentMode` — planner agent name; defaults to `plan`.
- `enhance.timeoutMs` — planner timeout in milliseconds; defaults to `120000`.
- `enhance.maxChars` — maximum accepted planner output characters; defaults to `12000`.
- `team.enabled` — enable deterministic team plans for layer compilations and launches; defaults to `false`.
- `team.maxAgents` — maximum subagent roles (excluding the orchestrator); `2`–`8`, defaults to `5`.
- `team.maxRounds` — maximum corrective rounds allowed by the orchestration protocol; `1`–`3`, defaults to `1`.
- `team.maxChars` — maximum rendered team prompt characters; defaults to `60000`. Exceeding it fails validation (and safely falls back to passthrough/compile-error in layer hooks and launch).

Team settings are omitted from the stored file while they equal the defaults and preserved when toggling modes, levels, or enhancement.

Legacy configs with `"enabled": true` or `"enabled": false` are still read as `mode: "on"` or `mode: "off"`. New writes store `mode`. If both are present, `mode` wins.

### Modes

- `off` — original request passes through.
- `ask` — nothing is applied automatically. In plugins, the request passes through (`needs-confirmation`). `phrasix launch` shows a preview and asks for explicit confirmation.
- `on` — eligible prompts are applied automatically in plugins and launches.

Commands:

```sh
phrasix layer on
phrasix layer off
phrasix layer ask
phrasix layer level simple
phrasix layer level standard
phrasix layer level advanced
phrasix layer enhance on
phrasix layer enhance off
phrasix layer team on
phrasix layer team off
phrasix layer status
phrasix layer install
phrasix layer install --force
```

`layer on|off|ask` preserve `level`, `domain`, enhancement, and team settings. `layer level <simple|standard|advanced>` sets the prompt level (`simple` is stored as `quick`, and `quick` is also accepted) and preserves all other settings. `layer enhance on|off` and `layer team on|off` preserve the current mode and each other's settings. Team mode still follows the layer `mode`: `off` passes through, `ask` relies on `launch` confirmation, and `on` applies automatically in plugins and launches. Edit `.phrasix/layer.json` directly to change `domain`, planner agent, timeout, character limit, or team limits.

## Optional prompt enhancement

Enhancement is a second, optional stage after deterministic compilation. It is off by default. Enable it for the project with `phrasix layer enhance on` and `phrasix layer on`/`ask`, or use `--enhance` for a single `phrasix launch`.

When enabled:

1. Phrasix deterministically compiles the request as the base and fallback.
2. It runs the configured planner CLI agent in non-interactive plan mode:
   - OpenCode: `opencode run --standalone --archived --agent <agentMode> --format json -- <planner prompt>`
   - Kilo: `kilo run --pure --agent <agentMode> --format json -- <planner prompt>`
3. The planner is instructed to preserve the user's goal, named technologies, and constraints; label uncertain details as assumptions; not edit files or run commands; and return only a Markdown prompt. The request and deterministic draft are escaped inside data tags.
4. Phrasix reads assistant text events from the JSON-lines output, strips an outer Markdown fence, and rejects empty, null-byte, or over-`maxChars` output.
5. Accepted output is prefixed with `<!-- phrasix:enhanced -->` so the layer recognises it as already prepared and skips recompilation.
6. Any failure (missing CLI, timeout, nonzero exit, planner error event, empty or oversized output) falls back to the deterministic compiled prompt.

The planner child process receives `PHRASIX_LAYER_DISABLE=1` to prevent recursive layer/planner application; Kilo also receives `KILO_DISABLE_MODELS_FETCH=1`. Planning uses whatever model/provider the planner CLI is configured with; Phrasix does not call a model API itself. Planner output is previewed in `ask` mode before use. Automated tests use an injected runner and stub executables. The planner invocation was also checked with the real installed OpenCode **v2.5.1** and Kilo **7.8.40** binaries in isolated temporary homes against a local mock OpenAI-compatible server; both returned an accepted enhanced prompt. A real-model end-to-end `phrasix launch opencode --enhance` run in an isolated temporary environment using the OpenCode CLI with `opencode/deepseek-v4.1-flash-free` produced a previewed, confirmed enhanced prompt that preserved the requested stack and labeled assumptions. Kilo planner quality with a real model is not yet evaluated.

## Team plan addon

Team planning is an explicit, opt-in extension that compiles larger requests into an orchestrator + subagent plan. It never executes the plan or spawns agents itself. The deterministic compiler validates ownership and task-graph invariants, and the generated prompt tells the receiving AI how to run the work and when to fall back.

Enable it in a project with `phrasix layer team on` (plus `phrasix layer on`/`ask`) or per invocation with `phrasix compile ... --team` / `phrasix launch ... --team`.

### What the team plan contains

The normal compiled prompt is followed by `## Team Orchestration Plan` (Markdown) or a validated `team` object (JSON), including:

- Execution model and device-aware limits (source, confidence, platform, cores, memory, GPU/context window when reported, recommended/maximum parallel subagents).
- Orchestrator protocol: read requirements, check device limits, confirm architecture, dispatch bounded work, enforce ownership, review handoffs, integrate shared files, verify, review, bound retries, stop on conflicts, report verified facts.
- Role charters for the orchestrator plus the level-appropriate subagent roles: mission, responsibilities, inputs, outputs, and constraints.
- Task graph with dependencies, per-task `owns`, `readOnly`, and `forbidden` path patterns, deliverables, and acceptance criteria. Shared files (`package.json`, lockfiles, shared config, `README.md`) are owned only by the orchestrator integration task.
- Handoff contract in JSON requiring `taskId`, `roleId`, `status`, `summary`, `filesChanged`, `commandsRun`, `testResults`, `assumptions`, `blockers`, `risks`, and `nextStep`; untested or skipped work must be marked unverified.
- Engineering specification covering architecture/boundaries, implementation standards, contracts/state, security/privacy, performance/device/context limits, accessibility/usability, testing/verification, failure handling/recovery, and delivery/integration.
- Definition of done.

Level mapping:

| Level              | Subagent role budget | Roles and detail                                                                                            |
| ------------------ | -------------------- | ----------------------------------------------------------------------------------------------------------- |
| `simple` / `quick` | 2                    | Orchestrator, primary implementer, verifier; concise spec                                                   |
| `standard`         | 4                    | Adds architect and a second implementer when related domains exist; detailed spec                           |
| `advanced`         | 5                    | Full set plus reviewer and comprehensive multi-thousand-word engineering spec targeting configurable limits |

The validator rejects concurrent tasks whose write paths overlap, owned paths matching forbidden paths, dependency cycles, unknown roles/dependencies, duplicate IDs, missing orchestrator, and subagent role counts above `maxAgents`. Successful validation is part of normal pipeline output validation.

### Device-aware limits and safe profile

`phrasix device` collects a local allowlisted baseline (platform, architecture, kernel release, logical cores, memory, Node version, terminal flag, and detected allowlisted agent/tool commands) and prints it as Markdown or JSON with `schemaVersion`, `source`, and `confidence`:

```sh
phrasix device
phrasix device --format json
```

To include facts only the local CLI AI can observe (for example GPU or context window), ask it for a report containing only the allowlisted `DeviceReport` fields, then merge it:

```sh
phrasix device --format json --report ai-report.json > .phrasix/device.json
```

Merge rules:

- The schema is strict and allowlisted; unknown keys such as `username`, `hostname`, `env`, or credentials are rejected.
- Returned profiles/reports are validated and sanitized. Home paths, email addresses, common token/credential patterns, hostname/username labels, and environment references are removed or replaced with `[redacted-*]` markers.
- Locally detected facts take precedence over AI-reported values when both exist; AI can add missing facts such as GPU, disk free space, context window, tools, or safe notes. Merged source is `detected+ai` and confidence stays `high` when local detection was high, otherwise `medium`.
- Invalid files fail `--device`/`--report` with a clear input error. A bad project `.phrasix/device.json` is ignored by automatic project loading, so planning falls back safely.
- If no profile exists, the team plan uses unknown/low-confidence limits and sets concurrency to 1 active subagent with conservative build/check guidance. Concurrency is advisory to the receiving host; Phrasix cannot enforce process limits on an agent runtime.

Automatic project loading uses `.phrasix/device.json` for layer team compilations and `launch --team`; `compile --team` also loads it when present. `--device <file>` overrides the project profile for one command.

`compile --team` and `launch --team` also read team limits (`maxAgents`, `maxRounds`, `maxChars`) from `.phrasix/layer.json` when present. A rendered team prompt over `team.maxChars` fails validation; layer hooks and launch treat that as a safe fallback (`compile-error` passthrough/original request).

### Host execution and fallback

Phrasix does not host or run subagents. The compiled prompt instructs the orchestrator to:

- use host-native subagent/task tools only when the host actually exposes and supports them;
- otherwise run each role prompt sequentially in one session or hand the role prompts off manually, keeping a separate handoff record per role;
- never claim isolated subagents or parallel execution that was not observed.

OpenCode/Kilo receive the team plan through the same prompt hook as any other compiled prompt, and Freebuff remains manual/skill-based. Host-native team dispatch and real-model team-plan execution are planned for the next validation phase; the deterministic team plan, ownership validation, and prompt delivery are verified.

## Skip rules

The layer passes the original text through unchanged when:

- the layer is disabled, in `ask` mode without confirmation, or `PHRASIX_LAYER_DISABLE=1` is set;
- the config is invalid;
- the input is empty;
- the input starts with `/` or `!` (slash commands and shell escapes);
- the input starts with `# Compiled Prompt`, `<!-- phrasix:enhanced -->`, or `<!-- phrasix:team -->` (already prepared, so it is not compiled or enhanced twice);
- the input contains a triple-backtick code fence;
- the input is a trivial confirmation such as `yes`, `ok`, `continue`, or `thanks`;
- the input is a single word;
- compilation fails.

Everything else is compiled with the configured level and optional domain override.

## OpenCode

Plugin: `integrations/opencode/phrasix-layer.ts`

It uses the OpenCode V2 server plugin API and the `prompt` session hook:

```ts
await ctx.session.hook('prompt', async (event) => {
  const result = await applyLayer(event.prompt.text, ctx.location.directory);
  if (result.action === 'compiled') {
    event.prompt.text = result.text;
  }
});
```

In `ask` mode the hook receives a passthrough result and leaves the prompt unchanged. A per-prompt OpenCode TUI dialog is not implemented or verified; use `phrasix layer on` for automatic in-session compilation or `phrasix launch opencode` for preview and confirmation. An OpenCode form created from the server hook was probed and was rejected by non-interactive `opencode run` ("Cancelled a request for input this run cannot answer"), so it is not used.

Verified with OpenCode **v2.5.1** in an isolated project:

- `phrasix layer install` copied the plugin; `phrasix layer on` enabled the shared config.
- `opencode run --standalone --model no/such "Build a portfolio website"` persisted the compiled Markdown prompt in the session export.
- `phrasix layer off` followed by the same command persisted the original request unchanged.
- The hook and persisted compiled prompt were verified. Full model-provider sessions are scheduled for the next validation phase.
- OpenCode `run --format json` text/error event format was inspected with the real binary against a local mock OpenAI-compatible server.

## Kilo Code

Plugin: `integrations/kilo/phrasix-layer.ts`

It uses the `chat.message` hook and rewrites the first non-synthetic text part:

```ts
"chat.message": async (_input, output) => {
  const part = output.parts.find((item) => item.type === "text" && !item.synthetic);
  if (!part || part.type !== "text") return;
  const result = await applyLayer(part.text, directory);
  if (result.action === "compiled") {
    part.text = result.text;
  }
};
```

In `ask` mode the hook passes through unchanged. Kilo has no verified per-prompt confirmation hook; use `phrasix launch kilo` for confirmed launches or `phrasix layer on` for automatic compilation.

Verified with `kilo` **7.8.40** and `kilocode` **7.10.0** in an isolated project:

- `phrasix layer install` copied the plugin; `phrasix layer on` enabled the shared config.
- `kilo run --model no/such -- "Build a portfolio website"` and the same `kilocode run` command persisted the compiled Markdown prompt in the session export.
- `phrasix layer off` followed by the same command persisted the original request unchanged.
- `KILO_DISABLE_MODELS_FETCH=1` was used to avoid a network models fetch during the test.
- The hook and persisted compiled prompt were verified. Full model-provider sessions are scheduled for the next validation phase.
- Kilo `run --pure --format json` text/error event format was inspected with the real binary against a local mock OpenAI-compatible server.

## Freebuff

Freebuff **0.2.39** has no verified prompt hook or initial-prompt flag. The layer cannot automatically rewrite Freebuff prompts.

Best-effort support:

- `phrasix layer install` copies the portable skill to `.agents/skills/phrasix/SKILL.md`, a location Freebuff scans. Freebuff requires a real copy, not a symlink.
- `phrasix launch freebuff "<request>"` explains the limitation and exits with code 2.
- Use `phrasix compile "<request>"` and paste the result into Freebuff, or ask Freebuff to use the `phrasix` skill.

Freebuff 0.2.39 import/scan discovery is verified. Full in-session skill invocation is scheduled for the next validation phase with a logged-in account.

## Launching agents with a prompt and confirmation

`phrasix launch` prepares the prompt and opens the agent with `--prompt`:

```sh
phrasix layer ask
phrasix launch opencode "Build a portfolio website"
phrasix launch kilo "Build a portfolio website" --enhance
```

What happens:

- `off` — the original request is passed through with a stderr note. Passing `--enhance` or `--team` opts into preview/confirmation for that launch.
- `ask` — Phrasix compiles deterministically and, if `enhance.enabled` or `--enhance` and team mode is not selected, runs the planner first. It prints the full enhanced (or deterministic) prompt preview to stderr and asks:
  - `e` — use enhanced prompt (only when planner output succeeded)
  - `d` — use deterministic Phrasix prompt
  - `o` — send the original request
  - `c` — cancel (also the default for empty input or EOF)
- `on` — applies the enhanced prompt if available, otherwise deterministic, without asking.
- `--yes` — skips the confirmation prompt in `ask` mode and uses enhanced when available, otherwise deterministic.
- `--team` — enables the team plan for this launch. If team mode is on, planner enhancement is skipped with a stderr note and the deterministic team plan is previewed/used. Team mode also honors `team.enabled` from config.
- `--device <file>` — supplies a validated device profile for that launch; otherwise `.phrasix/device.json` is loaded when team mode is active.
- Planner failures print a fallback note and leave the deterministic prompt available.
- If the layer or planner sees `# Compiled Prompt`, `<!-- phrasix:enhanced -->`, or `<!-- phrasix:team -->`, it skips recompilation, so `on` mode does not compile twice.
- OpenCode and Kilo both support `--prompt` for their interactive interfaces.
- Freebuff is not supported by `launch` because it has no initial-prompt flag.

Stub-executable tests verified argument wiring, confirmation choices, `--yes`, `--enhance`, planner recursion-guard env, enhanced marker handoff, and deterministic fallback. A real interactive TUI/model run was not performed.

## Side-by-side workflow

All agents share the same project folder and the same `.phrasix/layer.json` toggle:

```sh
# terminal 1
phrasix launch opencode "Build a portfolio website"

# terminal 2
phrasix launch kilo "Build a portfolio website"
```

Each agent gets its own session and its own copy of the same prepared prompt. Turning the layer off or switching to `ask` in one terminal affects the project config, so the next prompt in either agent follows the new mode. The plugins do not share conversation state or coordinate edits; they only share the prompt layer.

## Scope

In scope:

- Local, offline deterministic prompt compilation before an agent sees the request.
- One shared project mode (`off`/`ask`/`on`) for all supported agents.
- Explicit preview and confirmation before use in `phrasix launch`.
- Optional planner CLI enhancement with bounded output, recursion guard, and deterministic fallback.
- Optional deterministic team-plan addon with role charters, task graph, non-overlapping file ownership, shared-file integration ownership, handoff contract, device-aware limits, and safe device profile collection/merge.
- Per-agent adapters for the hook each agent actually exposes.
- Safe passthrough for commands, code, confirmations, and already-prepared prompts.
- No network calls from Phrasix itself, no execution of the request, no global config changes.

Out of scope:

- Executing the compiled task or hosting models.
- Guaranteeing planner model quality or provider compatibility.
- Hosting or replacing an agent.
- Running or scheduling subagents, enforcing concurrency at runtime, or guaranteeing that a host honors file ownership.
- Automatic Freebuff interception (Freebuff uses the installed portable skill with a manual fallback).
- Per-agent config overrides or team policy sync.

## Future uses and scaling

These are possible extensions, not implemented features:

- **Per-prompt confirmation inside agent TUIs** when a safe, supported rejection/approval hook is available (planned).
- **More adapters** for agents that expose a prompt hook, using the same `applyLayer()` core.
- **Host-native team dispatch** for OpenCode/Kilo subagent APIs once verified, with the sequential/manual fallback remaining the safe default.
- **AI-assisted device report collection** through a dedicated planner prompt once host-specific reporting is verified; the current `--report` path validates and merges an allowlisted JSON report produced by the CLI AI or user.
- **Per-agent overrides** in `.phrasix/layer.json` if one agent needs a different level or domain.
- **Monorepo inheritance** beyond the current nearest-parent config search, such as explicit shared presets.
- **Prompt policy checks in CI** using the same deterministic compiler and validator.
- **Local web UI integration** so a compiled prompt can be copied or handed to an agent from the browser.
- **Plugin distribution** through the npm package once the package name is confirmed, so projects can install `phrasix` and run `phrasix layer install` without `npm link`.

Scaling limits to keep in mind:

- The layer is per project folder, not a hosted service.
- Plugins run inside each agent process; a plugin failure can affect that agent's prompt handling, so the layer passes through on config or compile errors.
- In-session `ask` mode passes through because no verified safe confirmation UI exists inside the agent hooks.
- Planner enhancement depends on an installed and configured planner CLI/model and can be slow; timeout and output size are bounded, with deterministic fallback.
- Team plans and device limits are compiled advisory instructions, not a runtime. The receiving host must honor role boundaries and concurrency limits; parallel execution is never assumed.
- Team prompt size is capped by `team.maxChars`; richer levels can be longer, and exceeding the cap is a validation failure rather than silent truncation.
- Freebuff remains manual until it exposes a supported hook.
- The compiler is deterministic and offline; planning quality depends on the configured planner model.
