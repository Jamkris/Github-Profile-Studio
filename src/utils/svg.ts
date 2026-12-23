import type { ThemeTokens } from "../themes/types.js";

export function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

/**
 * Estimates rendered text width in pixels for system sans-serif fonts,
 * accounting for wider CJK / Hangul glyphs.
 */
export function estimateTextWidth(
  text: string,
  fontSize: number,
  isBold = false
): number {
  const weightFactor = isBold ? 1.06 : 1.0;
  let width = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      (code >= 0x1100 && code <= 0x11ff) ||
      (code >= 0x3000 && code <= 0x9fff) ||
      (code >= 0xac00 && code <= 0xd7af)
    ) {
      width += fontSize * 0.96;
    } else if (
      ch === " " ||
      ch === "i" ||
      ch === "l" ||
      ch === "I" ||
      ch === "." ||
      ch === ","
    ) {
      width += fontSize * 0.34;
    } else if (ch === "W" || ch === "M" || ch === "@" || ch === "%") {
      width += fontSize * 0.84;
    } else {
      width += fontSize * 0.56;
    }
  }
  return Math.ceil(width * weightFactor);
}

export function wrapText(
  text: string,
  maxWidth: number,
  fontSize: number,
  maxLines = 3
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (estimateTextWidth(candidate, fontSize) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  const usedWords = lines.join(" ").split(/\s+/).length;
  if (usedWords < words.length && lines.length > 0) {
    const lastIdx = lines.length - 1;
    lines[lastIdx] = `${lines[lastIdx].replace(/[.,;:!?-]+$/, "")}...`;
  }

  return lines;
}

export function formatNumber(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`;
  return String(n);
}

export interface SvgFrameOptions {
  width: number;
  height: number;
  title: string;
  theme: ThemeTokens;
  body: string;
  bordered?: boolean;
}

export function renderSvgFrame({
  width,
  height,
  title,
  theme,
  body,
  bordered = false,
}: SvgFrameOptions): string {
  const r = theme.radius;
  const bgRect = bordered
    ? `  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="${r}" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1" />`
    : `  <rect x="0" y="0" width="${width}" height="${height}" rx="${r}" fill="${theme.bg}" />`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${escapeXml(title)}">`,
    `  <title>${escapeXml(title)}</title>`,
    bgRect,
    `  <g font-family="${escapeXml(theme.fontFamily)}">`,
    body,
    `  </g>`,
    `</svg>`,
    "",
  ].join("\n");
}
