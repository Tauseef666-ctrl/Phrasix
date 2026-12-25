PHRASIX — MASTER IMPLEMENTATION CONTRACT

PROJECT IDENTITY

Working name: Phrasix

Product category: Open-source natural-language prompt engineering utility.

Tagline: Say it simply. Build it clearly.

License: Apache-2.0.

Repository: phrasix (provisional; confirm namespace availability).

Primary language: TypeScript.

Runtime: Node.js.

Package manager: npm initially; pnpm may be introduced if justified.

Primary interface: CLI.

Primary integration: Standard Agent Skills, initially tested with OpenCode.

Additional compatibility targets: Freebuff and Kilo Code.

Supported environments: Android Termux, Linux, Windows and macOS.

1. PRODUCT PURPOSE

Build a lightweight, reusable tool that converts ordinary human language into well-engineered instructions for existing AI systems.

This product is NOT an AI coding agent.

It does not build websites, edit repositories, execute shell commands, host AI models or replace existing AI assistants.

The AI system receiving the generated prompt performs the actual task.

Phrasix exists to make that AI understand the user's intention more accurately.

The core experience:

Human idea → Intent understanding → Requirement extraction → Technical enrichment → Prompt compilation → AI-ready output.

Keep the product focused on this purpose.

2. ARCHITECTURAL PRINCIPLE

One shared prompt intelligence core.

Multiple interfaces and integrations.

The core must work independently of any specific AI agent or model provider.

The standalone CLI must be useful without an API key.

The Agent Skill must be capable of using the existing host agent's model instead of requiring a separate paid model API.

Do not create a separate AI agent.

3. INITIAL FUNCTIONALITY

Implement:

- Natural-language input.
- Domain detection.
- Intent extraction.
- Requirement identification.
- Technical terminology enrichment.
- Ambiguity detection.
- Smart clarification.
- Prompt enhancement.
- Structured prompt compilation.
- Quality validation.
- Markdown export.
- JSON export.
- File input and output.
- CLI configuration.

Support three output levels:

QUICK:
A concise, clear and improved instruction.

STANDARD:
A detailed, organized and technically relevant prompt.

ADVANCED:
An execution-ready specification with requirements, implementation steps, constraints, edge cases and acceptance criteria.

Do not increase prompt length without adding useful information.

4. INITIAL DOMAINS

Implement the following profiles:

- Software engineering.
- Website development.
- Frontend development.
- Backend and API development.
- Application development.
- UI/UX design.
- Animation.
- Motion design.
- 3D development.
- Image generation.
- Video generation.

Support a general-purpose fallback for requests outside these categories.

Each domain should define terminology, useful requirements, relevant constraints and quality criteria.

Make domain registration extensible.

Do not hardcode all domain behavior into one enormous compiler file.

5. PROMPT ENGINEERING PIPELINE

Implement the following stages:

1. Receive the user's original input.
2. Preserve its original intent.
3. Identify the requested outcome.
4. Detect the domain.
5. Extract explicit requirements.
6. Identify missing information.
7. Distinguish facts from assumptions.
8. Enrich technical details when relevant.
9. Organize the requirements.
10. Generate the selected prompt level.
11. Validate the result.
12. Produce the final output.

Ask clarification questions only when missing information materially affects the result.

Avoid unnecessary interrogation.

Never invent a specific framework, technology, feature or design preference and present it as a user requirement.

Label optional recommendations and assumptions clearly.

6. CLI

Create an intuitive cross-platform CLI.

Provisional command:

phrasix

Required examples:

phrasix --help

phrasix --version

phrasix compile "Build a portfolio website"

phrasix compile "Create a cinematic animation" --domain animation

phrasix compile "Build an application" --level advanced

phrasix compile "Create a dashboard" --format json

phrasix compile --input idea.md --output prompt.md

phrasix domains

phrasix config

phrasix doctor

Support:

- Interactive input.
- Non-interactive input.
- Standard input piping.
- Markdown output.
- JSON output.
- File import/export.
- Useful error messages.
- Predictable exit codes.

Keep commands simple.

7. AGENT SKILL INTEGRATION

Create a reusable Agent Skills package.

Initial location:

integrations/agent-skills/phrasix/SKILL.md

The skill must explain:

- When prompt compilation is appropriate.
- How to understand ordinary language.
- How to classify domains.
- How to extract requirements.
- How to identify missing details.
- How to use technical terminology.
- How to preserve original intent.
- How to produce concise, structured prompts.
- How to validate the final output.

Support explicit invocation and configurable automatic suggestions.

The skill must not make the host agent execute the task automatically when the user only requested prompt generation.

Test the standard skill with OpenCode first.

Then test compatibility with Freebuff and Kilo Code.

Create agent-specific adapters only when the shared skill format is insufficient.

Do not claim compatibility without testing.

8. CROSS-PLATFORM SUPPORT

Treat the following as first-class targets:

Android Termux:

