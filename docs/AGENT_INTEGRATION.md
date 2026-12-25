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

OpenCode discovers the skill as ID `phrasix` from `integrations/agent-skills/phrasix/SKILL.md`. The skill was loaded successfully via the `skill` tool with ID `phrasix`. An actual invocation test compiled a portfolio-website request into a structured prompt only, without creating or modifying files.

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

## Freebuff and Kilo Code — UNVERIFIED

Compatibility targets only. Their current skill-loading behavior has not been tested in this repository. Do not assume compatibility until validated against a documented version. If a tool cannot load the portable skill, the standalone CLI workflow still works.

## Other agents

Claude Code and Qwen Code are not tested. The Agent Skills convention is portable, but compatibility claims require real validation.
