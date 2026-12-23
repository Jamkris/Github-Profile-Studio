export type ThemeMode = "light" | "dark";

export interface ThemeTokens {
  mode: ThemeMode;
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  accent: string;
  accentSoft: string;
  chipBg: string;
  chipBorder: string;
  chipText: string;
  barTrack: string;
  statusDot: string;
  radius: number;
  fontFamily: string;
}

export interface ThemePair {
  light: ThemeTokens;
  dark: ThemeTokens;
}
