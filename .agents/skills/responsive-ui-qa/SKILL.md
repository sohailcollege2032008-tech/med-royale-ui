---
name: responsive-ui-qa
description: Multi-device QA protocol covering Desktop (1440x900), Tablet (768x1024), Mobile (390x844), Light/Dark mode, RTL/LTR, and visual screenshot verification.
---

# Responsive UI QA Protocol

Run this protocol after every UI change before declaring work complete.

## 1. Automated Gate (Required)
```bash
npm run test:unit
npm run build
npm run test:ui
```
This runs Playwright across all 3 device projects:
- **Desktop**: `1440×900`
- **Tablet**: `768×1024` (touch)
- **Mobile**: `390×844` (touch, mobile)

## 2. Visual Screenshot Audit
Generate clean full-page screenshots for every screen across all 3 viewports:
```bash
npm run screenshots
```
Inspect the generated PNGs under `test-results/screenshots/{desktop,tablet,mobile}/` for every screen you modified.

## 3. Manual / Visual Checklist
Check each modified screen on all 3 viewports:
1. **No horizontal overflow**: Nothing clips or pushes `scrollWidth > clientWidth`.
2. **Typography & hierarchy**: Arabic (`IBM Plex Sans Arabic`) and English (`Inter Tight` / `Fraunces`) align cleanly; no awkward mid-word wraps.
3. **Dark mode parity**: Toggle dark mode (`[data-theme="dark"]`) and verify contrast on every surface, border, badge, and input.
4. **Interactive states**: Test `playing`, `revealing`, `paused`, `finished`, and empty/loading states using the Sandbox Dock or query params.
5. **Touch ergonomics**: On Mobile & Tablet, primary buttons and MCQ choices are easy to tap (`>= 44px` height) and never overlap `FullscreenButton` or `ThemeToggle`.
