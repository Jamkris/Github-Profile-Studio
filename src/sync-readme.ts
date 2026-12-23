import { readFile } from "node:fs/promises";
import path from "node:path";
import { loadConfig } from "./schema.js";

const START_MARKER = "<!-- GPS:START -->";
const END_MARKER = "<!-- GPS:END -->";
const GITHUB_REST_BASE = "https://api.github.com";

interface GitHubFileResponse {
  sha: string;
  content: string;
  encoding: string;
}

function injectBetweenMarkers(existing: string, snippet: string): string {
  const block = `${START_MARKER}\n${snippet.trim()}\n${END_MARKER}`;
  const startIdx = existing.indexOf(START_MARKER);
  const endIdx = existing.indexOf(END_MARKER);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    return (
      existing.slice(0, startIdx) +
      block +
      existing.slice(endIdx + END_MARKER.length)
    );
  }

  return `${existing.trimEnd()}\n\n${block}\n`;
}

async function main(): Promise<void> {
  const token = process.env.PROFILE_TOKEN;
  const targetRepo = process.env.TARGET_REPO;

  if (!token || !targetRepo) {
    console.log(
      "[Github-Profile-Studio] Skipping profile README sync (set PROFILE_TOKEN and TARGET_REPO to enable)."
    );
    return;
  }

  const rootDir = process.cwd();
  const config = await loadConfig(path.join(rootDir, "config.json"));
  const snippet = await readFile(
    path.join(rootDir, "dist", "README-SNIPPET.md"),
    "utf-8"
  );

  const apiUrl = `${GITHUB_REST_BASE}/repos/${targetRepo}/contents/README.md`;
  const headers = {
    Authorization: `Bearer ${token}`,
    Accept: "application/vnd.github+json",
    "Content-Type": "application/json",
    "User-Agent": "Github-Profile-Studio",
  };

  const getRes = await fetch(apiUrl, { headers });
  if (!getRes.ok) {
    throw new Error(
      `Failed to fetch ${targetRepo}/README.md (${getRes.status})`
    );
  }

  const fileData = (await getRes.json()) as GitHubFileResponse;
  const currentContent = Buffer.from(fileData.content, "base64").toString(
    "utf-8"
  );
  const updatedContent = injectBetweenMarkers(currentContent, snippet);

  if (updatedContent === currentContent) {
    console.log(
      `[Github-Profile-Studio] ${targetRepo}/README.md is already up to date.`
    );
    return;
  }

  const putRes = await fetch(apiUrl, {
    method: "PUT",
    headers,
    body: JSON.stringify({
      message: `chore: update profile README via Github-Profile-Studio (${config.profile.username})`,
      content: Buffer.from(updatedContent, "utf-8").toString("base64"),
      sha: fileData.sha,
    }),
  });

  if (!putRes.ok) {
    throw new Error(
      `Failed to update ${targetRepo}/README.md (${putRes.status})`
    );
  }

  console.log(`[Github-Profile-Studio] Updated ${targetRepo}/README.md.`);
}

main().catch((error: unknown) => {
  console.error("[Github-Profile-Studio] README sync failed:", error);
  process.exitCode = 1;
});
