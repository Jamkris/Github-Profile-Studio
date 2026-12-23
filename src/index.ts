import { buildProfile } from "./build.js";

async function main(): Promise<void> {
  const args = new Set(process.argv.slice(2));
  const offline =
    args.has("--offline") ||
    args.has("--no-sync") ||
    process.env.GPS_OFFLINE === "1";
  const token = process.env.GH_TOKEN ?? process.env.GITHUB_TOKEN;

  const result = await buildProfile({ token, offline });

  console.log(
    `[Github-Profile-Studio] Generated ${result.files.length} files in dist/ (activitySync=${result.syncedActivity}, projectsSynced=${result.syncedProjects}, offline=${offline}):`
  );
  for (const { filename } of result.files) {
    console.log(`  - dist/${filename}`);
  }
}

main().catch((error: unknown) => {
  console.error("[Github-Profile-Studio] Build failed:", error);
  process.exitCode = 1;
});
