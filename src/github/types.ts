export interface GitHubLanguageStat {
  name: string;
  percent: number;
  color: string;
}

export interface GitHubActivitySnapshot {
  commits: number;
  pullRequests: number;
  issues: number;
  streakDays: number;
  languages: GitHubLanguageStat[];
  highlights: string[];
}

export interface GitHubRepoSnapshot {
  name: string;
  description: string | null;
  stars: number;
  language: string | null;
  languageColor: string | null;
  url: string;
}
