# Github-Profile-Studio

Config-driven GitHub Profile README studio. Edit a single `config.json`, let GitHub Actions sync your live GitHub stats and render unified light/dark SVG cards, and paste the generated `dist/README-SNIPPET.md` into your profile README.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/header-dark.svg" />
  <img alt="Profile Header Preview" src="./dist/header-light.svg" />
</picture>

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/activity-commits-dark.svg" />
  <img alt="Commit Activity Preview" src="./dist/activity-commits-light.svg" width="416px" />
</picture>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./dist/activity-overview-dark.svg" />
  <img alt="GitHub Overview Preview" src="./dist/activity-overview-light.svg" width="416px" />
</picture>

## Features

- **Single `config.json` with Schema Validation:** Full VS Code autocomplete via `config.schema.json` and runtime validation with Zod.
- **Unified Light & Dark SVGs:** Every card is rendered in matching light and dark variants using `<picture>` + `prefers-color-scheme`.
- **Responsive PC & Mobile Sizing:** Borderless cards auto-trim unused horizontal space, while paired cards (`Activity & Overview`, `Projects`) sit side-by-side on desktop and stack cleanly on mobile.
- **Native Activity & Overview:** Collects time-of-day commit distribution (`Morning` / `Daytime` / `Evening` / `Night`) and account overview stats (`Stars`, `Commits`, `PRs`, `Issues`, `Contributed to`) directly via GitHub GraphQL/REST API—no external widget servers required.
- **Clickable Project Cards (`Ongoing` / `Archived`):** Generates individual SVGs in `dist/project/` with live-synced `stars`, `forks`, and `release` badges, automatically grouped into Markdown tables in `dist/README-SNIPPET.md`.
- **Flexible Border & Padding Control:** Borderless and zero-padding by default (`theme.bordered: false`, `theme.projectBordered: false`), with optional borders globally or per project.
- **Zero-Server Automation:** GitHub Actions rebuilds `dist/` on config changes and daily at `00:00 UTC` (`09:00 KST`), committing only when outputs change.

## Quick Start

### 1. Fork or Use This Template
Create a copy of this repository under your GitHub account (e.g. `<username>/Github-Profile-Studio`).

### 2. Add `GH_TOKEN` Secret (Recommended)
To sync live commit time-of-day breakdown, overview metrics, and repository stars/forks/releases:

1. Create a GitHub Personal Access Token (classic) with `read:user` and `repo` (or `public_repo`) scopes.
2. Go to **Settings → Secrets and variables → Actions → New repository secret**.
3. Add `GH_TOKEN` with your token value.

> Without `GH_TOKEN`, the workflow still runs and falls back to the values in `config.json` (and `GITHUB_TOKEN` for public repo metadata).

### 3. Edit `config.json` & Push
Update `repository`, `profile`, `introduce`, `timeline`, `activity`, `projects`, and `layout` in `config.json`, then push to `main`.

GitHub Actions (`.github/workflows/update-profile.yml`) will automatically generate all SVG cards and `dist/README-SNIPPET.md`.

### 4. Paste into Your Profile README
Copy the contents of `dist/README-SNIPPET.md` into your `<username>/<username>/README.md`—or enable automatic README syncing below.

## Configuration (`config.json`)

| Section | Key Fields | Description |
| :--- | :--- | :--- |
| `repository` | `owner`, `name`, `branch` | Used to build GitHub SVG URLs in `dist/README-SNIPPET.md` |
| `profile` | `username`, `displayName`, `role`, `bio`, `location`, `status` | Top header card content |
| `introduce` | `enabled`, `title`, `italic`, `paragraphs` | Multi-paragraph intro block with left accent bar |
| `timeline` | `enabled`, `title`, `items[]` (`period`, `title`, `description`, `current`) | Vertical timeline with `@mention` accent highlighting |
| `theme` | `preset`, `accentColor`, `borderRadius`, `bordered`, `projectBordered` | Theme preset, accent hex, and card border/padding toggles |
| `activity` | `enabled`, `sync`, `title`, `timezone`, `allCommits`, `timeOfDay`, `overview` | Time-of-day commits & GitHub overview cards |
| `techStack` | `[{ category, items[] }]` | Categorized tech stack chips |
| `projects` | `name`, `description`, `status`, `language`, `stars`, `forks`, `release`, `showForks`, `bordered`, `sync`, `url` | Individual clickable project cards (`status`: `"ongoing"` \| `"archived"`) |
| `layout` | `width`, `order` | Card width (`600–1200`, default `840`) and section order in `README-SNIPPET.md` |

