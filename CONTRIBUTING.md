# Contributing to Github-Profile-Studio

Contributions for new themes, card renderers, and bug fixes are welcome.

## Adding a New Theme Preset

1. Create a new file in `src/themes/<theme-name>.ts` exporting a `ThemePair` (`light` and `dark` tokens).
2. Register the preset in:
   - `src/themes/index.ts` (`THEME_PRESETS`)
   - `src/schema.ts` (`themePresetSchema`)
   - `config.schema.json` (`properties.theme.properties.preset.enum`)
   - `docs/index.html` (`THEMES` map + `<select id="theme-preset">`)
3. Add the preset name to the test loop in `tests/studio.test.ts`.
4. Verify locally before opening a PR:
   ```bash
   yarn typecheck
   yarn test
   yarn build:offline
   ```
