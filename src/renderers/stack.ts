import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  renderSvgFrame,
} from "../utils/svg.js";

export function renderStackCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const bordered = config.theme.bordered;
  const padX = bordered ? 28 : 0;
  const maxX = width - padX;
  const chipHeight = 28;
  const chipGapX = 8;
  const chipGapY = 8;
  const chipPadX = 12;

  const elements: string[] = [];
  let cursorY = bordered ? 34 : 14;

  for (const group of config.techStack) {
    elements.push(
      `  <text x="${padX}" y="${cursorY}" font-size="12" font-weight="600" fill="${theme.textSubtle}">${escapeXml(group.category)}</text>`
    );
    cursorY += 10;

    let chipX = padX;
    for (const item of group.items) {
      const chipW = estimateTextWidth(item, 12.5, true) + chipPadX * 2;
      if (chipX + chipW > maxX && chipX > padX) {
        chipX = padX;
        cursorY += chipHeight + chipGapY;
      }

      elements.push(
        `  <rect x="${chipX}" y="${cursorY}" width="${chipW}" height="${chipHeight}" rx="6" fill="${theme.chipBg}" stroke="${theme.chipBorder}" stroke-width="1" />`,
        `  <text x="${chipX + chipW / 2}" y="${cursorY + 18}" text-anchor="middle" font-size="12.5" font-weight="500" fill="${theme.chipText}">${escapeXml(item)}</text>`
      );

      chipX += chipW + chipGapX;
    }

    cursorY += chipHeight + 20;
  }

  const height = Math.max(cursorY + (bordered ? 6 : -16), 48);

  return renderSvgFrame({
    width,
    height,
    title: "Tech Stack",
    theme,
    body: elements.join("\n"),
    bordered,
  });
}
