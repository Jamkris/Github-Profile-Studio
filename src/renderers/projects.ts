import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  formatNumber,
  renderSvgFrame,
  wrapText,
} from "../utils/svg.js";

export function renderProjectsCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const padX = 28;
  const innerWidth = width - padX * 2;
  const gap = 14;
  const cols = 2;
  const cardW = Math.floor((innerWidth - gap) / cols);
  const cardH = 112;
  const cardRadius = Math.min(theme.radius, 8);

  const elements: string[] = [];
  let cursorY = 38;

  elements.push(
    `  <text x="${padX}" y="${cursorY}" font-size="15" font-weight="700" fill="${theme.text}">Featured Projects</text>`
  );
  cursorY += 16;

  config.projects.forEach((project, idx) => {
    const col = idx % cols;
    const row = Math.floor(idx / cols);
    const x = padX + col * (cardW + gap);
    const y = cursorY + row * (cardH + gap);

    elements.push(
      `  <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="${cardRadius}" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1" />`,
      `  <text x="${x + 16}" y="${y + 26}" font-size="14" font-weight="700" fill="${theme.accent}">${escapeXml(project.name)}</text>`
    );

    const descLines = wrapText(project.description, cardW - 32, 12.5, 2);
    descLines.forEach((line, lineIdx) => {
      elements.push(
        `  <text x="${x + 16}" y="${y + 48 + lineIdx * 18}" font-size="12.5" font-weight="400" fill="${theme.textMuted}">${escapeXml(line)}</text>`
      );
    });

    // Bottom metadata: language + stars
    const metaY = y + cardH - 16;
    let metaX = x + 16;

    if (project.language) {
      const dotColor = project.languageColor ?? theme.accent;
      elements.push(
        `  <circle cx="${metaX + 4}" cy="${metaY - 4}" r="4" fill="${dotColor}" />`,
        `  <text x="${metaX + 14}" y="${metaY}" font-size="11.5" font-weight="500" fill="${theme.textSubtle}">${escapeXml(project.language)}</text>`
      );
      metaX += 14 + estimateTextWidth(project.language, 11.5, true) + 18;
    }

    if (project.stars > 0) {
      const starText = `★ ${formatNumber(project.stars)}`;
      elements.push(
        `  <text x="${metaX}" y="${metaY}" font-size="11.5" font-weight="500" fill="${theme.textSubtle}">${escapeXml(starText)}</text>`
      );
    }
  });

  const rows = Math.ceil(config.projects.length / cols);
  const height = cursorY + rows * cardH + Math.max(0, rows - 1) * gap + 24;

  return renderSvgFrame({
    width,
    height,
    title: "Featured Projects",
    theme,
    body: elements.join("\n"),
  });
}
