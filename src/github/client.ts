import type { ProfileConfig } from "../schema.js";
import type {
  GitHubActivitySnapshot,
  GitHubLanguageStat,
  GitHubRepoSnapshot,
} from "./types.js";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const GITHUB_REST_BASE = "https://api.github.com";

const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

interface GraphQLContributionDay {
  date: string;
  contributionCount: number;
  weekday: number;
}

interface GraphQLResponse {
  data?: {
    user?: {
      contributionsCollection?: {
        totalCommitContributions: number;
        totalPullRequestContributions: number;
        totalIssueContributions: number;
        contributionCalendar?: {
          weeks: Array<{
            contributionDays: GraphQLContributionDay[];
          }>;
        };
      };
      repositories?: {
        nodes: Array<{
          languages?: {
            edges: Array<{
              size: number;
              node: {
                name: string;
                color: string | null;
              };
            }>;
          };
        }>;
      };
    };
  };
  errors?: Array<{ message: string }>;
}

const ACTIVITY_QUERY = `
  query ProfileStudioActivity($login: String!, $from: DateTime!, $to: DateTime!) {
    user(login: $login) {
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalPullRequestContributions
        totalIssueContributions
        contributionCalendar {
          weeks {
            contributionDays {
              date
              contributionCount
              weekday
            }
          }
        }
      }
      repositories(
        first: 50
        ownerAffiliations: OWNER
        isFork: false
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        nodes {
          languages(first: 8, orderBy: { field: SIZE, direction: DESC }) {
            edges {
              size
              node {
                name
                color
              }
            }
          }
        }
      }
    }
  }
`;

