# Automatic Agent Layer

Status: **implemented** for OpenCode and Kilo Code; Freebuff has no verified prompt hook. The deterministic layer and confirmation flow are verified with unit/CLI tests and stub executables. OpenCode/Kilo hook behavior was verified with the real installed plugins using an unavailable model. Planner enhancement was verified with the real OpenCode CLI and `opencode/deepseek-v4.1-flash-free` in an isolated temporary environment. Real-model execution with the layer plugins and Kilo planner quality are not yet verified.

The optional layer turns ordinary requests into compiled prompts before they reach a coding agent. It is opt-in per project, off by default, and shared by every agent that uses the same project folder. An optional planner stage can define a more detailed prompt before launch, with explicit confirmation in `ask` mode.

## How it works

1. `phrasix layer install` copies the OpenCode plugin, Kilo plugin, and portable skill into the project.
2. `phrasix layer on`, `phrasix layer ask`, or `phrasix layer off` writes `.phrasix/layer.json`.
3. When you send a prompt in OpenCode or Kilo, the plugin calls `applyLayer()` from `phrasix/layer`.
4. In `on` mode, eligible requests are replaced with the compiled Markdown prompt (or an enhanced prompt when enhancement is enabled). Skipped requests pass through unchanged.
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
phrasix layer status
phrasix layer install
phrasix layer install --force
```

`layer on|off|ask` preserve `level`, `domain`, and enhancement settings. `layer level <simple|standard|advanced>` sets the prompt level (`simple` is stored as `quick`, and `quick` is also accepted) and preserves all other settings. `layer enhance on|off` preserves the mode. Edit `.phrasix/layer.json` directly to change `domain`, planner agent, timeout, or character limit.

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

## Skip rules

The layer passes the original text through unchanged when:

- the layer is disabled, in `ask` mode without confirmation, or `PHRASIX_LAYER_DISABLE=1` is set;
- the config is invalid;
- the input is empty;
- the input starts with `/` or `!` (slash commands and shell escapes);
- the input starts with `# Compiled Prompt` or `<!-- phrasix:enhanced -->` (already prepared, so it is not compiled or enhanced twice);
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
- No model response was generated because the test used an unavailable model. The hook and persisted prompt were verified; full model execution was not.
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
- No model response was generated because the test used an unavailable model. The hook and persisted prompt were verified; full model execution was not.
- Kilo `run --pure --format json` text/error event format was inspected with the real binary against a local mock OpenAI-compatible server.

## Freebuff

Freebuff **0.2.39** has no verified prompt hook or initial-prompt flag. The layer cannot automatically rewrite Freebuff prompts.

Best-effort support:

- `phrasix layer install` copies the portable skill to `.agents/skills/phrasix/SKILL.md`, a location Freebuff scans. Freebuff requires a real copy, not a symlink.
- `phrasix launch freebuff "<request>"` explains the limitation and exits with code 2.
- Use `phrasix compile "<request>"` and paste the result into Freebuff, or ask Freebuff to use the `phrasix` skill.

Full in-session Freebuff skill invocation is still unverified because it requires a logged-in account.

## Launching agents with a prompt and confirmation

`phrasix launch` prepares the prompt and opens the agent with `--prompt`:

```sh
phrasix layer ask
phrasix launch opencode "Build a portfolio website"
phrasix launch kilo "Build a portfolio website" --enhance
```

What happens:

- `off` — the original request is passed through with a stderr note. Passing `--enhance` opts into preview/confirmation for that launch.
- `ask` — Phrasix compiles deterministically and, if `enhance.enabled` or `--enhance`, runs the planner first. It prints the full enhanced (or deterministic) prompt preview to stderr and asks:
  - `e` — use enhanced prompt (only when planner output succeeded)
  - `d` — use deterministic Phrasix prompt
  - `o` — send the original request
  - `c` — cancel (also the default for empty input or EOF)
- `on` — applies the enhanced prompt if available, otherwise deterministic, without asking.
- `--yes` — skips the confirmation prompt in `ask` mode and uses enhanced when available, otherwise deterministic.
- Planner failures print a fallback note and leave the deterministic prompt available.
- If the layer or planner sees `# Compiled Prompt` or `<!-- phrasix:enhanced -->`, it skips recompilation, so `on` mode does not compile twice.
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
- Per-agent adapters for the hook each agent actually exposes.
- Safe passthrough for commands, code, confirmations, and already-prepared prompts.
- No network calls from Phrasix itself, no execution of the request, no global config changes.

Out of scope:

- Executing the compiled task or hosting models.
- Guaranteeing planner model quality or provider compatibility.
- Hosting or replacing an agent.
- Per-prompt confirmation UI inside OpenCode/Kilo sessions (not verified).
- Coordinating multiple agents' edits or conversations.
- Automatic Freebuff interception (no verified hook).
- Per-agent config overrides or team policy sync.

## Future uses and scaling

These are possible extensions, not implemented features:

- **Per-prompt confirmation inside agent TUIs** if a stable, verified rejection/approval hook is available.
- **More adapters** for agents that expose a prompt hook, using the same `applyLayer()` core.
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
- Freebuff remains manual until it exposes a supported hook.
- The compiler is deterministic and offline; planning quality depends on the configured planner model.
