import type { ProfileConfig } from "../schema.js";
import type {
  GitHubActivitySnapshot,
  GitHubRepoSnapshot,
  TimeOfDayCommits,
} from "./types.js";

const GITHUB_GRAPHQL_ENDPOINT = "https://api.github.com/graphql";
const GITHUB_REST_BASE = "https://api.github.com";

const USER_INFO_QUERY = `
  query {
    viewer {
      login
      id
      name
    }
  }
`;

const OVERVIEW_QUERY = `
  query {
    viewer {
      name
      login
      contributionsCollection {
        totalCommitContributions
      }
      repositoriesContributedTo(first: 1, contributionTypes: [COMMIT, ISSUE, PULL_REQUEST, REPOSITORY]) {
        totalCount
      }
      pullRequests(first: 1) {
        totalCount
      }
      issues(first: 1) {
        totalCount
      }
      repositories(first: 100, ownerAffiliations: OWNER, isFork: false, orderBy: {direction: DESC, field: STARGAZERS}) {
        nodes {
          stargazers {
            totalCount
          }
        }
      }
    }
  }
`;

function createContributedRepoQuery(username: string): string {
  return `
    query {
      user(login: "${username}") {
        repositoriesContributedTo(last: 100, includeUserRepositories: true) {
          nodes {
            isFork
            name
            owner {
              login
            }
          }
        }
      }
    }
  `;
}

function createCommitHistoryQuery(
  id: string,
  name: string,
  owner: string
): string {
  return `
    query {
      repository(owner: "${owner}", name: "${name}") {
        defaultBranchRef {
          target {
            ... on Commit {
              history(first: 100, author: { id: "${id}" }) {
                edges {
                  node {
                    committedDate
                  }
                }
              }
            }
          }
        }
      }
    }
  `;
}

async function graphqlRequest<T>(query: string, token: string): Promise<T> {
  const response = await fetch(GITHUB_GRAPHQL_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "Github-Profile-Studio",
    },
    body: JSON.stringify({ query }),
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL error (${response.status})`);
  }

  const payload = (await response.json()) as {
    data?: T;
    errors?: Array<{ message: string }>;
  };

  if (payload.errors && payload.errors.length > 0) {
    throw new Error(payload.errors.map((e) => e.message).join("; "));
  }

  if (!payload.data) {
    throw new Error("GitHub GraphQL returned empty data");
  }

  return payload.data;
}

async function fetchTotalCommitsCount(
  login: string,
  token: string
): Promise<number> {
  const res = await fetch(
    `${GITHUB_REST_BASE}/search/commits?q=author:${encodeURIComponent(login)}`,
    {
      headers: {
        "Content-Type": "application/json",
        Accept: "application/vnd.github.cloak-preview",
        Authorization: `Bearer ${token}`,
        "User-Agent": "Github-Profile-Studio",
      },
    }
  );
  if (!res.ok) return 0;
  const data = (await res.json()) as { total_count?: number };
  return data.total_count ?? 0;
}

interface ViewerInfoResponse {
  viewer: { login: string; id: string; name: string | null };
}

interface ContributedReposResponse {
  user: {
    repositoriesContributedTo: {
      nodes: Array<{
        isFork: boolean;
        name: string;
        owner: { login: string };
      }>;
    };
  };
}

interface CommitHistoryResponse {
  repository?: {
    defaultBranchRef?: {
      target?: {
        history?: {
          edges?: Array<{ node: { committedDate: string } }>;
        };
      };
    };
  };
}

interface OverviewResponse {
  viewer: {
    name: string | null;
    login: string;
    contributionsCollection: { totalCommitContributions: number };
    repositoriesContributedTo: { totalCount: number };
    pullRequests: { totalCount: number };
    issues: { totalCount: number };
    repositories: {
      nodes: Array<{ stargazers: { totalCount: number } }>;
    };
  };
}

export async function fetchGitHubActivity(
  options: { timezone: string; allCommits: boolean },
  token?: string
): Promise<GitHubActivitySnapshot | null> {
  if (!token) {
    return null;
  }

  const [viewerData, overviewData] = await Promise.all([
    graphqlRequest<ViewerInfoResponse>(USER_INFO_QUERY, token),
    graphqlRequest<OverviewResponse>(OVERVIEW_QUERY, token),
  ]);

  const { login, id } = viewerData.viewer;

  // Time-of-day commit breakdown (Morning / Daytime / Evening / Night)
  const repoData = await graphqlRequest<ContributedReposResponse>(
    createContributedRepoQuery(login),
    token
  );
  const repos = repoData.user.repositoriesContributedTo.nodes.filter(
    (r) => !r.isFork
  );

  const commitResponses = await Promise.all(
    repos.map((repo) =>
      graphqlRequest<CommitHistoryResponse>(
        createCommitHistoryQuery(id, repo.name, repo.owner.login),
        token
      ).catch(() => null)
    )
  );

  const timeOfDay: TimeOfDayCommits = {
    morning: 0,
    daytime: 0,
    evening: 0,
    night: 0,
  };

  for (const res of commitResponses) {
    const edges =
      res?.repository?.defaultBranchRef?.target?.history?.edges ?? [];
    for (const edge of edges) {
      const hourStr = new Date(edge.node.committedDate)
        .toLocaleTimeString("en-US", {
          hour12: false,
          timeZone: options.timezone,
        })
        .split(":")[0];
      const hour = Number.parseInt(hourStr ?? "0", 10);

      if (hour >= 6 && hour < 12) timeOfDay.morning += 1;
      else if (hour >= 12 && hour < 18) timeOfDay.daytime += 1;
      else if (hour >= 18 && hour < 24) timeOfDay.evening += 1;
      else timeOfDay.night += 1;
    }
  }

  // Overview stats
  const viewer = overviewData.viewer;
  const totalStars = viewer.repositories.nodes.reduce(
    (sum, repo) => sum + repo.stargazers.totalCount,
    0
  );

  let totalCommits = viewer.contributionsCollection.totalCommitContributions;
  if (options.allCommits) {
    const allCount = await fetchTotalCommitsCount(viewer.login, token);
    if (allCount > 0) totalCommits = allCount;
  }

  return {
    timeOfDay,
    overview: {
      totalStars,
      totalCommits,
      totalPRs: viewer.pullRequests.totalCount,
      totalIssues: viewer.issues.totalCount,
      contributedTo: viewer.repositoriesContributedTo.totalCount,
    },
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
): Promise<{
  config: ProfileConfig;
  syncedActivity: boolean;
  syncedProjects: number;
}> {
  if (options.offline) {
    return { config, syncedActivity: false, syncedProjects: 0 };
  }

  let nextActivity = { ...config.activity };
  let syncedActivity = false;

  if (config.activity.enabled && config.activity.sync) {
    try {
      const snapshot = await fetchGitHubActivity(
        {
          timezone: config.activity.timezone,
          allCommits: config.activity.allCommits,
        },
        options.token
      );
      if (snapshot) {
        const hasCommits =
          snapshot.timeOfDay.morning +
            snapshot.timeOfDay.daytime +
            snapshot.timeOfDay.evening +
            snapshot.timeOfDay.night >
          0;
        nextActivity = {
          ...nextActivity,
          timeOfDay: hasCommits ? snapshot.timeOfDay : nextActivity.timeOfDay,
          overview: snapshot.overview,
        };
        syncedActivity = true;
      } else {
        console.warn(
          "[Github-Profile-Studio] GH_TOKEN/GITHUB_TOKEN not set; using activity & overview values from config.json."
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
