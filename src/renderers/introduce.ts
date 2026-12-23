import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import { escapeXml, renderSvgFrame, wrapText } from "../utils/svg.js";

export function renderIntroduceCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const padX = 16;
  const innerWidth = width - padX * 2;
  const { title, italic, paragraphs } = config.introduce;

  const elements: string[] = [];
  let cursorY = 26;

  const fontStyle = italic ? ` font-style="italic"` : "";
  const textX = padX + 14;
  const textMaxW = innerWidth - 18;
  const blockStartY = cursorY - 12;

  paragraphs.forEach((group, groupIdx) => {
    const isFirstGroup = groupIdx === 0;
    const textColor = isFirstGroup ? theme.text : theme.textMuted;

    for (const rawLine of group) {
      const wrapped = wrapText(rawLine, textMaxW, 13.5, 4);
      for (const line of wrapped) {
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

  const height = Math.max(cursorY + 6, 48);

  return renderSvgFrame({
    width,
    height,
    title,
    theme,
    body: elements.join("\n"),
  });
}
