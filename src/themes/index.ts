import type { ProfileConfig, ThemePreset } from "../schema.js";
import { minimalTheme } from "./minimal.js";
import { tokyoNightTheme } from "./tokyo-night.js";
import { catppuccinTheme } from "./catppuccin.js";
import { terminalTheme } from "./terminal.js";
import type { ThemePair } from "./types.js";

export const THEME_PRESETS: Record<ThemePreset, ThemePair> = {
  minimal: minimalTheme,
  "tokyo-night": tokyoNightTheme,
  catppuccin: catppuccinTheme,
  terminal: terminalTheme,
};

export function resolveThemes(
  themeConfig: ProfileConfig["theme"],
  presetOverride?: ThemePreset
): ThemePair {
  const preset = presetOverride ?? themeConfig.preset;
  const base = THEME_PRESETS[preset] ?? minimalTheme;
  const radius =
    presetOverride && presetOverride !== themeConfig.preset
      ? base.light.radius
      : themeConfig.borderRadius;
  const accentOverride =
    presetOverride && presetOverride !== themeConfig.preset
      ? undefined
      : themeConfig.accentColor;

  return {
    light: {
      ...base.light,
      radius,
      accent: accentOverride ?? base.light.accent,
    },
    dark: {
      ...base.dark,
      radius,
      accent: accentOverride ?? base.dark.accent,
    },
  };
}

export type { ThemeMode, ThemePair, ThemeTokens } from "./types.js";
