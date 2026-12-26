# Agent Integration

Phrasix ships **one portable Agent Skill** rather than separate copies per agent.

Location:

```text
integrations/agent-skills/phrasix/SKILL.md
```

The skill explains when to compile a prompt, how to preserve intent, how to classify domains, how to separate facts from assumptions/suggestions, when clarification is justified, and how to return the compiled prompt without executing the described task.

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

To use it in another project, either:

- Add the skill source to that project's `opencode.json` `skills` array.
- Copy or symlink `integrations/agent-skills/phrasix` into a discovered location such as `.opencode/skills/phrasix`, `~/.agents/skills/phrasix`, or `~/.config/opencode/skills/phrasix`.

Example request:

```text
Compile this with Phrasix: "Build a portfolio website with a contact form using React."
```

Expected behavior: return the compiled prompt only; do not create project files or execute the described task.

## Standalone fallback

If an agent cannot load the skill, run the CLI and paste the output:

```sh
phrasix compile "<request>" --level standard --format markdown
```

## Kilo Code — VERIFIED

Verified with `kilo 7.8.40`, `kilocode 7.10.0` (`@kilocode/cli` 7.10.0), and Windows CI using `@kilocode/cli@7.10.0`.

- In this repository, `kilo debug skill` and `kilocode debug skill` list `phrasix` from `integrations/agent-skills/phrasix/SKILL.md`, using the existing legacy `opencode.json` `skills` path. Windows CI also listed the skill from the Windows repository path.
- Isolated test repositories confirmed discovery from `.kilo/skills/phrasix/SKILL.md`, `.agents/skills/phrasix/SKILL.md`, and `.claude/skills/phrasix/SKILL.md`. When multiple copies existed, `.kilo/skills` took precedence.
- Project-level entries can be reported with `trusted: false` in clean temporary repos. Kilo's trust flag gates embedded shell commands (`!` syntax), not skill loading; the Phrasix `SKILL.md` contains no embedded shell commands.
- To use the skill in a Kilo Code project, copy `integrations/agent-skills/phrasix` to `.kilo/skills/phrasix` or keep a legacy `opencode.json` `skills` path as this repository does.

## Freebuff — PARTIALLY VERIFIED

Verified with the real `freebuff 0.2.39` binary.

- The `/import` setup scanner parsed a directory copy of the skill at `~/.claude/skills/phrasix` and listed it as `1. phrasix · Skill · Your account`.
- Loader inspection in the binary confirms it scans project `.claude/skills` and `.agents/skills` plus home skill paths.
- Symlinked skill files were listed as `Unavailable` ("This file is unreadable, linked, too large, or has an unsupported format."); use a real copy of the skill directory rather than a symlink.
- Full in-session skill invocation was not tested because Freebuff requires a logged-in account. Do not claim end-to-end Freebuff invocation compatibility yet.

## Other agents

Claude Code and Qwen Code are not tested. The Agent Skills convention is portable, but compatibility claims require real validation.
