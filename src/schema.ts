import { readFile } from "node:fs/promises";
import { z } from "zod";

const hexColorSchema = z
  .string()
  .regex(/^#[0-9A-Fa-f]{6}$/, "Must be a 6-digit hex color (e.g. #2F81F7)");

export const sectionKeySchema = z.enum([
  "header",
  "introduce",
  "timeline",
  "activity",
  "stack",
  "projects",
]);
export type SectionKey = z.infer<typeof sectionKeySchema>;

export const themePresetSchema = z.enum([
  "minimal",
  "tokyo-night",
  "catppuccin",
  "terminal",
]);
export type ThemePreset = z.infer<typeof themePresetSchema>;

export const profileConfigSchema = z.object({
  $schema: z.string().optional(),
  repository: z.object({
    owner: z.string().min(1),
    name: z.string().min(1),
    branch: z.string().min(1).default("main"),
  }),
  profile: z.object({
    username: z.string().min(1),
    displayName: z.string().min(1),
    role: z.string().optional(),
    bio: z.string().optional(),
    location: z.string().optional(),
    status: z.string().optional(),
  }),
  introduce: z
    .object({
      enabled: z.boolean().default(true),
      title: z.string().default("Introduce"),
      italic: z.boolean().default(true),
      paragraphs: z.array(z.array(z.string().min(1))).default([]),
    })
    .default({}),
  timeline: z
    .object({
      enabled: z.boolean().default(true),
      title: z.string().default("Activity"),
      items: z
        .array(
          z.object({
            period: z.string().min(1),
            title: z.string().min(1),
            description: z.string().optional(),
            current: z.boolean().default(false),
          })
        )
        .default([]),
    })
    .default({}),
  theme: z
    .object({
      preset: themePresetSchema.default("minimal"),
      accentColor: hexColorSchema.optional(),
      borderRadius: z.number().min(0).max(24).default(12),
      bordered: z.boolean().default(false),
      projectBordered: z.boolean().default(false),
    })
    .default({}),
  links: z
    .array(
      z.object({
        label: z.string().min(1),
        url: z.string().url(),
      })
    )
    .default([]),
  activity: z
    .object({
      enabled: z.boolean().default(true),
      sync: z.boolean().default(true),
      title: z.string().default("Activity & Overview"),
      activityTitle: z.string().optional(),
      overviewTitle: z.string().optional(),
      timezone: z.string().default("Asia/Seoul"),
      allCommits: z.boolean().default(true),
      timeOfDay: z
        .object({
          morning: z.number().min(0).default(0),
          daytime: z.number().min(0).default(0),
          evening: z.number().min(0).default(0),
          night: z.number().min(0).default(0),
        })
        .default({}),
      overview: z
        .object({
          totalStars: z.number().min(0).default(0),
          totalCommits: z.number().min(0).default(0),
          totalPRs: z.number().min(0).default(0),
          totalIssues: z.number().min(0).default(0),
          contributedTo: z.number().min(0).default(0),
        })
        .default({}),
    })
    .default({}),
  techStack: z
    .array(
      z.object({
        category: z.string().min(1),
        items: z.array(z.string().min(1)),
      })
    )
    .default([]),
  projects: z
    .array(
      z.object({
        repo: z.string().optional(),
        name: z.string().min(1),
        description: z.string().default(""),
        status: z.enum(["ongoing", "archived"]).default("ongoing"),
        language: z.string().optional(),
        stars: z.number().min(0).default(0),
        forks: z.number().min(0).optional(),
        release: z.string().optional(),
        showForks: z.boolean().default(true),
        bordered: z.boolean().optional(),
        sync: z.boolean().default(true),
        url: z.string().url(),
      })
    )
    .default([]),
  layout: z
    .object({
      width: z.number().min(600).max(1200).default(840),
      order: z
        .array(sectionKeySchema)
        .default([
          "header",
          "introduce",
          "timeline",
          "activity",
          "stack",
          "projects",
        ]),
    })
    .default({}),
});

export type ProfileConfig = z.infer<typeof profileConfigSchema>;

export async function loadConfig(configPath: string): Promise<ProfileConfig> {
  const raw = await readFile(configPath, "utf-8");
  const parsed: unknown = JSON.parse(raw);
  return profileConfigSchema.parse(parsed);
}
