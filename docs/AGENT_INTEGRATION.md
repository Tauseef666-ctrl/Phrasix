# Agent Integration

Phrasix ships **one portable Agent Skill** plus optional **project-local prompt-layer plugins** for agents that expose a prompt hook.

- Portable skill: `integrations/agent-skills/phrasix/SKILL.md`
- OpenCode plugin: `integrations/opencode/phrasix-layer.ts`
- Kilo Code plugin: `integrations/kilo/phrasix-layer.ts`
- Layer workflow, scope, and scaling notes: [`LAYER.md`](LAYER.md)

The skill explains when to compile a prompt, how to preserve intent, how to classify domains, how to separate facts from assumptions/suggestions, when clarification is justified, and how to return the compiled prompt without executing the described task.

## Automatic prompt layer

The optional layer prepares eligible user prompts before the agent sees them. It is shared per project through `.phrasix/layer.json` and is off by default:

```sh
phrasix layer install
phrasix layer ask
phrasix launch opencode "Build a portfolio website"
phrasix layer status
phrasix layer level simple
phrasix layer level standard
phrasix layer level advanced
phrasix layer enhance on
phrasix layer team on
phrasix layer team off
phrasix layer on
phrasix layer off
```

Modes:

- `off` — original request passes through.
- `ask` — in-session hooks pass through unchanged; `phrasix launch` shows a preview and asks whether to use the enhanced prompt, deterministic prompt, original request, or cancel.
- `on` — eligible prompts are compiled automatically in plugins and launches.

`layer install` copies the OpenCode plugin, Kilo plugin, and portable skill into the project. The project must be able to resolve `phrasix/layer` (for example, `npm link phrasix` in the project after `npm link` in the Phrasix checkout). It does not modify global agent configuration.

The layer level is set per project with `layer level simple|standard|advanced` (`simple` is stored as `quick`). The optional planner enhancement (`layer enhance on` or `launch --enhance`) runs the configured OpenCode/Kilo CLI in plan mode, validates bounded output, and falls back to the deterministic prompt on failure. The OpenCode planner path was verified end-to-end with a real free model in an isolated temporary environment. Full model-provider plugin sessions and Kilo planner enhancement validation are planned for the next validation phase.

The optional team plan addon (`--team` or `layer team on`) appends an orchestrator protocol, role charters, dependency task graph, non-overlapping file ownership, shared-file integration ownership, handoff contract, engineering specification, and definition of done. `phrasix device` supplies a safe allowlisted local capability profile; `--report` merges a validated CLI-AI report with source/confidence and removes/rejects personal, environment, and credential data. Without a profile the plan assumes sequential execution.

### Team plan execution in agents

The team plan is a prompt and protocol, not an agent runtime. Phrasix never spawns subagents or enforces concurrency or file ownership at runtime.

- Use host-native subagent/task tools only when the receiving host actually exposes and supports them. If it does not, execute the role prompts sequentially in one session or hand them off manually, retaining one handoff record per role.
- Keep orchestrator shared-file integration separate from subagent writes, and require every handoff to include observed commands/results and unverified items.
- Device limits and parallel-agent caps are advisory instructions to the host. Do not claim isolated subagents or parallel execution that was not observed.
- OpenCode and Kilo receive the compiled team prompt through the existing prompt hooks like any other compiled prompt. Freebuff remains manual/skill-based.
- Deterministic team plans, ownership validation, device profiles, and prompt delivery are verified locally and in CI. Real-model team-plan execution and host-native subagent dispatch are planned for the next validation phase.

See [`LAYER.md`](LAYER.md) for setup, modes, enhancement, team planning, device profiles, skip rules, verification details, and the side-by-side workflow.

## OpenCode — VERIFIED

Verified with OpenCode **v2.5.1** in this repository.