- Pure JavaScript/TypeScript runtime.
- No mandatory native binaries.
- Portable file handling.
- Terminal-friendly output.
- Lightweight dependencies.

Linux:

- Bash and Zsh.
- Standard Node.js installation.
- Compatible with major Linux distributions.

Windows:

- PowerShell.
- Windows Terminal.
- Native Node.js.
- Avoid Unix-only assumptions.

macOS:

- Standard Node.js CLI behavior.

Keep platform-specific functionality isolated.

Test actual installations, not just TypeScript compilation.

9. TECHNICAL REQUIREMENTS

Use:

- TypeScript.
- Node.js.
- Commander or an equivalent lightweight CLI framework.
- Zod for runtime validation.
- Vitest for testing.
- ESLint and Prettier.
- npm package distribution.

Prefer stable dependencies.

Avoid unnecessary frameworks.

Avoid requiring:

- PostgreSQL.
- Docker.
- Authentication.
- A cloud backend.
- Paid API keys.
- Native model runtimes.

The first release must operate locally.

10. PRIVACY

All local prompt processing should remain local unless the user explicitly chooses an external AI integration.

Never silently transmit project context.

Never store API credentials in plain project files.

Do not execute generated instructions or shell commands.

Treat imported content as untrusted.

Document all data-handling behavior.

11. TESTING

Test:

- Ordinary short requests.
- Long descriptions.
- Incomplete requests.
- Ambiguous requests.
- Contradictory requirements.
- Multiple domains.
- Non-English input where supported.
- Markdown formatting.
- JSON validity.
- File handling.
- Standard input.
- CLI errors.
- Termux compatibility.
- Linux compatibility.
- Windows compatibility.
- Agent Skill behavior.

Maintain representative input/output fixtures.

Ensure the original intent survives compilation.

12. DOCUMENTATION

Create:

README.md
INSTALLATION.md
CLI.md
USAGE.md
PROMPT_ENGINE.md
DOMAINS.md
AGENT_INTEGRATION.md
TERMUX.md
WINDOWS.md
LINUX.md
CONTRIBUTING.md
SECURITY.md
ROADMAP.md
CHANGELOG.md

Clearly distinguish supported, experimental and planned functionality.

Include real CLI examples and integration screenshots.

Do not document features that are not implemented.

13. OPEN-SOURCE STANDARDS

Use Apache-2.0.

Include:

- LICENSE.
- CONTRIBUTING.md.
- CODE_OF_CONDUCT.md.
- SECURITY.md.
- Issue templates.
- Pull request template.
- GitHub Actions.
- Automated tests.
- Linting.
- Type checking.
- Release workflow.
- Semantic versioning.
- Conventional Commits.

Allow community contributions for new domains, skills, templates and agent adapters.

14. IMPLEMENTATION PHASES

PHASE 0:
Inspect the repository, verify project identity and establish architecture.

PHASE 1:
Build the core compiler, schemas, domain profiles and validation.

PHASE 2:
Build the CLI and file export.

PHASE 3:
Create the reusable Agent Skill and test with OpenCode.

PHASE 4:
Verify Freebuff and Kilo compatibility.

PHASE 5:
Test Android Termux, Linux and Windows.

PHASE 6:
Polish documentation, fix bugs and prepare the public release.

WEB APPLICATION:
Do not build it during the initial MVP. Preserve the architecture so it can use the same core later.

15. STRICT DEVELOPMENT RULES

Inspect the repository before changing anything.

Preserve existing working functionality.

Do not create unnecessary packages.

Do not create placeholder features.

Do not generate enormous documentation before implementing the core.

Do not add an AI backend unnecessarily.

Do not introduce dependencies that prevent Termux compatibility.

Do not assume all agents share identical integration behavior.

Test every meaningful feature.

Never fabricate successful tests.

Keep the repository buildable.

Maintain a clear changelog.

Do not leave redundant temporary TODO files.

Do not overwrite user configuration without permission.

16. DEFINITION OF DONE — FIRST PUBLIC RELEASE

The first release is complete when:

- A user can enter an ordinary sentence.
- The tool can identify the requested task.
- The tool can generate a technically useful prompt.
- The prompt preserves the user's intention.
- Multiple domains work.
- Three compilation levels work.
- Markdown and JSON export work.
- CLI operation works without paid API access.
- Agent Skill integration works in OpenCode.
- Freebuff and Kilo compatibility have been tested and documented.
- Linux, Windows and Termux have been tested.
- Documentation is accurate.
- Automated tests pass.
- Apache-2.0 licensing and contribution policies exist.
- The npm package and GitHub release are ready.

17. FIRST ACTION

Inspect the actual repository.

Report its current state and missing requirements.

Verify the product name and package namespace before final publication.

Create a practical implementation plan.

Begin Phase 0 and Phase 1.

Do not spend the entire session planning.

Build working functionality incrementally.

PRODUCT PRINCIPLE:

Simple human words in.

Clear, accurate, technically engineered prompts out.

The existing AI does the actual work.