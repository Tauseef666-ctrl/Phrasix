# Automatic Agent Layer

Status: **implemented and verified for OpenCode and Kilo Code; Freebuff has no verified prompt hook.**

The optional layer turns ordinary requests into compiled prompts before they reach a coding agent. It is opt-in per project and shared by every agent that uses the same project folder.

## How it works

1. `phrasix layer install` copies the OpenCode plugin, Kilo plugin, and portable skill into the project.
2. `phrasix layer on` writes `.phrasix/layer.json` with `enabled: true`.
3. When you send a prompt in OpenCode or Kilo, the plugin calls `applyLayer()` from `phrasix/layer`.
4. Eligible requests are replaced with the compiled Markdown prompt. Skipped requests pass through unchanged.
5. `phrasix layer off` disables the layer for every agent in the project.

The layer never executes the request. It only rewrites the prompt text. It returns the same Markdown prompt as `phrasix compile`; CLI warnings and clarification questions are not injected into the prompt.

## Setup

The plugins import `phrasix/layer`, so the project must be able to resolve the `phrasix` package. From a local checkout:

```sh
# once, in the Phrasix checkout
npm link

# in the project that will use the layer
npm link phrasix
phrasix layer install
phrasix layer on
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
  "enabled": true,
  "level": "standard",
  "domain": "web"
}
```

- `enabled` — required boolean; defaults to `false` when no file exists.
- `level` — `quick`, `standard`, or `advanced`; defaults to `standard`.
- `domain` — optional domain ID override; omit for automatic classification.

Commands:

```sh
phrasix layer on
phrasix layer off
phrasix layer status
phrasix layer install
phrasix layer install --force
```

`layer on` and `layer off` preserve `level` and `domain`. Edit `.phrasix/layer.json` directly to change them.

## Skip rules

The layer passes the original text through unchanged when:

- the layer is disabled or the config is invalid;
- the input is empty;
- the input starts with `/` or `!` (slash commands and shell escapes);
- the input starts with `# Compiled Prompt` (already compiled, so it is not compiled twice);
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

Verified with OpenCode **v2.5.1** in an isolated project:

- `phrasix layer install` copied the plugin; `phrasix layer on` enabled the shared config.
- `opencode run --standalone --model no/such "Build a portfolio website"` persisted the compiled Markdown prompt in the session export.
- `phrasix layer off` followed by the same command persisted the original request unchanged.
- No model response was generated because the test used an unavailable model. The hook and persisted prompt were verified; full model execution was not.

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

Verified with `kilo` **7.8.40** and `kilocode` **7.10.0** in an isolated project:

- `phrasix layer install` copied the plugin; `phrasix layer on` enabled the shared config.
- `kilo run --model no/such -- "Build a portfolio website"` and the same `kilocode run` command persisted the compiled Markdown prompt in the session export.
- `phrasix layer off` followed by the same command persisted the original request unchanged.
- `KILO_DISABLE_MODELS_FETCH=1` was used to avoid a network models fetch during the test.
- No model response was generated because the test used an unavailable model. The hook and persisted prompt were verified; full model execution was not.

## Freebuff

Freebuff **0.2.39** has no verified prompt hook or initial-prompt flag. The layer cannot automatically rewrite Freebuff prompts.

Best-effort support:

- `phrasix layer install` copies the portable skill to `.agents/skills/phrasix/SKILL.md`, a location Freebuff scans. Freebuff requires a real copy, not a symlink.
- `phrasix launch freebuff "<request>"` explains the limitation and exits with code 2.
- Use `phrasix compile "<request>"` and paste the result into Freebuff, or ask Freebuff to use the `phrasix` skill.

Full in-session Freebuff skill invocation is still unverified because it requires a logged-in account.

## Launching agents with a compiled prompt

`phrasix launch` compiles the request with the shared layer and opens the agent with `--prompt`:

```sh
phrasix launch opencode "Build a portfolio website"
phrasix launch kilo "Build a portfolio website"
```

- If the layer is off, the original request is passed through and a passthrough note is written to stderr.
- If the layer is on, the compiled prompt is passed. The installed plugin sees `# Compiled Prompt` and skips recompilation.
- OpenCode and Kilo both support `--prompt` for their interactive interfaces.
- Freebuff is not supported by `launch` because it has no initial-prompt flag.

Argument wiring was verified with stub `opencode` and `kilo` executables that recorded their arguments. A real interactive TUI/model run was not performed.

## Side-by-side workflow

All agents share the same project folder and the same `.phrasix/layer.json` toggle:

```sh
# terminal 1
phrasix launch opencode "Build a portfolio website"

# terminal 2
phrasix launch kilo "Build a portfolio website"
```

Each agent gets its own session and its own copy of the same deterministic compiled prompt. Turning the layer off in one terminal affects the project config, so the next prompt in either agent passes through unchanged. The plugins do not share conversation state or coordinate edits; they only share the prompt layer.

## Scope

In scope:

- Local, deterministic prompt compilation before an agent sees the request.
- One shared project toggle for all supported agents.
- Per-agent adapters for the hook each agent actually exposes.
- Safe passthrough for commands, code, confirmations, and already-compiled prompts.
- No network calls, no execution of the request, no global config changes.

Out of scope:

- Executing the compiled task.
- Hosting models or replacing an agent.
- Coordinating multiple agents' edits or conversations.
- Automatic Freebuff interception (no verified hook).
- Per-agent config overrides or team policy sync.

## Future uses and scaling

These are possible extensions, not implemented features:

- **More adapters** for agents that expose a prompt hook, using the same `applyLayer()` core.
- **Per-agent overrides** in `.phrasix/layer.json` if one agent needs a different level or domain.
- **Monorepo inheritance** beyond the current nearest-parent config search, such as explicit shared presets.
- **Prompt policy checks in CI** using the same deterministic compiler and validator.
- **Local web UI integration** so a compiled prompt can be copied or handed to an agent from the browser.
- **Plugin distribution** through the npm package once the package name is confirmed, so projects can install `phrasix` and run `phrasix layer install` without `npm link`.

Scaling limits to keep in mind:

- The layer is per project folder, not a hosted service.
- Plugins run inside each agent process; a plugin failure can affect that agent's prompt handling, so the layer passes through on config or compile errors.
- Freebuff remains manual until it exposes a supported hook.
- The compiler is deterministic and offline; it does not learn from agent output or call a model.
