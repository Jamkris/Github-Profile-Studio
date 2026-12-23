import type { ThemePair } from "./types.js";

const SYSTEM_FONT =
  "Segoe UI, -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";

export const tokyoNightTheme: ThemePair = {
  light: {
    mode: "light",
    bg: "#E1E2E7",
    surface: "#D5D6DB",
    surfaceAlt: "#C4C8DA",
    border: "#B4B5B9",
    text: "#3760BF",
    textMuted: "#6172B0",
    textSubtle: "#848CB5",
    accent: "#2E7DE9",
    accentSoft: "#CAD8F2",
    chipBg: "#D5D6DB",
    chipBorder: "#B4B5B9",
    chipText: "#3760BF",
    barTrack: "#C4C8DA",
    statusDot: "#587539",
    radius: 12,
    fontFamily: SYSTEM_FONT,
  },
  dark: {
    mode: "dark",
    bg: "#1A1B26",
    surface: "#24283B",
    surfaceAlt: "#292E42",
    border: "#414868",
    text: "#C0CAF5",
    textMuted: "#A9B1D6",
    textSubtle: "#737AA2",
    accent: "#7AA2F7",
    accentSoft: "#283457",
    chipBg: "#24283B",
    chipBorder: "#414868",
    chipText: "#C0CAF5",
    barTrack: "#292E42",
    statusDot: "#9ECE6A",
    radius: 12,
    fontFamily: SYSTEM_FONT,
  },
};
