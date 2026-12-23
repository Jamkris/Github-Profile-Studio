import type { ThemePair } from "./types.js";

const SYSTEM_FONT =
  "Segoe UI, -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";

export const catppuccinTheme: ThemePair = {
  light: {
    mode: "light",
    bg: "#EFF1F5",
    surface: "#E6E9EF",
    surfaceAlt: "#DCE0E8",
    border: "#CCD0DA",
    text: "#4C4F69",
    textMuted: "#5C5F77",
    textSubtle: "#6C6F85",
    accent: "#8839EF",
    accentSoft: "#E6D8FA",
    chipBg: "#E6E9EF",
    chipBorder: "#CCD0DA",
    chipText: "#4C4F69",
    barTrack: "#DCE0E8",
    statusDot: "#40A02B",
    radius: 12,
    fontFamily: SYSTEM_FONT,
  },
  dark: {
    mode: "dark",
    bg: "#1E1E2E",
    surface: "#24273A",
    surfaceAlt: "#313244",
    border: "#45475A",
    text: "#CDD6F4",
    textMuted: "#BAC2DE",
    textSubtle: "#A6ADC8",
    accent: "#CBA6F7",
    accentSoft: "#332949",
    chipBg: "#24273A",
    chipBorder: "#45475A",
    chipText: "#CDD6F4",
    barTrack: "#313244",
    statusDot: "#A6E3A1",
    radius: 12,
    fontFamily: SYSTEM_FONT,
  },
};
