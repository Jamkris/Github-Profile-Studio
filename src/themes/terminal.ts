import type { ThemePair } from "./types.js";

const MONO_FONT =
  "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

export const terminalTheme: ThemePair = {
  light: {
    mode: "light",
    bg: "#FAF9F6",
    surface: "#F2F0EB",
    surfaceAlt: "#E8E5DD",
    border: "#D4CFC4",
    text: "#18181B",
    textMuted: "#52525B",
    textSubtle: "#71717A",
    accent: "#15803D",
    accentSoft: "#DCFCE7",
    chipBg: "#F2F0EB",
    chipBorder: "#D4CFC4",
    chipText: "#18181B",
    barTrack: "#E8E5DD",
    statusDot: "#16A34A",
    radius: 6,
    fontFamily: MONO_FONT,
  },
  dark: {
    mode: "dark",
    bg: "#090D0B",
    surface: "#111815",
    surfaceAlt: "#18221D",
    border: "#25352C",
    text: "#E2F2E8",
    textMuted: "#95B3A0",
    textSubtle: "#688573",
    accent: "#34D399",
    accentSoft: "#0F2E22",
    chipBg: "#111815",
    chipBorder: "#25352C",
    chipText: "#E2F2E8",
    barTrack: "#18221D",
    statusDot: "#34D399",
    radius: 6,
    fontFamily: MONO_FONT,
  },
};
