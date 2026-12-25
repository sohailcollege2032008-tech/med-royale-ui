# CLAUDE.md

Read [AGENTS.md](./AGENTS.md) first — it is the single source of truth for this frontend-only UI collaboration workspace.

Quick rules:
- Run `npm run dev` to preview all 25 screens using the built-in local Sandbox (no backend or `.env` needed).
- Load skills from `.agents/skills/` (`med-royale-design-system`, `ui-screen-explorer`, `responsive-ui-qa`, `safe-ui-contribution`).
- Edit UI in `src/pages/`, `src/components/`, `src/styles/`, and `public/` only. Do not break `src/services/` or `src/repositories/` contracts.
- Always run `npm run test:unit && npm run build && npm run test:ui` (Desktop + Tablet + Mobile) before finishing.
