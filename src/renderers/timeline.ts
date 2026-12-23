import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  renderSvgFrame,
  wrapText,
} from "../utils/svg.js";

/**
 * Renders text while highlighting GitHub @mentions in theme.accent color.
 */
function renderWithMentions(
  text: string,
  baseColor: string,
  accentColor: string
): string {
  const parts = text.split(/(@[A-Za-z0-9_-]+)/g);
  return parts
    .filter((part) => part.length > 0)
    .map((part) => {
      if (part.startsWith("@")) {
        return `<tspan fill="${accentColor}" font-weight="600">${escapeXml(part)}</tspan>`;
      }
      return `<tspan fill="${baseColor}">${escapeXml(part)}</tspan>`;
    })
    .join("");
}

export function renderTimelineCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const padX = 28;
  const { title, items } = config.timeline;

  const elements: string[] = [];
  let cursorY = 38;

  // Section title + subtle divider
  elements.push(
    `  <text x="${padX}" y="${cursorY}" font-size="15" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>`
  );
  cursorY += 14;
  elements.push(
    `  <line x1="${padX}" y1="${cursorY}" x2="${width - padX}" y2="${cursorY}" stroke="${theme.border}" stroke-width="1" />`
  );
  cursorY += 26;

  const railX = padX + 6;
  const contentX = padX + 24;
  const contentMaxW = width - padX - contentX;

  const dotYs: number[] = [];
  const itemElements: string[] = [];

  items.forEach((item, idx) => {
    const dotY = cursorY - 4;
    dotYs.push(dotY);

    // Period pill
    const periodW = estimateTextWidth(item.period, 11.5, true) + 16;
    const periodH = 22;
    const periodY = cursorY - 15;

    itemElements.push(
      `  <rect x="${contentX}" y="${periodY}" width="${periodW}" height="${periodH}" rx="6" fill="${item.current ? theme.accentSoft : theme.surface}" stroke="${item.current ? theme.accent : theme.border}" stroke-width="1" />`,
      `  <text x="${contentX + periodW / 2}" y="${periodY + 15}" text-anchor="middle" font-size="11.5" font-weight="600" fill="${item.current ? theme.accent : theme.textMuted}">${escapeXml(item.period)}</text>`
    );

    // Title next to period pill
    const titleX = contentX + periodW + 12;
    const titleMaxW = Math.max(120, width - padX - titleX);
    const titleLines = wrapText(item.title, titleMaxW, 13.5, 2);

    titleLines.forEach((line, lineIdx) => {
      const y = cursorY + lineIdx * 19;
      itemElements.push(
        `  <text x="${titleX}" y="${y}" font-size="13.5" font-weight="700">${renderWithMentions(line, theme.text, theme.accent)}</text>`
      );
    });

    cursorY += Math.max(1, titleLines.length) * 19 + 4;

    if (item.description) {
      const descLines = wrapText(item.description, contentMaxW, 12.5, 2);
      for (const line of descLines) {
        itemElements.push(
          `  <text x="${contentX}" y="${cursorY}" font-size="12.5" font-weight="400">${renderWithMentions(line, theme.textMuted, theme.accent)}</text>`
        );
        cursorY += 18;
      }
    }

    if (idx < items.length - 1) {
      cursorY += 16;
    }
  });

  // Draw vertical rail behind dots
  if (dotYs.length > 1) {
    elements.push(
      `  <line x1="${railX}" y1="${dotYs[0]}" x2="${railX}" y2="${dotYs[dotYs.length - 1]}" stroke="${theme.border}" stroke-width="1.5" />`
    );
  }

  // Draw dots
  items.forEach((item, idx) => {
    const cy = dotYs[idx];
    if (item.current) {
      elements.push(
        `  <circle cx="${railX}" cy="${cy}" r="5.5" fill="${theme.accentSoft}" />`,
        `  <circle cx="${railX}" cy="${cy}" r="3.5" fill="${theme.accent}" />`
      );
    } else {
      elements.push(
        `  <circle cx="${railX}" cy="${cy}" r="3.5" fill="${theme.bg}" stroke="${theme.textSubtle}" stroke-width="1.5" />`
      );
    }
  });

  elements.push(...itemElements);

  const height = Math.max(cursorY + 14, 96);

  return renderSvgFrame({
    width,
    height,
    title,
    theme,
    body: elements.join("\n"),
  });
}