### Theme & Project Options Example

```json
{
  "theme": {
    "preset": "minimal",
    "accentColor": "#2F81F7",
    "borderRadius": 12,
    "bordered": false,
    "projectBordered": false
  },
  "projects": [
    {
      "name": "My-Project",
      "description": "Short description of the project.",
      "status": "ongoing",
      "language": "TypeScript",
      "showForks": true,
      "bordered": false,
      "sync": true,
      "url": "https://github.com/username/My-Project"
    }
  ]
}
```

- **`bordered` / `projectBordered`**: Default is `false` (no border, no outer padding). Setting `true` enables card borders and inner padding.
- **`projects[].status`**: `"ongoing"` (default) renders under `## Ongoing Project`; `"archived"` renders under `## Archived Project`.
- **`projects[].showForks`**: Set to `false` to hide the `forks` badge on archived or forkless repos.

## Built-in Theme Presets

| Preset | Style | Typography |
| :--- | :--- | :--- |
| `minimal` | GitHub-native clean light & dark surfaces | System sans-serif |
| `tokyo-night` | Tokyo Night Day & Storm/Night palette | System sans-serif |
| `catppuccin` | Catppuccin Latte & Mocha palette | System sans-serif |
| `terminal` | Developer terminal dark/paper aesthetic | Monospace |

## Automation & Optional Auto-Sync

### GitHub Actions Secrets & Variables

| Type | Name | Required | Purpose |
| :--- | :--- | :--- | :--- |
| Secret | `GH_TOKEN` | Recommended | Syncs time-of-day commits, overview stats, and live repo metadata |
| Secret | `PROFILE_TOKEN` | Optional | PAT with `contents: write` to auto-update `<username>/<username>/README.md` |
| Variable | `TARGET_REPO` | Optional | Target profile repository (e.g. `Jamkris/Jamkris`) for auto-sync |

### Workflows
- **Update Profile Cards (`.github/workflows/update-profile.yml`)**: Runs on push to `config.json` / `src/**`, daily at `00:00 UTC` (`09:00 KST`), and manual `workflow_dispatch`.
- **CI (`.github/workflows/ci.yml`)**: Runs `yarn typecheck`, `yarn test`, and `yarn build:offline` on pushes and PRs.
- **GitHub Pages (`.github/workflows/pages.yml`)**: Deploys `docs/index.html` when **Settings → Pages → Source** is set to **GitHub Actions**.

### Auto-Syncing `<username>/<username>/README.md`
1. Add markers to your profile repository's `README.md`:
   ```markdown
   <!-- GPS:START -->
   <!-- GPS:END -->
   ```
2. Set Secret `PROFILE_TOKEN` and Variable `TARGET_REPO` (e.g. `Jamkris/Jamkris`) in this repository's Actions settings.
3. On every build, `yarn sync:readme` replaces only the block between the markers.

## Local Development

Requires **Node.js >= 20** and **Yarn**.

```bash
yarn install
yarn preview        # Live-reloading local preview at http://localhost:4173
yarn build          # Sync with GitHub API (uses GH_TOKEN if set) and build dist/
yarn build:offline  # Build dist/ using only config.json (no network requests)
yarn test           # Run unit & SVG rendering tests
yarn typecheck      # Run TypeScript type check
```

## Generated Output (`dist/`)

```text
dist/
├── header-{light,dark}.svg
├── introduce-{light,dark}.svg
├── timeline-{light,dark}.svg
├── activity-commits-{light,dark}.svg
├── activity-overview-{light,dark}.svg
├── stack-{light,dark}.svg
├── project/
│   └── <project-slug>-{light,dark}.svg
└── README-SNIPPET.md
```

## License

[MIT](./LICENSE)
