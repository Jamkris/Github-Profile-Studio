import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import {
  loadConfig,
  type ProfileConfig,
  type SectionKey,
  type ThemePreset,
} from "./schema.js";
import { resolveThemes } from "./themes/index.js";
import { enrichConfigWithGitHub } from "./github/client.js";
import { renderHeaderCard } from "./renderers/header.js";
import { renderIntroduceCard } from "./renderers/introduce.js";
import { renderTimelineCard } from "./renderers/timeline.js";
import { renderActivityCard } from "./renderers/activity.js";
import { renderStackCard } from "./renderers/stack.js";
import { renderProjectCard, toProjectSlug } from "./renderers/projects.js";
import { renderReadmeSnippet } from "./renderers/readme.js";

export interface GeneratedFile {
  filename: string;
  content: string;
}

export interface RenderedBundle {
  files: GeneratedFile[];
  renderedSections: SectionKey[];
  snippet: string;
}

export function renderProfileBundle(
  config: ProfileConfig,
  presetOverride?: ThemePreset
): RenderedBundle {
  const themes = resolveThemes(config.theme, presetOverride);
  const renderedSections = new Set<SectionKey>();
  const files: GeneratedFile[] = [];
  const projectCardWidth = Math.floor((config.layout.width - 14) / 2);

  for (const mode of ["light", "dark"] as const) {
    const theme = themes[mode];

    files.push({
      filename: `header-${mode}.svg`,
      content: renderHeaderCard(config, theme),
    });
    renderedSections.add("header");

    if (config.introduce.enabled && config.introduce.paragraphs.length > 0) {
      files.push({
        filename: `introduce-${mode}.svg`,
        content: renderIntroduceCard(config, theme),
      });
      renderedSections.add("introduce");
    }

    if (config.timeline.enabled && config.timeline.items.length > 0) {
      files.push({
        filename: `timeline-${mode}.svg`,
        content: renderTimelineCard(config, theme),
      });
      renderedSections.add("timeline");
    }

    if (config.activity.enabled) {
      files.push({
        filename: `activity-${mode}.svg`,
        content: renderActivityCard(config, theme),
      });
      renderedSections.add("activity");
    }

    if (config.techStack.length > 0) {
      files.push({
        filename: `stack-${mode}.svg`,
        content: renderStackCard(config, theme),
      });
      renderedSections.add("stack");
    }

    if (config.projects.length > 0) {
      config.projects.forEach((project, idx) => {
        const slug = toProjectSlug(project.name, idx);
        files.push({
          filename: `project/${slug}-${mode}.svg`,
          content: renderProjectCard(project, theme, projectCardWidth),
        });
      });
      renderedSections.add("projects");
    }
  }

  const snippet = renderReadmeSnippet(config, renderedSections);
  files.push({
    filename: "README-SNIPPET.md",
    content: snippet,
  });

  const orderedSections = config.layout.order.filter((key) =>
    renderedSections.has(key)
  );

  return {
    files,
    renderedSections: orderedSections,
    snippet,
  };
}

export interface BuildOptions {
  rootDir?: string;
  token?: string;
  offline?: boolean;
}

export interface BuildResult {
  config: ProfileConfig;
  files: GeneratedFile[];
  syncedActivity: boolean;
  syncedProjects: number;
}

export async function buildProfile(
  options: BuildOptions = {}
): Promise<BuildResult> {
  const rootDir = options.rootDir ?? process.cwd();
  const configPath = path.join(rootDir, "config.json");
  const distDir = path.join(rootDir, "dist");
  const projectDistDir = path.join(distDir, "project");

  const rawConfig = await loadConfig(configPath);
  const { config, syncedActivity, syncedProjects } =
    await enrichConfigWithGitHub(rawConfig, {
      token: options.token,
      offline: options.offline,
    });

  const bundle = renderProfileBundle(config);

  // Clean old combined projects SVGs and refresh dist/project/
  await mkdir(distDir, { recursive: true });
  await Promise.all([
    rm(path.join(distDir, "projects-light.svg"), { force: true }),
    rm(path.join(distDir, "projects-dark.svg"), { force: true }),
    rm(projectDistDir, { recursive: true, force: true }),
  ]);

  await Promise.all(
    bundle.files.map(async ({ filename, content }) => {
      const target = path.join(distDir, filename);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, content, "utf-8");
    })
  );

  return {
    config,
    files: bundle.files,
    syncedActivity,
    syncedProjects,
  };
}
