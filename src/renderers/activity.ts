import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  formatNumber,
  renderSvgFrame,
} from "../utils/svg.js";

export function renderActivityCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const padX = 28;
  const innerWidth = width - padX * 2;
  const { title, period, stats, languages, highlights } = config.activity;

  const elements: string[] = [];

  // Section header
  let cursorY = 38;
  elements.push(
    `  <text x="${padX}" y="${cursorY}" font-size="15" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>`,
    `  <text x="${width - padX}" y="${cursorY}" text-anchor="end" font-size="12" font-weight="500" fill="${theme.textSubtle}">${escapeXml(period)}</text>`
  );

  // 4 KPI stat tiles
  cursorY += 16;
  const statItems = [
    { label: "Commits", value: formatNumber(stats.commits) },
    { label: "Pull Requests", value: formatNumber(stats.pullRequests) },
    { label: "Issues", value: formatNumber(stats.issues) },
    { label: "Current Streak", value: `${stats.streakDays}d` },
  ];

  const gap = 12;
  const tileW = Math.floor((innerWidth - gap * (statItems.length - 1)) / statItems.length);
  const tileH = 64;
  const tileRadius = Math.min(theme.radius, 8);

  statItems.forEach((item, index) => {
    const x = padX + index * (tileW + gap);
    elements.push(
      `  <rect x="${x}" y="${cursorY}" width="${tileW}" height="${tileH}" rx="${tileRadius}" fill="${theme.surface}" stroke="${theme.border}" stroke-width="1" />`,
      `  <text x="${x + 14}" y="${cursorY + 28}" font-size="20" font-weight="700" fill="${theme.text}">${escapeXml(item.value)}</text>`,
      `  <text x="${x + 14}" y="${cursorY + 48}" font-size="11.5" font-weight="500" fill="${theme.textMuted}">${escapeXml(item.label)}</text>`
    );
  });

  cursorY += tileH + 22;

  // Stacked language breakdown bar + legend
  if (languages.length > 0) {
    const total = languages.reduce((sum, lang) => sum + lang.percent, 0) || 100;
    const barH = 10;
    const barClipId = "lang-bar-clip";

    elements.push(
      `  <text x="${padX}" y="${cursorY}" font-size="12" font-weight="600" fill="${theme.textMuted}">Top Languages</text>`
    );
    cursorY += 10;

    elements.push(
      `  <clipPath id="${barClipId}"><rect x="${padX}" y="${cursorY}" width="${innerWidth}" height="${barH}" rx="5" /></clipPath>`,
      `  <rect x="${padX}" y="${cursorY}" width="${innerWidth}" height="${barH}" rx="5" fill="${theme.barTrack}" />`
    );

    let barX = padX;
    languages.forEach((lang, idx) => {
      const isLast = idx === languages.length - 1;
      const segW = isLast
        ? padX + innerWidth - barX
        : Math.max(4, Math.round((lang.percent / total) * innerWidth));
      elements.push(
        `  <rect x="${barX}" y="${cursorY}" width="${segW}" height="${barH}" fill="${lang.color}" clip-path="url(#${barClipId})" />`
      );
      barX += segW;
    });

    cursorY += barH + 18;

    // Legend row (auto-wrapping)
    let legendX = padX;
    for (const lang of languages) {
      const label = `${lang.name} ${lang.percent}%`;
      const itemW = 14 + estimateTextWidth(label, 12) + 18;
      if (legendX + itemW > width - padX && legendX > padX) {
        legendX = padX;
        cursorY += 20;
      }
      elements.push(
        `  <circle cx="${legendX + 4}" cy="${cursorY - 4}" r="4" fill="${lang.color}" />`,
        `  <text x="${legendX + 14}" y="${cursorY}" font-size="12" font-weight="500" fill="${theme.text}">${escapeXml(lang.name)}</text>`,
        `  <text x="${legendX + 14 + estimateTextWidth(lang.name, 12, true) + 5}" y="${cursorY}" font-size="12" font-weight="400" fill="${theme.textSubtle}">${lang.percent}%</text>`
      );
      legendX += itemW;
    }

    cursorY += 16;
  }

  // Highlights / status summary rows
  if (highlights.length > 0) {
    cursorY += 6;
    elements.push(
      `  <line x1="${padX}" y1="${cursorY}" x2="${width - padX}" y2="${cursorY}" stroke="${theme.border}" stroke-width="1" />`
    );
    cursorY += 22;

    for (const line of highlights) {
      elements.push(
        `  <circle cx="${padX + 4}" cy="${cursorY - 4}" r="2.5" fill="${theme.accent}" />`,
        `  <text x="${padX + 16}" y="${cursorY}" font-size="12.5" font-weight="400" fill="${theme.textMuted}">${escapeXml(line)}</text>`
      );
      cursorY += 20;
    }
    cursorY += 6;
  } else {
    cursorY += 10;
  }

  return renderSvgFrame({
    width,
    height: cursorY,
    title,
    theme,
    body: elements.join("\n"),
  });
}
