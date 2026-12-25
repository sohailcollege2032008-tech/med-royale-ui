---
name: safe-ui-contribution
description: Guardrails that ensure UI changes in med-royale-ui merge cleanly into the production med-royale repository without breaking backend API contracts.
---

# Safe UI Contribution Rules

Everything you build in `med-royale-ui` will be synced into the production `med-royale` repository where a real backend serves `/v1/*` APIs and Realtime events.

## 1. Never Break Service/Repository Contracts
- Call existing methods in `src/services/*` (`gameService`, `roomService`, `duelService`, `tournamentService`, `authService`, `storageService`, `ownerAnalyticsService`) and `src/repositories/*` (`deckRepository`, `profileRepository`, `ownerRepository`).
- Do **not** rename, remove, or change the argument shapes of those functions.
- Do **not** import anything from `src/sandbox/` inside `src/pages/` or `src/components/`.

## 2. Keep Security & Privacy Boundaries Intact
- Never render raw HTML with `dangerouslySetInnerHTML` for untrusted user text.
- Keep `ProtectedRoute` wrappers intact in `src/App.jsx`.
- Never add backend keys, external tracking scripts, or hardcoded production URLs.

## 3. Keep Diffs Focused & Mergeable
- Prefer modular components under `src/components/` over giant inline blocks.
- Keep `src/styles/globals.css` design tokens backwards-compatible so untouched screens continue to look cohesive.
- Always run `npm run test:unit` (which includes the boundary guard test) before pushing.
