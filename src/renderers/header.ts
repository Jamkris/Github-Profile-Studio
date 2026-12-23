import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  renderSvgFrame,
  wrapText,
} from "../utils/svg.js";

export function renderHeaderCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const bordered = config.theme.bordered;
  const padX = bordered ? 28 : 0;
  const innerWidth = width - padX * 2;
  const { displayName, username, role, bio, location, status } = config.profile;

  const elements: string[] = [];

  // Subtle top accent bar only when bordered
  if (bordered) {
    elements.push(
      `  <clipPath id="header-clip"><rect x="1" y="1" width="${width - 2}" height="10" rx="${Math.max(theme.radius - 1, 0)}" /></clipPath>`,
      `  <rect x="1" y="1" width="${width - 2}" height="4" fill="${theme.accent}" clip-path="url(#header-clip)" />`
    );
  }

  // Display name + @username
  let cursorY = bordered ? 44 : 26;
  const nameText = escapeXml(displayName);
  const handleText = `@${escapeXml(username)}`;
  const nameWidth = estimateTextWidth(displayName, 24, true);

  elements.push(
    `  <text x="${padX}" y="${cursorY}" font-size="24" font-weight="700" fill="${theme.text}">${nameText}</text>`,
    `  <text x="${padX + nameWidth + 12}" y="${cursorY}" font-size="14" font-weight="500" fill="${theme.textMuted}">${handleText}</text>`
  );

  // Optional role pill aligned right
  if (role) {
    const pillPadX = 12;
    const pillW = estimateTextWidth(role, 12, true) + pillPadX * 2;
    const pillH = 26;
    const pillX = width - padX - pillW;
    const pillY = cursorY - 19;
    elements.push(
      `  <rect x="${pillX}" y="${pillY}" width="${pillW}" height="${pillH}" rx="13" fill="${theme.accentSoft}" />`,
      `  <text x="${pillX + pillW / 2}" y="${pillY + 17}" text-anchor="middle" font-size="12" font-weight="600" fill="${theme.accent}">${escapeXml(role)}</text>`
    );
  }

  // Bio lines
  if (bio) {
    cursorY += 26;
    const bioLines = wrapText(bio, innerWidth, 14, 3);
    for (const line of bioLines) {
      elements.push(
        `  <text x="${padX}" y="${cursorY}" font-size="14" font-weight="400" fill="${theme.textMuted}">${escapeXml(line)}</text>`
      );
      cursorY += 21;
    }
  } else {
    cursorY += 16;
  }

  // Footer metadata row (location + status)
  const hasMeta = Boolean(location || status);
  if (hasMeta) {
    cursorY += 6;
    elements.push(
      `  <line x1="${padX}" y1="${cursorY}" x2="${width - padX}" y2="${cursorY}" stroke="${theme.border}" stroke-width="1" />`
    );
    cursorY += 22;

    let metaX = padX;
    if (status) {
      elements.push(
        `  <circle cx="${metaX + 4}" cy="${cursorY - 4}" r="4" fill="${theme.statusDot}" />`,
        `  <text x="${metaX + 15}" y="${cursorY}" font-size="12.5" font-weight="500" fill="${theme.text}">${escapeXml(status)}</text>`
      );
      metaX += 15 + estimateTextWidth(status, 12.5, true) + 22;
    }

    if (location) {
      elements.push(
        `  <text x="${metaX}" y="${cursorY}" font-size="12.5" font-weight="400" fill="${theme.textSubtle}">${escapeXml(location)}</text>`
      );
    }

    cursorY += bordered ? 22 : 6;
  } else {
    cursorY += bordered ? 12 : 2;
  }

  return renderSvgFrame({
    width,
    height: cursorY,
    title: `${displayName} (@${username}) Profile Header`,
    theme,
    body: elements.join("\n"),
    bordered,
  });
}
