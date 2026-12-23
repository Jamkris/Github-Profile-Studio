import http from "node:http";
import { watch } from "node:fs";
import path from "node:path";
import { loadConfig, themePresetSchema, type ThemePreset } from "./schema.js";
import { renderProfileBundle } from "./build.js";
import { toProjectSlug } from "./renderers/projects.js";

const PORT = Number(process.env.PORT ?? 4173);
const ROOT_DIR = process.cwd();
const CONFIG_PATH = path.join(ROOT_DIR, "config.json");
const PRESETS: ThemePreset[] = ["minimal", "tokyo-night", "catppuccin", "terminal"];

const sseClients = new Set<http.ServerResponse>();

function broadcastReload(): void {
  for (const client of sseClients) {
    client.write(`data: reload\n\n`);
  }
}

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function buildPreviewHtml(
  preset: ThemePreset,
  mode: "light" | "dark",
  blocksHtml: string,
  snippet: string
): string {
  const isDark = mode === "dark";
  const pageBg = isDark ? "#0d1117" : "#ffffff";
  const panelBg = isDark ? "#161b22" : "#f6f8fa";
  const border = isDark ? "#30363d" : "#d0d7de";
  const text = isDark ? "#e6edf3" : "#1f2328";
  const muted = isDark ? "#8b949e" : "#59636e";

  const presetButtons = PRESETS.map((p) => {
    const active = p === preset;
    return `<a href="/?preset=${p}&mode=${mode}" class="btn ${active ? "active" : ""}">${p}</a>`;
  }).join("");

  const nextMode = isDark ? "light" : "dark";

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Github-Profile-Studio Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px 20px 60px;
      background: ${pageBg};
      color: ${text};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif;
    }
    .container { max-width: 880px; margin: 0 auto; }
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      padding: 12px 16px;
      margin-bottom: 24px;
      background: ${panelBg};
      border: 1px solid ${border};
      border-radius: 10px;
    }
    .brand { font-weight: 700; font-size: 14px; }
    .controls { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .btn {
      text-decoration: none;
      font-size: 12px;
      font-weight: 600;
      padding: 6px 10px;
      border-radius: 6px;
      border: 1px solid ${border};
      color: ${text};
      background: ${pageBg};
      cursor: pointer;
    }
    .btn.active {
      border-color: #2f81f7;
      color: #2f81f7;
    }
    .stack { display: flex; flex-direction: column; gap: 18px; }
    .card-wrap svg { max-width: 100%; height: auto; display: block; }
    .two-col-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }
    @media (max-width: 680px) {
      .two-col-grid { grid-template-columns: 1fr; }
    }
    .two-col-grid a { display: block; text-decoration: none; transition: transform 0.12s ease; }
    .two-col-grid a:hover { transform: translateY(-2px); }
    .two-col-grid svg { width: 100%; height: auto; display: block; }
    .snippet-box {
      margin-top: 28px;
      padding: 16px;
      background: ${panelBg};
      border: 1px solid ${border};
      border-radius: 10px;
    }
    .snippet-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
      font-size: 13px;
      font-weight: 600;
      color: ${muted};
    }
    pre {
      margin: 0;
      padding: 12px;
      overflow-x: auto;
      background: ${pageBg};
      border: 1px solid ${border};
      border-radius: 8px;
      font-size: 12px;
      line-height: 1.5;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="toolbar">
      <div class="brand">Github-Profile-Studio · Live Preview</div>
      <div class="controls">
        ${presetButtons}
        <a href="/?preset=${preset}&mode=${nextMode}" class="btn">${isDark ? "Switch to Light" : "Switch to Dark"}</a>
      </div>
    </div>
    <div class="stack">
      ${blocksHtml}
    </div>
    <div class="snippet-box">
      <div class="snippet-head">
        <span>Generated README-SNIPPET.md</span>
        <button class="btn" id="copy-btn">Copy Snippet</button>
      </div>
      <pre id="snippet-code">${escapeHtml(snippet)}</pre>
    </div>
  </div>
  <script>
    const btn = document.getElementById("copy-btn");
    btn?.addEventListener("click", async () => {
      const text = document.getElementById("snippet-code")?.textContent ?? "";
      await navigator.clipboard.writeText(text);
      btn.textContent = "Copied!";
      setTimeout(() => { btn.textContent = "Copy Snippet"; }, 1500);
    });
    const es = new EventSource("/events");
    es.onmessage = (e) => { if (e.data === "reload") location.reload(); };
  </script>
</body>
</html>`;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${PORT}`);

  if (url.pathname === "/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write(": connected\n\n");
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
    return;
  }

  try {
    const config = await loadConfig(CONFIG_PATH);
    const presetParam = url.searchParams.get("preset");
    const parsedPreset = themePresetSchema.safeParse(presetParam);
    const preset: ThemePreset = parsedPreset.success
      ? parsedPreset.data
      : config.theme.preset;
    const mode = url.searchParams.get("mode") === "light" ? "light" : "dark";

    const bundle = renderProfileBundle(config, preset);
    const fileMap = new Map(bundle.files.map((f) => [f.filename, f.content]));

    const blocksHtml = bundle.renderedSections
      .map((section) => {
        if (section === "activity") {
          const commitsSvg = fileMap.get(`activity-commits-${mode}.svg`) ?? "";
          const overviewSvg = fileMap.get(`activity-overview-${mode}.svg`) ?? "";
          return `<div class="two-col-grid"><div>${commitsSvg}</div><div>${overviewSvg}</div></div>`;
        }
        if (section === "projects") {
          const cards = config.projects
            .map((project, idx) => {
              const slug = toProjectSlug(project.name, idx);
              const svg = fileMap.get(`project/${slug}-${mode}.svg`) ?? "";
              if (!svg) return "";
              return `<a href="${escapeHtml(project.url)}" target="_blank" rel="noreferrer">${svg}</a>`;
            })
            .filter(Boolean)
            .join("\n");
          return `<div class="two-col-grid">${cards}</div>`;
        }
        const svg = fileMap.get(`${section}-${mode}.svg`) ?? "";
        return svg ? `<div class="card-wrap">${svg}</div>` : "";
      })
      .filter(Boolean)
      .join("\n");

    const html = buildPreviewHtml(preset, mode, blocksHtml, bundle.snippet);
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(html);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    res.writeHead(500, { "Content-Type": "text/plain; charset=utf-8" });
    res.end(`Preview error:\n${message}`);
  }
});

let debounceTimer: NodeJS.Timeout | undefined;
watch(CONFIG_PATH, () => {
  clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    console.log("[Github-Profile-Studio] config.json changed — reloading preview...");
    broadcastReload();
  }, 150);
});

server.listen(PORT, () => {
  console.log(
    `[Github-Profile-Studio] Live preview running at http://localhost:${PORT}`
  );
  console.log("  Edit config.json to see changes automatically.");
});
