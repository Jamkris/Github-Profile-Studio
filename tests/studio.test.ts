import { describe, it } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { loadConfig, type ThemePreset } from "../src/schema.js";
import { renderProfileBundle } from "../src/build.js";
import { escapeXml, estimateTextWidth, wrapText } from "../src/utils/svg.js";

const CONFIG_PATH = path.join(process.cwd(), "config.json");

describe("SVG utilities", () => {
  it("escapes XML special characters safely", () => {
    assert.equal(
      escapeXml(`<script>"hello" & 'world'</script>`),
      "&lt;script&gt;&quot;hello&quot; &amp; &apos;world&apos;&lt;/script&gt;"
    );
  });

  it("estimates wider width for Hangul than ASCII", () => {
    const asciiW = estimateTextWidth("hello", 14);
    const hangulW = estimateTextWidth("안녕하세요", 14);
    assert.ok(hangulW > asciiW);
  });

  it("wraps long text cleanly within maxLines", () => {
    const lines = wrapText(
      "One two three four five six seven eight nine ten eleven twelve",
      120,
      14,
      2
    );
    assert.equal(lines.length, 2);
    assert.ok(lines[1].endsWith("..."));
  });
});

describe("Profile config & theme rendering", () => {
  it("loads and validates root config.json", async () => {
    const config = await loadConfig(CONFIG_PATH);
    assert.ok(config.profile.username.length > 0);
    assert.ok(config.layout.width >= 600);
  });

  const presets: ThemePreset[] = [
    "minimal",
    "tokyo-night",
    "catppuccin",
    "terminal",
  ];

  for (const preset of presets) {
    it(`renders all light/dark SVGs and snippet for preset "${preset}"`, async () => {
      const config = await loadConfig(CONFIG_PATH);
      const bundle = renderProfileBundle(config, preset);

      assert.equal(bundle.files.length, 9);
      for (const file of bundle.files) {
        if (file.filename.endsWith(".svg")) {
          assert.ok(file.content.startsWith("<svg "));
          assert.ok(file.content.trimEnd().endsWith("</svg>"));
        }
      }
      assert.ok(bundle.snippet.includes("<picture>"));
      assert.ok(bundle.snippet.includes("prefers-color-scheme: dark"));
    });
  }

  it("respects custom layout.order in README snippet", async () => {
    const config = await loadConfig(CONFIG_PATH);
    const customConfig = {
      ...config,
      layout: {
        ...config.layout,
        order: ["projects", "header"] as typeof config.layout.order,
      },
    };
    const bundle = renderProfileBundle(customConfig);
    const projectsIdx = bundle.snippet.indexOf("projects-dark.svg");
    const headerIdx = bundle.snippet.indexOf("header-dark.svg");
    assert.ok(projectsIdx !== -1 && headerIdx !== -1);
    assert.ok(projectsIdx < headerIdx);
  });
});
