import type { ProfileConfig, SectionKey } from "../schema.js";
import { toProjectSlug } from "./projects.js";

interface PictureBlockOptions {
  assetBase: string;
  name: string;
  alt: string;
  width?: string;
}

function buildPictureBlock({
  assetBase,
  name,
  alt,
  width,
}: PictureBlockOptions): string {
  const darkSrc = `${assetBase}/${name}-dark.svg`;
  const lightSrc = `${assetBase}/${name}-light.svg`;
  const widthAttr = width ? ` width="${width}"` : "";

  return [
    `<picture>`,
    `  <source media="(prefers-color-scheme: dark)" srcset="${darkSrc}" />`,
    `  <img alt="${alt}" src="${lightSrc}"${widthAttr} />`,
    `</picture>`,
  ].join("\n");
}

function buildInlineProjectCell(
  project: ProfileConfig["projects"][number],
  slug: string,
  assetBase: string
): string {
  const darkSrc = `${assetBase}/project/${slug}-dark.svg`;
  const lightSrc = `${assetBase}/project/${slug}-light.svg`;
  return `<a href="${project.url}"><picture><source media="(prefers-color-scheme: dark)" srcset="${darkSrc}" /><img alt="${project.name}" src="${lightSrc}" /></picture></a>`;
}

function buildProjectGroupBlock(
  heading: string,
  items: Array<{ project: ProfileConfig["projects"][number]; slug: string }>,
  assetBase: string
): string {
  const rows: string[] = [`## ${heading}`];

  for (let i = 0; i < items.length; i += 2) {
    const pair = items.slice(i, i + 2);
    const cells = pair.map(({ project, slug }) =>
      buildInlineProjectCell(project, slug, assetBase)
    );
    const aligns = pair.map(() => ":---");
    rows.push(`| ${cells.join(" | ")} |`);
    rows.push(`| ${aligns.join(" | ")} |`);
    if (i + 2 < items.length) {
      rows.push("");
    }
  }

  return rows.join("\n");
}

function buildProjectsSections(
  config: ProfileConfig,
  assetBase: string
): string[] {
  const indexed = config.projects.map((project, idx) => ({
    project,
    slug: toProjectSlug(project.name, idx),
  }));

  const ongoing = indexed.filter((item) => item.project.status === "ongoing");
  const archived = indexed.filter((item) => item.project.status === "archived");

  const sections: string[] = [];
  if (ongoing.length > 0) {
    sections.push(buildProjectGroupBlock("Ongoing Project", ongoing, assetBase));
  }
  if (archived.length > 0) {
    sections.push(
      buildProjectGroupBlock("Archived Project", archived, assetBase)
    );
  }
  return sections;
}

function buildActivitySection(
  config: ProfileConfig,
  assetBase: string
): string {
  const halfWidth = `${Math.floor((config.layout.width - 8) / 2)}px`;
  const commitsCard = buildPictureBlock({
    assetBase,
    name: "activity-commits",
    alt: "Commit Activity",
    width: halfWidth,
  });
  const overviewCard = buildPictureBlock({
    assetBase,
    name: "activity-overview",
    alt: "GitHub Overview",
    width: halfWidth,
  });
  return [`## ${config.activity.title}`, commitsCard, overviewCard].join("\n");
}

export function renderReadmeSnippet(
  config: ProfileConfig,
  renderedSections: Set<SectionKey>
): string {
  const { owner, name, branch } = config.repository;
  const assetBase = `https://github.com/${owner}/${name}/blob/${branch}/dist`;

  const sectionBlocks: string[] = [];

  for (const section of config.layout.order) {
    if (!renderedSections.has(section)) continue;

    if (section === "header") {
      sectionBlocks.push(
        buildPictureBlock({
          assetBase,
          name: "header",
          alt: `${config.profile.displayName} Profile Header`,
        })
      );
      continue;
    }

    if (section === "introduce") {
      sectionBlocks.push(
        [
          `## ${config.introduce.title}`,
          buildPictureBlock({
            assetBase,
            name: "introduce",
            alt: config.introduce.title,
          }),
        ].join("\n")
      );
      continue;
    }

    if (section === "timeline") {
      sectionBlocks.push(
        [
          `## ${config.timeline.title}`,
          buildPictureBlock({
            assetBase,
            name: "timeline",
            alt: config.timeline.title,
          }),
        ].join("\n")
      );
      continue;
    }

    if (section === "projects") {
      sectionBlocks.push(...buildProjectsSections(config, assetBase));
      continue;
    }

    if (section === "activity") {
      sectionBlocks.push(buildActivitySection(config, assetBase));
      continue;
    }

    if (section === "stack") {
      sectionBlocks.push(
        [
          `## Tech Stack`,
          buildPictureBlock({
            assetBase,
            name: "stack",
            alt: "Tech Stack",
          }),
        ].join("\n")
      );
    }
  }

  return `${sectionBlocks.join("\n\n<br />\n\n")}\n`;
}
