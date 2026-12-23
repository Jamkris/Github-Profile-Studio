export interface GitHubLanguageStat {
  name: string;
  percent: number;
  color: string;
}

export interface TimeOfDayCommits {
  morning: number;
  daytime: number;
  evening: number;
  night: number;
}

export interface GitHubOverviewStats {
  totalStars: number;
  totalCommits: number;
  totalPRs: number;
  totalIssues: number;
  contributedTo: number;
}

export interface GitHubActivitySnapshot {
  timeOfDay: TimeOfDayCommits;
  overview: GitHubOverviewStats;
}

export interface GitHubRepoSnapshot {
  name: string;
  description: string | null;
  stars: number;
  forks: number;
  release: string | null;
  language: string | null;
  languageColor: string | null;
  url: string;
}
