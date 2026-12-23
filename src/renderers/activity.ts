import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import { escapeXml } from "../utils/svg.js";

const MONO_FONT =
  "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace";

const WIN_HEADER_H = 34;
const WIN_BODY_PAD_Y = 16;
const WIN_H = 196;

function renderMacWindowSvg(
  width: number,
  title: string,
  theme: ThemeTokens,
  clipId: string,
  body: string
): string {
  const cy = WIN_HEADER_H / 2;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${WIN_H}" viewBox="0 0 ${width} ${WIN_H}" role="img" aria-label="${escapeXml(title)}">`,
    `  <title>${escapeXml(title)}</title>`,
    `  <rect x="0.5" y="0.5" width="${width - 1}" height="${WIN_H - 1}" rx="8" fill="${theme.bg}" stroke="${theme.border}" stroke-width="1" />`,
    `  <clipPath id="${clipId}"><rect x="1" y="1" width="${width - 2}" height="${WIN_HEADER_H}" rx="7" /></clipPath>`,
    `  <rect x="1" y="1" width="${width - 2}" height="${WIN_HEADER_H}" fill="${theme.surface}" clip-path="url(#${clipId})" />`,
    `  <rect x="1" y="${WIN_HEADER_H / 2}" width="${width - 2}" height="${WIN_HEADER_H / 2}" fill="${theme.surface}" />`,
    `  <line x1="1" y1="${WIN_HEADER_H}" x2="${width - 1}" y2="${WIN_HEADER_H}" stroke="${theme.border}" stroke-width="1" />`,
    `  <circle cx="18" cy="${cy}" r="5.5" fill="#FF5F57" />`,
    `  <circle cx="36" cy="${cy}" r="5.5" fill="#FEBC2E" />`,
    `  <circle cx="54" cy="${cy}" r="5.5" fill="#28C840" />`,
    `  <text x="${width / 2}" y="${cy + 4.5}" text-anchor="middle" font-family="${escapeXml(MONO_FONT)}" font-size="12" fill="${theme.textMuted}">${escapeXml(title)}</text>`,
    body,
    `</svg>`,
    "",
  ].join("\n");
}

export function renderCommitActivityCard(
  config: ProfileConfig,
  theme: ThemeTokens,
  cardWidth = 412
): string {
  const { activityTitle, timeOfDay } = config.activity;
  const displayName = config.profile.displayName || config.profile.username;
  const title = activityTitle ?? `${displayName}'s Commit Activity`;

  const bodyTop = WIN_HEADER_H + WIN_BODY_PAD_Y;
  const bodyH = WIN_H - WIN_HEADER_H - WIN_BODY_PAD_Y * 2;

  const timeRows = [
    { emoji: "🌞", label: "Morning", count: timeOfDay.morning },
    { emoji: "🌆", label: "Daytime", count: timeOfDay.daytime },
    { emoji: "🌃", label: "Evening", count: timeOfDay.evening },
    { emoji: "🌙", label: "Night", count: timeOfDay.night },
  ];
  const totalTimeCommits = timeRows.reduce((sum, r) => sum + r.count, 0) || 1;

  const barStartX = 192;
  const pctRightX = cardWidth - 16;
  const barW = Math.max(60, pctRightX - 54 - barStartX);

  const elements: string[] = [];

  timeRows.forEach((row, idx) => {
    const pct = (row.count / totalTimeCommits) * 100;
    const centerY = bodyTop + ((idx + 0.5) * bodyH) / timeRows.length;
    const textY = centerY + 4;
    const barY = centerY - 5;
    const fillW =
      row.count > 0 ? Math.max(6, Math.min(barW, (barW * pct) / 100)) : 0;

    elements.push(
      `  <text x="16" y="${textY}" font-family="${escapeXml(MONO_FONT)}" font-size="11.5" fill="${theme.text}">${escapeXml(`${row.emoji} ${row.label}`)}</text>`,
      `  <text x="${barStartX - 10}" y="${textY}" text-anchor="end" font-family="${escapeXml(MONO_FONT)}" font-size="11" fill="${theme.textMuted}">${escapeXml(`${row.count.toLocaleString()} commits`)}</text>`,
      `  <rect x="${barStartX}" y="${barY}" width="${barW}" height="9" rx="4.5" fill="${theme.barTrack}" />`,
      fillW > 0
        ? `  <rect x="${barStartX}" y="${barY}" width="${fillW}" height="9" rx="4.5" fill="${theme.accent}" />`
        : "",
      `  <text x="${pctRightX}" y="${textY}" text-anchor="end" font-family="${escapeXml(MONO_FONT)}" font-size="11.5" font-weight="600" fill="${theme.statusDot}">${pct.toFixed(1)}%</text>`
    );
  });

  return renderMacWindowSvg(
    cardWidth,
    title,
    theme,
    "win-activity-head",
    elements.filter(Boolean).join("\n")
  );
}

export function renderOverviewCard(
  config: ProfileConfig,
  theme: ThemeTokens,
  cardWidth = 412
): string {
  const { overviewTitle, allCommits, overview } = config.activity;
  const displayName = config.profile.displayName || config.profile.username;
  const title = overviewTitle ?? `${displayName}'s GitHub Overview`;

  const bodyTop = WIN_HEADER_H + WIN_BODY_PAD_Y;
  const bodyH = WIN_H - WIN_HEADER_H - WIN_BODY_PAD_Y * 2;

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

  const elements: string[] = [];
  overviewRows.forEach((row, idx) => {
    const centerY = bodyTop + ((idx + 0.5) * bodyH) / overviewRows.length;
    const textY = centerY + 4;
    elements.push(
      `  <text x="18" y="${textY}" font-family="${escapeXml(MONO_FONT)}" font-size="12" fill="${theme.text}">${escapeXml(`${row.emoji}  ${row.label}`)}</text>`,
      `  <text x="${cardWidth - 18}" y="${textY}" text-anchor="end" font-family="${escapeXml(MONO_FONT)}" font-size="12" font-weight="600" fill="${theme.statusDot}">${escapeXml(row.value.toLocaleString())}</text>`
    );
  });

  return renderMacWindowSvg(
    cardWidth,
    title,
    theme,
    "win-overview-head",
    elements.join("\n")
  );
}
