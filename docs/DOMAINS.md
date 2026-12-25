# Domains

Phrasix ships 11 focused domain profiles plus a General Purpose fallback. Use `phrasix domains` to list them.

| ID            | Label                       | Scope                                                      |
| ------------- | --------------------------- | ---------------------------------------------------------- |
| `software`    | Software Engineering        | Code, architecture, debugging, refactoring, tests          |
| `web`         | Website Development         | Websites, landing pages, portfolios, hosting               |
| `frontend`    | Frontend Development        | Browser UI, components, state, styling, frameworks         |
| `backend`     | Backend and API Development | APIs, services, databases, auth, validation                |
| `application` | Application Development     | Mobile, desktop, CLI, cross-platform apps                  |
| `design`      | UI/UX and Visual Design     | User flows, wireframes, design systems, layouts            |
| `animation`   | Animation                   | Animated scenes, timelines, keyframes, motion graphics     |
| `motion`      | Motion Design               | UI motion, micro-interactions, transitions, scroll effects |
| `3d`          | 3D Development              | 3D scenes, WebGL/WebGPU, shaders, models, lighting         |
| `image`       | Image Generation            | Subject, composition, style, exclusions, image format      |
| `video`       | Video Generation            | Scene, camera, pacing, continuity, audio, format           |
| `general`     | General Purpose             | Writing, planning, explanation, research, fallback         |

## Aliases

Useful aliases accepted by `--domain` and `config set domain`:

- `app` → `application`
- `website`, `web-development` → `web`
- `front-end`, `frontend-development` → `frontend`
- `back-end`, `api` → `backend`
- `ui`, `ux`, `ui-ux`, `ui/ux` → `design`
- `three`, `threejs`, `three.js`, `webgl`, `3d-development` → `3d`
- `image-generation` → `image`
- `video-generation` → `video`
- `motion-design` → `motion`
- `software-engineering` → `software`
- `general-purpose` → `general`

## What each profile provides

- Classification keywords
- Suggested role perspective
- Suggested requirements and constraints (always labeled inferred/optional)
- Suggested deliverables
- Conditional assumptions (only added when relevant details are missing)
- Focused clarification rules
- Advanced-level edge cases, acceptance criteria, and validation checks

## Adding a domain

1. Add the ID to `DOMAIN_IDS` in `src/domains/ids.ts`.
2. Create a profile module in `src/domains/` exporting a `DomainProfile`.
3. Register it in `src/domains/registry.ts` (and add aliases if needed).
4. Add representative classification and compilation tests in `tests/`.
5. Update this document and `docs/PROMPT_ENGINE.md` if behavior changes.

Keep domain files declarative; shared compilation logic belongs in `src/core/`, not inside a domain file.
