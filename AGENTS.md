# AGENTS.md — Med Royale UI Collaboration Workspace

Welcome! This repository is the **frontend-only UI/UX collaboration workspace** for **Med Royale** (Mashrou3 Dactoor — THE GAME), a competitive medical MCQ trivia platform for Al-Azhar medical students.

There is **no backend, no database, and no secrets** in this repo. An interactive in-browser **Mock Sandbox** (`src/sandbox/`) powers every single screen, role, live game state, 1v1 duel, tournament bracket, and analytics dashboard automatically when you run `npm run dev`.

---

## 1. Quick Start

```bash
npm install
npm run dev          # Opens live UI with the interactive Sandbox Dock (bottom-left)
```

Before opening a Pull Request, run the full verification suite:

```bash
npm run test:unit    # Boundary guards + utility tests
npm run build        # Production Vite bundle check
npm run test:ui      # Playwright suite across Desktop (1440x900), Tablet (768x1024), Mobile (390x844)
```

To capture screenshots of all 27 screen states across all 3 devices:

```bash
npm run screenshots  # Saved to test-results/screenshots/{desktop,tablet,mobile}/
```

---

## 2. What You Can Edit vs. What to Keep Stable

Because UI changes from this repo are merged back into the main production codebase, follow this boundary strictly:

### Safe to redesign & improve freely
- `src/pages/**` — All 25 pages (Landing, Player, Duel, Host, Tournament, Owner)
- `src/components/**` — All UI components, modals, cards, bracket visuals
- `src/styles/**`, `src/index.css`, `src/App.css`, `tailwind.config.js` — Design tokens, typography, animations, themes
- `public/**` — Static icons, illustrations, sound assets
- `index.html` — Fonts & page shell metadata

### Do NOT break or rewrite contracts here
- `src/services/*` — Keep function names, parameters, and return shapes unchanged
- `src/repositories/*` — Keep repository signatures unchanged
- `src/stores/authStore.js` — Keep `{ session, profile, loading, initialized, error }` contract
- `src/sandbox/*` — Only extend mock data if you need a new UI state; do not make production pages import `src/sandbox/` directly!

---

## 3. Built-in Agent Skills (`.agents/skills/`)

Load the relevant skill before working on a task:

| Skill | Path | When to use |
|---|---|---|
| **Design System** | `.agents/skills/med-royale-design-system/SKILL.md` | Colors, fonts, dark mode, RTL/LTR, MathJax, editorial aesthetic |
| **Screen Explorer** | `.agents/skills/ui-screen-explorer/SKILL.md` | Finding which file owns which screen + sandbox URL params |
| **Responsive UI QA** | `.agents/skills/responsive-ui-qa/SKILL.md` | Testing Desktop, Tablet, Mobile, Dark mode, RTL, screenshots |
| **Safe UI Contribution** | `.agents/skills/safe-ui-contribution/SKILL.md` | Keeping backend contracts intact for clean upstream merge |

---

## 4. Interactive Sandbox Controls

- **Floating Sandbox Dock** (bottom-left): Switch roles (`owner`, `host`, `player`, `guest`), live game states (`lobby`, `countdown`, `playing`, `revealing`, `paused`, `finished`), tournament states (`registration`, `ffa`, `bracket`, `break`, `finished`), and jump to any of the 25 routes.
- **URL query overrides** (great for testing & screenshots):
  - `?role=player|host|owner|guest`
  - `?gameStatus=lobby|countdown|playing|revealing|finished`
  - `?tournamentStatus=registration|ffa|bracket|break|finished`
  - `?clean=1` — hides the Sandbox Dock for clean screenshots

---

## 5. Non-Negotiable Quality Bar

1. **Responsive everywhere**: Every edited screen must look intentional on **Desktop (1440×900)**, **Tablet (768×1024)**, and **Mobile (390×844)** with zero horizontal overflow.
2. **Light + Dark theme**: Always use CSS variables (`var(--paper)`, `var(--ink)`, `var(--rule)`, etc.) or Tailwind theme tokens — never hardcode light-only or dark-only colors that break the other theme.
3. **Arabic RTL + Mixed English Medical Terms**: Player UI is Arabic RTL (`dir="rtl"`), while medical questions can be English (`dir="auto"` when `force_rtl: false`) or Arabic (`dir="rtl"` when `force_rtl: true`). Preserve `MathText` and `force_rtl` handling.
4. **Zero console/runtime errors**: All Playwright tests must pass cleanly before submitting a PR.
