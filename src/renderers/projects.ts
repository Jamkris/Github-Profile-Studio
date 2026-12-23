import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  formatNumber,
  renderSvgFrame,
  wrapText,
} from "../utils/svg.js";

export type ProjectItem = ProfileConfig["projects"][number];

interface SplitBadgeOptions {
  id: string;
  x: number;
  y: number;
  label: string;
  value: string;
  labelBg: string;
  valueBg: string;
}

function renderSplitBadge({
  id,
  x,
  y,
  label,
  value,
  labelBg,
  valueBg,
}: SplitBadgeOptions): { svg: string; width: number } {
  const height = 20;
  const padX = 7;
  const labelW = estimateTextWidth(label, 11, false) + padX * 2;
  const valueW = estimateTextWidth(value, 11, true) + padX * 2;
  const totalW = labelW + valueW;

  const svg = [
    `  <clipPath id="${id}"><rect x="${x}" y="${y}" width="${totalW}" height="${height}" rx="4" /></clipPath>`,
    `  <g clip-path="url(#${id})">`,
    `    <rect x="${x}" y="${y}" width="${labelW}" height="${height}" fill="${labelBg}" />`,
    `    <rect x="${x + labelW}" y="${y}" width="${valueW}" height="${height}" fill="${valueBg}" />`,
    `    <text x="${x + labelW / 2}" y="${y + 13.5}" text-anchor="middle" font-size="11" font-weight="500" fill="#FFFFFF">${escapeXml(label)}</text>`,
    `    <text x="${x + labelW + valueW / 2}" y="${y + 13.5}" text-anchor="middle" font-size="11" font-weight="700" fill="#FFFFFF">${escapeXml(value)}</text>`,
    `  </g>`,
  ].join("\n");

  return { svg, width: totalW };
}

export function toProjectSlug(name: string, index: number): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `project-${index}`;
}

export function renderProjectCard(
  project: ProjectItem,
  theme: ThemeTokens,
  cardWidth = 412,
  bordered = false
): string {
  const cardH = bordered ? 122 : 94;
  const padLeft = bordered ? 18 : 0;
  const padRight = bordered ? 18 : 12;
  const titleY = bordered ? 30 : 15;
  const labelBg = theme.mode === "dark" ? "#4B525D" : "#57606A";
  const elements: string[] = [];

  // Title
  elements.push(
    `  <text x="${padLeft}" y="${titleY}" font-size="15" font-weight="700" fill="${theme.accent}">${escapeXml(project.name)}</text>`
  );

  // Optional right-aligned language indicator
  if (project.language) {
    const dotColor = project.languageColor ?? theme.accent;
    const langW = estimateTextWidth(project.language, 11.5, true);
    const langX = cardWidth - padRight;
    elements.push(
      `  <circle cx="${langX - langW - 9}" cy="${titleY - 4.5}" r="3.5" fill="${dotColor}" />`,
      `  <text x="${langX}" y="${titleY - 1}" text-anchor="end" font-size="11.5" font-weight="500" fill="${theme.textSubtle}">${escapeXml(project.language)}</text>`
    );
  }

  // Description (up to 2 lines)
  const descLines = wrapText(
    project.description,
    cardWidth - padLeft - padRight,
    12.5,
    2
  );
  descLines.forEach((line, lineIdx) => {
    elements.push(
      `  <text x="${padLeft}" y="${titleY + 23 + lineIdx * 18}" font-size="12.5" font-weight="400" fill="${theme.textMuted}">${escapeXml(line)}</text>`
    );
  });

  // Bottom split badges: stars, forks, release
  const badgeY = bordered ? cardH - 32 : cardH - 22;
  let badgeX = padLeft;
  const badgeGap = 6;

  const starsBadge = renderSplitBadge({
    id: "badge-stars",
    x: badgeX,
    y: badgeY,
    label: "stars",
    value: formatNumber(project.stars),
    labelBg,
    valueBg: "#E59819",
  });
  elements.push(starsBadge.svg);
  badgeX += starsBadge.width + badgeGap;

  if (project.showForks && project.forks !== undefined) {
    const forksBadge = renderSplitBadge({
      id: "badge-forks",
      x: badgeX,
      y: badgeY,
      label: "forks",
      value: formatNumber(project.forks),
      labelBg,
      valueBg: "#4C8BF5",
    });
    elements.push(forksBadge.svg);
    badgeX += forksBadge.width + badgeGap;
  }

  if (project.release) {
    const releaseBadge = renderSplitBadge({
      id: "badge-release",
      x: badgeX,
      y: badgeY,
      label: "release",
      value: project.release,
      labelBg,
      valueBg: "#2EA87E",
    });
    elements.push(releaseBadge.svg);
  }

  return renderSvgFrame({
    width: cardWidth,
    height: cardH,
    title: project.name,
    theme,
    body: elements.join("\n"),
    bordered,
  });
}
