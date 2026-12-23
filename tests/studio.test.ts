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
    assert.ok(config.introduce.paragraphs.length > 0);
    assert.ok(config.timeline.items.length > 0);
    assert.ok(config.activity.timeOfDay.morning >= 0);
    assert.ok(config.activity.overview.totalStars >= 0);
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

      // 6 single/split cards * 2 modes + individual project cards * 2 modes + README-SNIPPET.md
      const expectedFiles = 6 * 2 + config.projects.length * 2 + 1;
      assert.equal(bundle.files.length, expectedFiles);
      for (const file of bundle.files) {
        if (file.filename.endsWith(".svg")) {
          assert.ok(file.content.startsWith("<svg "));
          assert.ok(file.content.trimEnd().endsWith("</svg>"));
        }
      }

      const commitsDark = bundle.files.find(
        (f) => f.filename === "activity-commits-dark.svg"
      );
      assert.ok(commitsDark?.content.includes("Morning"));
      assert.ok(commitsDark?.content.includes("Daytime"));

      const overviewDark = bundle.files.find(
        (f) => f.filename === "activity-overview-dark.svg"
      );
      assert.ok(overviewDark?.content.includes("Total Stars"));
      assert.ok(overviewDark?.content.includes("Total Commits"));

      const introduceDark = bundle.files.find(
        (f) => f.filename === "introduce-dark.svg"
      );
      const introWidthMatch = introduceDark?.content.match(/width="(\d+)"/);
      assert.ok(
        introWidthMatch && Number(introWidthMatch[1]) < config.layout.width
      );

      const timelineDark = bundle.files.find(
        (f) => f.filename === "timeline-dark.svg"
      );
      assert.ok(timelineDark?.content.includes("@missgoAuctionTeam"));

      const projectDark = bundle.files.find(
        (f) => f.filename === "project/everything-gemini-code-dark.svg"
      );
      assert.ok(projectDark?.content.includes(">stars<"));
      assert.ok(projectDark?.content.includes(">forks<"));
      assert.ok(projectDark?.content.includes(">release<"));
      assert.ok(projectDark?.content.includes("v1.3.15"));
      assert.ok(!projectDark?.content.includes('stroke-width="1"'));

      assert.ok(bundle.snippet.includes("## Introduce"));
      assert.ok(bundle.snippet.includes("## TimeLine"));
      assert.ok(bundle.snippet.includes("## Ongoing Project"));
      assert.ok(bundle.snippet.includes("## Archived Project"));
      assert.ok(bundle.snippet.includes("## Activity & Overview"));
      assert.ok(bundle.snippet.includes("introduce-dark.svg"));
      assert.ok(bundle.snippet.includes("timeline-dark.svg"));
      assert.ok(bundle.snippet.includes("activity-commits-dark.svg"));
      assert.ok(bundle.snippet.includes("activity-overview-dark.svg"));
      assert.ok(
        bundle.snippet.includes(
          "https://github.com/Jamkris/Github-Profile-Studio/blob/main/dist/project/everything-gemini-code-dark.svg"
        )
      );
      assert.ok(
        bundle.snippet.includes(
          '<a href="https://github.com/Jamkris/everything-gemini-code">'
        )
      );
      assert.ok(bundle.snippet.includes("| :--- | :--- |"));
      assert.ok(bundle.snippet.includes("<picture>"));
      assert.ok(bundle.snippet.includes("prefers-color-scheme: dark"));
    });
  }

  it("supports projectBordered option in theme and per-project override", async () => {
    const config = await loadConfig(CONFIG_PATH);
    const borderedBundle = renderProfileBundle({
      ...config,
      theme: { ...config.theme, projectBordered: true },
    });
    const borderedCard = borderedBundle.files.find(
      (f) => f.filename === "project/everything-gemini-code-dark.svg"
    );
    assert.ok(borderedCard?.content.includes('stroke-width="1"'));
    assert.ok(borderedCard?.content.includes('height="122"'));
  });

  it("respects custom layout.order in README snippet", async () => {
    const config = await loadConfig(CONFIG_PATH);
    const customConfig = {
      ...config,
      layout: {
        ...config.layout,
        order: ["timeline", "introduce", "header"] as typeof config.layout.order,
      },
    };
    const bundle = renderProfileBundle(customConfig);
    const timelineIdx = bundle.snippet.indexOf("timeline-dark.svg");
    const introIdx = bundle.snippet.indexOf("introduce-dark.svg");
    const headerIdx = bundle.snippet.indexOf("header-dark.svg");
    assert.ok(timelineIdx !== -1 && introIdx !== -1 && headerIdx !== -1);
    assert.ok(timelineIdx < introIdx && introIdx < headerIdx);
  });
});
