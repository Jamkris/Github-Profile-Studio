import type { ThemePair } from "./types.js";

const SYSTEM_FONT =
  "Segoe UI, -apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif";

export const minimalTheme: ThemePair = {
  light: {
    mode: "light",
    bg: "#FFFFFF",
    surface: "#F6F8FA",
    surfaceAlt: "#EEF2F6",
    border: "#D0D7DE",
    text: "#1F2328",
    textMuted: "#59636E",
    textSubtle: "#6E7781",
    accent: "#0969DA",
    accentSoft: "#DDF4FF",
    chipBg: "#F6F8FA",
    chipBorder: "#D0D7DE",
    chipText: "#1F2328",
    barTrack: "#EAEEF2",
    statusDot: "#1A7F37",
    radius: 12,
    fontFamily: SYSTEM_FONT,
  },
  dark: {
    mode: "dark",
    bg: "#0D1117",
    surface: "#161B22",
    surfaceAlt: "#21262D",
    border: "#30363D",
    text: "#E6EDF3",
    textMuted: "#8B949E",
    textSubtle: "#6E7681",
    accent: "#2F81F7",
    accentSoft: "#12263F",
    chipBg: "#161B22",
    chipBorder: "#30363D",
    chipText: "#E6EDF3",
    barTrack: "#21262D",
    statusDot: "#3FB950",
    radius: 12,
    fontFamily: SYSTEM_FONT,
  },
};
