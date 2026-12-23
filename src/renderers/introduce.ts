import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  renderSvgFrame,
  wrapText,
} from "../utils/svg.js";

export function renderIntroduceCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const maxWidth = config.layout.width;
  const bordered = config.theme.bordered;
  const padX = bordered ? 24 : 0;
  const innerWidth = maxWidth - padX * 2;
  const { title, italic, paragraphs } = config.introduce;

  const elements: string[] = [];
  let cursorY = bordered ? 34 : 16;

  const fontStyle = italic ? ` font-style="italic"` : "";
  const textX = padX + 14;
  const textMaxW = innerWidth - 18;
  const blockStartY = cursorY - 12;
  let maxContentRight = textX + 200;

  paragraphs.forEach((group, groupIdx) => {
    const isFirstGroup = groupIdx === 0;
    const textColor = isFirstGroup ? theme.text : theme.textMuted;

    for (const rawLine of group) {
      const wrapped = wrapText(rawLine, textMaxW, 13.5, 4);
      for (const line of wrapped) {
        const lineRight =
          textX + estimateTextWidth(line, 13.5, isFirstGroup) + 8;
        if (lineRight > maxContentRight) maxContentRight = lineRight;

        elements.push(
          `  <text x="${textX}" y="${cursorY}" font-size="13.5" font-weight="${isFirstGroup ? "500" : "400"}"${fontStyle} fill="${textColor}">${escapeXml(line)}</text>`
        );
        cursorY += 22;
      }
    }

    if (groupIdx < paragraphs.length - 1) {
      cursorY += 10;
    }
  });

  const blockEndY = cursorY - 14;
  if (blockEndY > blockStartY) {
    elements.push(
      `  <rect x="${padX}" y="${blockStartY}" width="3" height="${blockEndY - blockStartY}" rx="1.5" fill="${theme.accent}" />`
    );
  }

  const width = bordered
    ? maxWidth
    : Math.min(maxWidth, Math.max(360, Math.ceil(maxContentRight)));
  const height = Math.max(cursorY + (bordered ? 10 : -8), 32);

  return renderSvgFrame({
    width,
    height,
    title,
    theme,
    body: elements.join("\n"),
    bordered,
  });
}