function computeStreak(days: GraphQLContributionDay[]): number {
  if (days.length === 0) return 0;
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  let streak = 0;

  // Allow today to have 0 commits without breaking an active streak from yesterday
  let idx = sorted.length - 1;
  if (sorted[idx]?.contributionCount === 0 && idx > 0) {
    idx -= 1;
  }

  for (; idx >= 0; idx -= 1) {
    if (sorted[idx].contributionCount > 0) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

function computeMostActiveWeekday(days: GraphQLContributionDay[]): string | null {
  const totals = new Array<number>(7).fill(0);
  for (const day of days) {
    if (day.weekday >= 0 && day.weekday < 7) {
      totals[day.weekday] += day.contributionCount;
    }
  }
  const maxVal = Math.max(...totals);
  if (maxVal <= 0) return null;
  const bestIdx = totals.indexOf(maxVal);
  return DAY_NAMES[bestIdx] ?? null;
}

function aggregateLanguages(
  repos: NonNullable<
    NonNullable<GraphQLResponse["data"]>["user"]
  >["repositories"]
): GitHubLanguageStat[] {
  const totals = new Map<string, { size: number; color: string }>();

  for (const repo of repos?.nodes ?? []) {
    for (const edge of repo.languages?.edges ?? []) {
      const name = edge.node.name;
      const color = edge.node.color ?? "#8B949E";
      const prev = totals.get(name);
      totals.set(name, {
        size: (prev?.size ?? 0) + edge.size,
        color,
      });
    }
  }

  const grandTotal = Array.from(totals.values()).reduce(
    (sum, item) => sum + item.size,
    0
  );
  if (grandTotal <= 0) return [];

  const top = Array.from(totals.entries())
    .sort((a, b) => b[1].size - a[1].size)
    .slice(0, 5);

  const topTotal = top.reduce((sum, [, item]) => sum + item.size, 0);
  const percentages = top.map(([name, item]) => ({
    name,
    color: item.color,
    percent: Math.max(1, Math.round((item.size / topTotal) * 100)),
  }));

  // Normalize rounding drift so percentages sum cleanly to 100
  const sum = percentages.reduce((acc, item) => acc + item.percent, 0);
  if (percentages.length > 0 && sum !== 100) {
    percentages[0].percent = Math.max(1, percentages[0].percent + (100 - sum));
  }

  return percentages;
}

export async function fetchGitHubActivity(
  username: string,
  days: number,
  token?: string
): Promise<GitHubActivitySnapshot | null> {
  if (!token) {
    return null;
  }

  const to = new Date();
  const from = new Date(to.getTime() - days * 24 * 60 * 60 * 1000);

  const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "Github-Profile-Studio",
    },
    body: JSON.stringify({
      query: ACTIVITY_QUERY,
      variables: {
        login: username,
        from: from.toISOString(),
        to: to.toISOString(),
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL error (${response.status})`);
  }

  const payload = (await response.json()) as GraphQLResponse;
  if (payload.errors && payload.errors.length > 0) {
    throw new Error(payload.errors.map((e) => e.message).join("; "));
  }

  const user = payload.data?.user;
  const collection = user?.contributionsCollection;
  if (!collection) return null;

  const allDays = (collection.contributionCalendar?.weeks ?? []).flatMap(
    (w) => w.contributionDays
  );
  const streakDays = computeStreak(allDays);
  const activeWeekday = computeMostActiveWeekday(allDays);
  const languages = aggregateLanguages(user?.repositories);

  const highlights: string[] = [];
  if (activeWeekday) {
    highlights.push(`Most active day: ${activeWeekday}`);
  }
  const activeDaysCount = allDays.filter((d) => d.contributionCount > 0).length;
  if (allDays.length > 0) {
    highlights.push(
      `Active on ${activeDaysCount} of the last ${allDays.length} days`
    );
  }

  return {
    commits: collection.totalCommitContributions,
    pullRequests: collection.totalPullRequestContributions,
    issues: collection.totalIssueContributions,
    streakDays,
    languages,
    highlights,
  };
}

function extractOwnerAndRepo(
  project: ProfileConfig["projects"][number],
  defaultOwner: string
): { owner: string; repo: string } | null {
  if (project.repo && project.repo.includes("/")) {
    const [owner, repo] = project.repo.split("/");
    if (owner && repo) return { owner, repo };
  }

  try {
    const parsed = new URL(project.url);
    if (parsed.hostname === "github.com") {
      const parts = parsed.pathname.split("/").filter(Boolean);
      if (parts.length >= 2) {
        return { owner: parts[0], repo: parts[1] };
      }
    }
  } catch {
    // Ignore invalid URL
  }

  return { owner: defaultOwner, repo: project.name };
}

interface RestRepoResponse {
  name: string;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  html_url: string;
}

interface RestReleaseResponse {
  tag_name?: string;
}

interface RestTagResponse {
  name?: string;
}

async function fetchLatestReleaseTag(
  owner: string,
  repo: string,
  headers: Record<string, string>
): Promise<string | null> {
  try {
    const releaseRes = await fetch(
      `${GITHUB_REST_BASE}/repos/${owner}/${repo}/releases/latest`,
      { headers }
    );
    if (releaseRes.ok) {
      const release = (await releaseRes.json()) as RestReleaseResponse;
      if (release.tag_name) return release.tag_name;
    }

    const tagsRes = await fetch(
      `${GITHUB_REST_BASE}/repos/${owner}/${repo}/tags?per_page=1`,
      { headers }
    );
    if (tagsRes.ok) {
      const tags = (await tagsRes.json()) as RestTagResponse[];
      if (tags[0]?.name) return tags[0].name;
    }
  } catch {
    // Ignore release lookup errors and fall back to config.json
  }
  return null;
}

export async function fetchGitHubRepo(
  owner: string,
  repo: string,
  token?: string
): Promise<GitHubRepoSnapshot | null> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "Github-Profile-Studio",
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const [repoRes, releaseTag] = await Promise.all([
    fetch(`${GITHUB_REST_BASE}/repos/${owner}/${repo}`, { headers }),
    fetchLatestReleaseTag(owner, repo, headers),
  ]);

  if (!repoRes.ok) {
    return null;
  }

  const data = (await repoRes.json()) as RestRepoResponse;
  return {
    name: data.name,
    description: data.description,
    stars: data.stargazers_count,
    forks: data.forks_count,
    release: releaseTag,
    language: data.language,
    languageColor: null,
    url: data.html_url,
  };
}

export async function enrichConfigWithGitHub(
  config: ProfileConfig,
  options: { token?: string; offline?: boolean }
): Promise<{ config: ProfileConfig; syncedActivity: boolean; syncedProjects: number }> {
  if (options.offline) {
    return { config, syncedActivity: false, syncedProjects: 0 };
  }

  let nextActivity = { ...config.activity };
  let syncedActivity = false;

  if (config.activity.enabled && config.activity.sync) {
    try {
      const snapshot = await fetchGitHubActivity(
        config.profile.username,
        config.activity.days,
        options.token
      );
      if (snapshot) {
        nextActivity = {
          ...nextActivity,
          period: `Last ${config.activity.days} Days`,
          stats: {
            commits: snapshot.commits,
            pullRequests: snapshot.pullRequests,
            issues: snapshot.issues,
            streakDays: snapshot.streakDays,
          },
          languages:
            snapshot.languages.length > 0
              ? snapshot.languages
              : nextActivity.languages,
          highlights:
            nextActivity.highlights.length > 0
              ? nextActivity.highlights
              : snapshot.highlights,
        };
        syncedActivity = true;
      } else {
        console.warn(
          "[Github-Profile-Studio] GITHUB_TOKEN not set; using activity values from config.json."
        );
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : String(error);
      console.warn(
        `[Github-Profile-Studio] Activity sync skipped (${msg}); falling back to config.json.`
      );
    }
  }

  let syncedProjects = 0;
  const nextProjects = await Promise.all(
    config.projects.map(async (project) => {
      if (!project.sync) return project;
      const target = extractOwnerAndRepo(project, config.profile.username);
      if (!target) return project;

      try {
        const snapshot = await fetchGitHubRepo(
          target.owner,
          target.repo,
          options.token
        );
        if (!snapshot) return project;
        syncedProjects += 1;
        return {
          ...project,
          description: project.description || snapshot.description || "",
          language: snapshot.language ?? project.language,
          stars: snapshot.stars,
          forks: snapshot.forks,
          release: snapshot.release ?? project.release,
        };
      } catch {
        return project;
      }
    })
  );

  return {
    config: {
      ...config,
      activity: nextActivity,
      projects: nextProjects,
    },
    syncedActivity,
    syncedProjects,
  };
}
