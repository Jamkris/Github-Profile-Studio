# Github-Profile-Studio

Config-driven GitHub Profile README studio. Edit a single `config.json`, let GitHub Actions sync your live activity and render unified light/dark SVG cards, and drop the generated snippet into your profile `README.md`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/header-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/header-light.svg" />
  <img alt="Github-Profile-Studio Header Preview" src="./dist/header-light.svg" width="100%" />
</picture>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/activity-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./dist/activity-light.svg" />
  <img alt="Github-Profile-Studio Activity Preview" src="./dist/activity-light.svg" width="100%" />
</picture>

## Why Github-Profile-Studio?

- **Single `config.json` with JSON Schema:** Full VS Code autocomplete and Zod validation (`config.schema.json`).
- **Unified Light & Dark Design System:** Every card (`header`, `activity`, `stack`, `projects`) is generated in matching light and dark SVGs with `<picture>` auto-switching.
- **Built-in Activity & Overview:** Native commits, PRs, issues, streak, and top languages card synced via GitHub GraphQL/REST API—with zero external hosting costs.
- **Zero-Server Automation:** Runs in your own repository via GitHub Actions and commits `dist/` only when outputs actually change.
- **Static Web Config Builder (`docs/`):** Visual browser studio ready to deploy directly to GitHub Pages.

## 3-Step Quick Start

1. **Use this template** (or fork this repository) under your GitHub account.
2. **Edit `config.json`** (or generate one visually with `docs/index.html` / `yarn preview`) and push to `main`.
3. **Copy `dist/README-SNIPPET.md`** into your `<username>/<username>/README.md` (or enable automatic marker injection below).

## Built-in Theme Presets

| Preset | Style | Font |
| :--- | :--- | :--- |
| `minimal` | GitHub-native clean light & dark surfaces | System sans-serif |
| `tokyo-night` | Tokyo Night Day & Storm/Night palette | System sans-serif |
| `catppuccin` | Catppuccin Latte & Mocha palette | System sans-serif |
| `terminal` | Monospace developer terminal aesthetic | Monospace |

## `config.json` Reference

| Field | Description |
| :--- | :--- |
| `repository` | `{ owner, name, branch }` used to generate raw SVG links in `README-SNIPPET.md` |
| `profile` | `username`, `displayName`, `role`, `bio`, `location`, `status` |
| `theme` | `preset`, optional `accentColor` (`#RRGGBB`), `borderRadius` (`0–24`) |
| `links` | Footer links rendered below cards in `README-SNIPPET.md` |
| `activity` | `enabled`, `sync` (GitHub GraphQL), `days` (`7–365`), fallback `stats`, `languages`, `highlights` |
| `techStack` | Grouped `{ category, items[] }` rendered as auto-wrapping chips |
| `projects` | Featured repo cards with optional live `sync` for stars/language/description |
| `layout` | `width` (`600–1200`) and `order` array (`["header", "activity", "stack", "projects"]`) |

## Automation & Optional Auto-Sync

- **Card Updates (`.github/workflows/update-profile.yml`):** Runs on `push` to `config.json`/`src/**`, daily at `00:00 UTC` (`09:00 KST`), and `workflow_dispatch`.
- **CI (`.github/workflows/ci.yml`):** Runs `yarn typecheck`, `yarn test`, and `yarn build:offline` on every PR and push.
- **GitHub Pages (`.github/workflows/pages.yml`):** Publishes `docs/index.html` (Web Config Builder) automatically when GitHub Pages is set to **GitHub Actions** in repository settings.

### Auto-updating `<username>/<username>/README.md`

1. Add `<!-- GPS:START -->` and `<!-- GPS:END -->` markers to your `<username>/<username>/README.md`.
2. In **Settings → Secrets and variables → Actions**:
   - Add Secret `PROFILE_TOKEN` (PAT with `contents: write` access to your profile repo).
   - Add Variable `TARGET_REPO` (e.g. `Jamkris/Jamkris`).

## Local Development (Yarn)

```bash
yarn install
yarn preview        # Live-reloading local studio at http://localhost:4173
yarn build          # Sync with GitHub API (falls back to config.json) and build dist/
yarn build:offline  # Build without network requests
yarn test           # Run unit and SVG rendering tests
yarn typecheck      # Run TypeScript type check
```

## License

[MIT](./LICENSE)
