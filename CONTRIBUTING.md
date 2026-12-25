# Contributing to Med Royale UI

1. Create a feature branch from `main`:
   ```bash
   git checkout -b ui/your-feature-name
   ```
2. Run `npm run dev` and use the **UI Sandbox Dock** (bottom-left) to inspect every affected screen and state.
3. Keep changes inside `src/pages/`, `src/components/`, `src/styles/`, `src/index.css`, `src/App.css`, and `public/`.
   - Do **not** change API signatures in `src/services/` or `src/repositories/`.
   - Do **not** import `src/sandbox/` inside pages or components.
4. Run all checks before opening a PR:
   ```bash
   npm run test:all
   ```
5. Open a Pull Request — GitHub Actions CI will automatically build and run Playwright across **Desktop**, **Tablet**, and **Mobile**, and attach screenshots of every screen to the PR run.