This repository includes `opencode.json`:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "skills": ["./integrations/agent-skills"]
}
```

OpenCode discovers the skill as ID `phrasix` from `integrations/agent-skills/phrasix/SKILL.md`. The skill was loaded successfully via the `skill` tool with ID `phrasix`. An actual invocation test compiled a portfolio-website request into a structured prompt only, without creating or modifying files. This was verified on Linux; Windows skill loading is covered by Kilo Code in CI, not OpenCode directly.

To use the skill in another project, either:

- Add the skill source to that project's `opencode.json` `skills` array.
- Copy or symlink `integrations/agent-skills/phrasix` into a discovered location such as `.opencode/skills/phrasix`, `~/.agents/skills/phrasix`, or `~/.config/opencode/skills/phrasix`.

Example request:

```text
Compile this with Phrasix: "Build a portfolio website with a contact form using React."
```

Expected behavior: return the compiled prompt only; do not create project files or execute the described task.

### OpenCode automatic layer — VERIFIED

In `ask` mode the plugin passes the prompt through unchanged; per-prompt OpenCode TUI confirmation is not implemented or verified. Use `phrasix launch opencode` for preview/confirmation or `phrasix layer on` for automatic rewriting.

The OpenCode V2 server plugin uses the `prompt` session hook:

```ts
await ctx.session.hook('prompt', async (event) => {
  const result = await applyLayer(event.prompt.text, ctx.location.directory);
  if (result.action === 'compiled') {
    event.prompt.text = result.text;
  }
});
```

Verified with OpenCode **v2.5.1** in an isolated project using the real installed plugin:

- `phrasix layer install` copied `.opencode/plugins/phrasix-layer.ts`; `phrasix layer on` enabled the shared config.
- `opencode run --standalone --model no/such "Build a portfolio website"` persisted the compiled Markdown prompt in the session export.
- `phrasix layer off` followed by the same command persisted the original request unchanged.
- The hook and persisted compiled prompt were verified. Full model-provider sessions are scheduled for the next validation phase.

## Standalone fallback

If an agent cannot load the skill or plugin, run the CLI and paste the output:

```sh
phrasix compile "<request>" --level standard --format markdown
phrasix compile "<larger request>" --level advanced --team --format markdown
```

## Kilo Code — VERIFIED

Verified with `kilo 7.8.40`, `kilocode 7.10.0` (`@kilocode/cli` 7.10.0), and Windows CI using `@kilocode/cli@7.10.0`.

- In this repository, `kilo debug skill` and `kilocode debug skill` list `phrasix` from `integrations/agent-skills/phrasix/SKILL.md`, using the existing legacy `opencode.json` `skills` path. Windows CI also listed the skill from the Windows repository path.
- Isolated test repositories confirmed discovery from `.kilo/skills/phrasix/SKILL.md`, `.agents/skills/phrasix/SKILL.md`, and `.claude/skills/phrasix/SKILL.md`. When multiple copies existed, `.kilo/skills` took precedence.
- Project-level entries can be reported with `trusted: false` in clean temporary repos. Kilo's trust flag gates embedded shell commands (`!` syntax), not skill loading; the Phrasix `SKILL.md` contains no embedded shell commands.
- To use the skill in a Kilo Code project, copy `integrations/agent-skills/phrasix` to `.kilo/skills/phrasix` or keep a legacy `opencode.json` `skills` path as this repository does.

### Kilo Code automatic layer — VERIFIED

In `ask` mode the plugin passes the prompt through unchanged; Kilo has no verified confirmation hook. Use `phrasix launch kilo` for preview/confirmation or `phrasix layer on` for automatic rewriting.

The Kilo plugin uses the `chat.message` hook and rewrites the first non-synthetic text part:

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

Verified with `kilo` **7.8.40** and `kilocode` **7.10.0** in an isolated project using the real installed plugin:

- `phrasix layer install` copied `.kilo/plugin/phrasix-layer.ts`; `phrasix layer on` enabled the shared config.
- `kilo run --model no/such -- "Build a portfolio website"` and the same `kilocode run` command persisted the compiled Markdown prompt in the session export.
- `phrasix layer off` followed by the same command persisted the original request unchanged.
- `KILO_DISABLE_MODELS_FETCH=1` was used to avoid a network models fetch during the test.
- The hook and persisted compiled prompt were verified. Full model-provider sessions are scheduled for the next validation phase.

## Freebuff — SKILL DISCOVERY VERIFIED

Verified with the real `freebuff 0.2.39` binary.

- The `/import` setup scanner parsed a directory copy of the skill at `~/.claude/skills/phrasix` and listed it as `1. phrasix · Skill · Your account`.
- Loader inspection in the binary confirms it scans project `.claude/skills` and `.agents/skills` plus home skill paths.
- Symlinked skill files were listed as `Unavailable` ("This file is unreadable, linked, too large, or has an unsupported format."); use a real copy of the skill directory rather than a symlink.
- `phrasix layer install` copies the skill to `.agents/skills/phrasix/SKILL.md` as a real file.
- Freebuff 0.2.39 does not expose a prompt hook or initial-prompt flag, so the automatic layer cannot intercept Freebuff prompts. `phrasix launch freebuff` exits with a clear explanation and the compiled prompt can be pasted manually or delegated to the installed skill.
- Freebuff 0.2.39 import/scan skill discovery is verified. Full in-session skill invocation is scheduled for the next validation phase with a logged-in account.

## Other agents

Claude Code and Qwen Code compatibility validation is planned for a future phase. The Agent Skills convention is portable and the skill is available at `integrations/agent-skills/phrasix/SKILL.md`.
