import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import { escapeXml, renderSvgFrame } from "../utils/svg.js";

const MONO_FONT =
  "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace";

function renderWindowHeader(
  id: string,
  x: number,
  y: number,
  w: number,
  h: number,
  title: string,
  theme: ThemeTokens
): string {
  const cy = y + h / 2;
  return [
    `  <clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" /></clipPath>`,
    `  <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${theme.surface}" clip-path="url(#${id})" />`,
    `  <rect x="${x}" y="${y + h / 2}" width="${w}" height="${h / 2}" fill="${theme.surface}" />`,
    `  <line x1="${x}" y1="${y + h}" x2="${x + w}" y2="${y + h}" stroke="${theme.border}" stroke-width="1" />`,
    `  <circle cx="${x + 18}" cy="${cy}" r="5.5" fill="#FF5F57" />`,
    `  <circle cx="${x + 36}" cy="${cy}" r="5.5" fill="#FEBC2E" />`,
    `  <circle cx="${x + 54}" cy="${cy}" r="5.5" fill="#28C840" />`,
    `  <text x="${x + w / 2}" y="${cy + 4.5}" text-anchor="middle" font-family="${escapeXml(MONO_FONT)}" font-size="12" fill="${theme.textMuted}">${escapeXml(title)}</text>`,
  ].join("\n");
}

export function renderActivityCard(
  config: ProfileConfig,
  theme: ThemeTokens
): string {
  const width = config.layout.width;
  const padX = 28;
  const innerWidth = width - padX * 2;
  const { title, activityTitle, overviewTitle, allCommits, timeOfDay, overview } =
    config.activity;
  const displayName = config.profile.displayName || config.profile.username;

  const leftTitle = activityTitle ?? `${displayName}'s Commit Activity`;
  const rightTitle = overviewTitle ?? `${displayName}'s GitHub Overview`;

  const gap = 14;
  const winW = Math.floor((innerWidth - gap) / 2);
  const winTop = 66;
  const winHeaderH = 34;
  const winBodyPadY = 16;
  const winH = 196;
  const bodyTop = winTop + winHeaderH + winBodyPadY;
  const bodyH = winH - winHeaderH - winBodyPadY * 2;

  const leftX = padX;
  const rightX = padX + winW + gap;

  const elements: string[] = [
    `  <text x="${padX}" y="38" font-size="15" font-weight="700" fill="${theme.text}">${escapeXml(title)}</text>`,
    `  <line x1="${padX}" y1="50" x2="${width - padX}" y2="50" stroke="${theme.border}" stroke-width="1" />`,
  ];

  // Left macOS window: Commit Activity
  elements.push(
    `  <rect x="${leftX}" y="${winTop}" width="${winW}" height="${winH}" rx="8" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1" />`,
    renderWindowHeader(
      "win-activity-head",
      leftX,
      winTop,
      winW,
      winHeaderH,
      leftTitle,
      theme
    )
  );

  const timeRows = [
    { emoji: "🌞", label: "Morning", count: timeOfDay.morning },
    { emoji: "🌆", label: "Daytime", count: timeOfDay.daytime },
    { emoji: "🌃", label: "Evening", count: timeOfDay.evening },
    { emoji: "🌙", label: "Night", count: timeOfDay.night },
  ];
  const totalTimeCommits = timeRows.reduce((sum, r) => sum + r.count, 0) || 1;

  const barStartX = leftX + 188;
  const pctRightX = leftX + winW - 14;
  const barW = Math.max(60, pctRightX - 54 - barStartX);

  timeRows.forEach((row, idx) => {
    const pct = (row.count / totalTimeCommits) * 100;
    const centerY = bodyTop + ((idx + 0.5) * bodyH) / timeRows.length;
    const textY = centerY + 4;
    const barY = centerY - 5;
    const fillW =
      row.count > 0 ? Math.max(6, Math.min(barW, (barW * pct) / 100)) : 0;

    elements.push(
      `  <text x="${leftX + 14}" y="${textY}" font-family="${escapeXml(MONO_FONT)}" font-size="11.5" fill="${theme.text}">${escapeXml(`${row.emoji} ${row.label}`)}</text>`,
      `  <text x="${barStartX - 10}" y="${textY}" text-anchor="end" font-family="${escapeXml(MONO_FONT)}" font-size="11" fill="${theme.textMuted}">${escapeXml(`${row.count.toLocaleString()} commits`)}</text>`,
      `  <rect x="${barStartX}" y="${barY}" width="${barW}" height="9" rx="4.5" fill="${theme.barTrack}" />`,
      fillW > 0
        ? `  <rect x="${barStartX}" y="${barY}" width="${fillW}" height="9" rx="4.5" fill="${theme.accent}" />`
        : "",
      `  <text x="${pctRightX}" y="${textY}" text-anchor="end" font-family="${escapeXml(MONO_FONT)}" font-size="11.5" font-weight="600" fill="${theme.statusDot}">${pct.toFixed(1)}%</text>`
    );
  });

  // Right macOS window: GitHub Overview
  elements.push(
    `  <rect x="${rightX}" y="${winTop}" width="${winW}" height="${winH}" rx="8" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1" />`,
    renderWindowHeader(
      "win-overview-head",
      rightX,
      winTop,
      winW,
      winHeaderH,
      rightTitle,
      theme
    )
  );

  const overviewRows = [
    { emoji: "⭐", label: "Total Stars", value: overview.totalStars },
    {
      emoji: "➕",
      label: allCommits ? "Total Commits" : "Past Year Commits",
      value: overview.totalCommits,
    },
    { emoji: "🔀", label: "Total PRs", value: overview.totalPRs },
    { emoji: "🚩", label: "Total Issues", value: overview.totalIssues },
    { emoji: "📦", label: "Contributed to", value: overview.contributedTo },
  ];

  overviewRows.forEach((row, idx) => {
    const centerY = bodyTop + ((idx + 0.5) * bodyH) / overviewRows.length;
    const textY = centerY + 4;

    elements.push(
      `  <text x="${rightX + 16}" y="${textY}" font-family="${escapeXml(MONO_FONT)}" font-size="12" fill="${theme.text}">${escapeXml(`${row.emoji}  ${row.label}`)}</text>`,
      `  <text x="${rightX + winW - 18}" y="${textY}" text-anchor="end" font-family="${escapeXml(MONO_FONT)}" font-size="12" font-weight="600" fill="${theme.statusDot}">${escapeXml(row.value.toLocaleString())}</text>`
    );
  });

  const height = winTop + winH + 22;

  return renderSvgFrame({
    width,
    height,
    title,
    theme,
    body: elements.filter(Boolean).join("\n"),
  });
}
