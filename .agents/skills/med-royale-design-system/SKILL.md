---
name: med-royale-design-system
description: Design system, color tokens, typography, Light/Dark themes, Arabic RTL/LTR rules, and MathJax guidelines for Med Royale UI.
---

# Med Royale Design System

## 1. Visual Direction
Med Royale uses a refined **Editorial Academic / Medical Journal** aesthetic (warm archival paper surfaces, crisp ink typography, high-contrast academic accents) that supports both **Light** and **Dark** themes seamlessly.

## 2. Design Tokens (`src/styles/globals.css`)
Always use CSS variables or Tailwind theme tokens — **never hardcode hex colors** that break Dark Mode.

| Token | Light | Dark (`[data-theme="dark"]`) | Usage |
|---|---|---|---|
| `--paper` | `#F4F1EA` | `#14120E` | Primary page canvas |
| `--paper-2` | `#EDE8DB` | `#1C1A14` | Elevated cards / panels |
| `--paper-3` | `#E4DDCC` | `#26231B` | Hover surfaces / subtle fills |
| `--ink` | `#1A1A1A` | `#F4F1EA` | Primary text & strong borders |
| `--ink-2` | `#3B3B38` | `#D6D1C2` | Secondary body text |
| `--ink-3` | `#6F6C63` | `#9E9B90` | Muted labels & metadata |
| `--ink-4` | `#9E9B90` | `#6F6C63` | Subtle captions / placeholders |
| `--rule` | `#C9C2B1` | `#3A362C` | Hairline dividers & card borders |
| `--rule-strong` | `#1A1A1A` | `#F4F1EA` | Editorial rules & active borders |

### Semantic & Choice Accents
- `--burgundy` (`#9C3B2E`) / `--choice-a` — Primary accent & Choice A
- `--navy` (`#2D3E5C`) / `--choice-b` — Secondary accent & Choice B
- `--gold` (`#B08944`) / `--choice-c` — Highlights, medals, Choice C
- `--success` (`#3C6E47`) / `--choice-d` — Correct answer, online status, Choice D
- `--alert` (`#B5432C`) — Errors, wrong answers, destructive actions

## 3. Typography
- `--serif` (`Fraunces`, Georgia, serif) — Display headlines & editorial titles
- `--sans` (`Inter Tight`, system-ui, sans-serif) — English UI & medical stems
- `--arabic` (`IBM Plex Sans Arabic`, sans-serif) — Arabic UI & labels (`.ar` class)
- `--mono` (`JetBrains Mono`, monospace) — Room codes, timers, scores, folio labels

## 4. Arabic RTL + English Medical Content Rules
- Player-facing pages use `dir="rtl"` at the root container.
- Medical questions and choices respect `force_rtl`:
  - `force_rtl: true` → `dir="rtl"` (forced Arabic right-to-left)
  - `force_rtl: false` → `dir="auto"` (Arabic renders RTL, English stems stay LTR)
- Always render question text and choices through `<MathText />` so LaTeX formulas (`$...$`) work properly.

## 5. Layout & Interaction Principles
- Global overlays already exist in `App.jsx`: `ThemeToggle`, `FullscreenButton` (bottom-right), `SoundPreviewModal`. Keep bottom-right corner clear of critical CTA buttons.
- Use `min-h-[100svh]` (not `100vh`) so mobile browsers with dynamic address bars do not clip content.
- Minimum touch target size on mobile/tablet: `44px × 44px`.
