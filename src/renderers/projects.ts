import type { ProfileConfig } from "../schema.js";
import type { ThemeTokens } from "../themes/types.js";
import {
  escapeXml,
  estimateTextWidth,
  formatNumber,
  renderSvgFrame,
  wrapText,
} from "../utils/svg.js";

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
  const cardH = 122;
  const cardRadius = Math.min(theme.radius, 8);
  const labelBg = theme.mode === "dark" ? "#4B525D" : "#57606A";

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

    // Optional right-aligned language indicator on title row
    if (project.language) {
      const dotColor = project.languageColor ?? theme.accent;
      const langW = estimateTextWidth(project.language, 11, true);
      const langX = x + cardW - 16;
      elements.push(
        `  <circle cx="${langX - langW - 9}" cy="${y + 21.5}" r="3.5" fill="${dotColor}" />`,
        `  <text x="${langX}" y="${y + 25}" text-anchor="end" font-size="11" font-weight="500" fill="${theme.textSubtle}">${escapeXml(project.language)}</text>`
      );
    }

    // Description (up to 2 lines)
    const descLines = wrapText(project.description, cardW - 32, 12.5, 2);
    descLines.forEach((line, lineIdx) => {
      elements.push(
        `  <text x="${x + 16}" y="${y + 48 + lineIdx * 18}" font-size="12.5" font-weight="400" fill="${theme.textMuted}">${escapeXml(line)}</text>`
      );
    });

    // Bottom split badges: stars, forks, release
    const badgeY = y + cardH - 32;
    let badgeX = x + 16;
    const badgeGap = 6;

    const starsBadge = renderSplitBadge({
      id: `proj-stars-${idx}`,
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
        id: `proj-forks-${idx}`,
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
        id: `proj-rel-${idx}`,
        x: badgeX,
        y: badgeY,
        label: "release",
        value: project.release,
        labelBg,
        valueBg: "#2EA87E",
      });
      elements.push(releaseBadge.svg);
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
