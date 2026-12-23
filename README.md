# Github-Profile-Studio

Config-driven GitHub Profile README studio. Edit `config.json`, preview your cards live, let GitHub Actions sync your live stats and generate unified light/dark SVG cards, and drop the generated snippet into your profile `README.md`.

## Quick Start

1. Install dependencies with Yarn:
   ```bash
   yarn install
   ```
2. Edit `config.json` with your profile details, theme preset, activity settings, tech stack, and featured projects.
3. Preview live in your browser (auto-reloads on `config.json` save):
   ```bash
   yarn preview
   ```
4. Build SVG cards and the Markdown snippet:
   ```bash
   # Sync with GitHub API (uses GITHUB_TOKEN if set, falls back to config.json)
   yarn build

   # Local build without network requests
   yarn build:offline
   ```
5. Copy the contents of `dist/README-SNIPPET.md` into your `<username>/<username>/README.md`.

## Theme Presets

Set `theme.preset` in `config.json` to any of the built-in light/dark pairs:
- `minimal` — GitHub-native clean light & dark surfaces
- `tokyo-night` — Tokyo Night Day & Storm/Night palette
- `catppuccin` — Catppuccin Latte & Mocha palette
- `terminal` — Monospace developer terminal look

## Automation (GitHub Actions)

- `.github/workflows/update-profile.yml` runs on `push` (`config.json` / `src/**`), daily at `00:00 UTC` (`09:00 KST`), and `workflow_dispatch`. It commits `dist/` only when SVG outputs change.
- `.github/workflows/ci.yml` runs `yarn typecheck`, `yarn test`, and `yarn build:offline` on PRs and pushes to `main`.

### Optional: Auto-update `<username>/<username>/README.md`

1. Add `<!-- GPS:START -->` and `<!-- GPS:END -->` markers to your `<username>/<username>/README.md`.
2. In this repository's **Settings → Secrets and variables → Actions**:
   - Add Secret `PROFILE_TOKEN` (a Personal Access Token with `repo` / `contents: write` scope).
   - Add Variable `TARGET_REPO` (e.g. `Jamkris/Jamkris`).

## Scripts

- `yarn preview` — Start local live-reloading preview server (`http://localhost:4173`) with Light/Dark & theme switchers
- `yarn build` — Sync live GitHub stats/repos (with fallback) and generate SVG cards + `dist/README-SNIPPET.md`
- `yarn build:offline` — Build using only `config.json` without calling GitHub API
- `yarn sync:readme` — Inject `dist/README-SNIPPET.md` into `TARGET_REPO`'s `README.md` between markers
- `yarn test` — Run unit and SVG rendering tests
- `yarn typecheck` — Run TypeScript type checking (`tsc --noEmit`)
