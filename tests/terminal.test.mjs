import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { APP_META, PROFILE, CATEGORIES, PROJECTS, SKILL_GROUPS } from "../src/data.js";
import {
  COMMANDS,
  buildVirtualFs,
  executeCommand,
  getCompletions,
  validateConfig
} from "../src/terminal.js";
import { buildArtifacts } from "../scripts/sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const testData = {
  appMeta: APP_META,
  profile: PROFILE,
  categories: CATEGORIES,
  projects: PROJECTS,
  skillGroups: SKILL_GROUPS
};

function makeContext(overrides = {}) {
  return {
    data: testData,
    state: {
      theme: "dark",
      scanlines: "on",
      activeCategory: "all",
      ...overrides
    }
  };
}

test("APP_META version matches package.json and CHANGELOG.md", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(APP_META.version, pkg.version);
  assert.ok(APP_META.releases.length >= 1);
  assert.equal(APP_META.releases[0].version, pkg.version);
});

test("help lists every registered command and supports single-command lookup", () => {
  const fullHelp = executeCommand("help", makeContext());
  const joined = fullHelp.lines.map((l) => l.text).join("\n");
  for (const cmd of COMMANDS) {
    assert.ok(joined.includes(cmd.name), `help output missing command: ${cmd.name}`);
  }

  const single = executeCommand("? cat", makeContext());
  assert.ok(single.lines[0].text.includes("cat"));
  assert.ok(single.lines.some((l) => l.text.includes("Examples:")));

  const unknown = executeCommand("help nonexistent", makeContext());
  assert.equal(unknown.lines[0].tone, "error");
});

test("virtual filesystem supports ls and cat across root and project files", () => {
  const vfs = buildVirtualFs(testData);
  assert.ok(vfs.files["about.txt"].includes("11100010"));
  assert.ok(vfs.files["projects/xiangqi_terminal.md"].includes("Xiangqi Terminal"));

  const lsRoot = executeCommand("ls", makeContext());
  assert.ok(lsRoot.lines[0].text.includes("projects/"));

  const lsProjects = executeCommand("ls projects", makeContext());
  assert.equal(lsProjects.lines.length, PROJECTS.length);

  const catAbout = executeCommand("cat ~/about.txt", makeContext());
  assert.ok(catAbout.lines.some((l) => l.text.includes("https://11100010.github.io")));

  const missing = executeCommand("cat missing.txt", makeContext());
  assert.equal(missing.lines[0].tone, "error");
});

test("projects, filter, theme, scanlines, changelog, open, export, and clear produce expected effects", () => {
  const projAll = executeCommand("projects", makeContext());
  assert.ok(projAll.lines[0].text.includes(`Showing ${PROJECTS.length} project(s)`));

  const projCrypto = executeCommand("projects crypto", makeContext());
  assert.ok(projCrypto.lines.some((l) => l.text.includes("multicoin_charts")));

  const filterRes = executeCommand("filter terminal", makeContext());
  assert.deepEqual(filterRes.effects, [{ type: "filter", value: "terminal" }]);

  const themeToggle = executeCommand("theme toggle", makeContext({ theme: "dark" }));
  assert.deepEqual(themeToggle.effects, [{ type: "theme", value: "light" }]);

  const crtOff = executeCommand("crt off", makeContext({ scanlines: "on" }));
  assert.deepEqual(crtOff.effects, [{ type: "scanlines", value: "off" }]);

  const changelogRes = executeCommand("changelog", makeContext());
  assert.deepEqual(changelogRes.effects, [{ type: "openModal", target: "changelog" }]);

  const openProj = executeCommand("open lrcdl", makeContext());
  assert.deepEqual(openProj.effects, [{ type: "openModal", target: "project", slug: "lrcdl" }]);

  const openGh = executeCommand("open github", makeContext());
  assert.deepEqual(openGh.effects, [{ type: "openUrl", url: PROFILE.githubUrl }]);

  const exportRes = executeCommand("export", makeContext());
  assert.deepEqual(exportRes.effects, [{ type: "exportConfig" }]);

  const clearRes = executeCommand("cls", makeContext());
  assert.deepEqual(clearRes.effects, [{ type: "clear" }]);
});

test("Tab autocompletion completes commands, paths, and project slugs", () => {
  assert.deepEqual(getCompletions("who", testData), ["whoami"]);
  const catPaths = getCompletions("cat projects/xiang", testData);
  assert.deepEqual(catPaths, ["projects/xiangqi_terminal.md"]);
  const openSlugs = getCompletions("open lrc", testData);
  assert.deepEqual(openSlugs, ["lrcdl"]);
});

test("validateConfig sanitizes valid configs and rejects invalid shapes", () => {
  const valid = validateConfig({
    theme: "light",
    scanlines: "off",
    activeCategory: "crypto",
    history: ["help", 123, "ls"]
  });
  assert.deepEqual(valid, {
    theme: "light",
    scanlines: "off",
    activeCategory: "crypto",
    history: ["help", "ls"]
  });

  assert.throws(() => validateConfig(null));
  assert.throws(() => validateConfig([]));
});

test("README documents every command and monolith is completely in sync", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  for (const cmd of COMMANDS) {
    assert.ok(readme.includes(`\`${cmd.name}\``), `README missing command: ${cmd.name}`);
  }

  const syncState = buildArtifacts({ write: false });
  assert.equal(syncState.dataUpToDate, true, "src/data.js is out of sync with package.json/CHANGELOG.md");
  assert.equal(syncState.monolithUpToDate, true, "11100010.github.io_monolith.html is out of sync");

  const monolithContent = fs.readFileSync(syncState.monolithPath, "utf8");
  assert.ok(!monolithContent.includes('href="src/styles.css"'));
  assert.ok(!monolithContent.includes('src="src/app.js"'));
  assert.ok(monolithContent.includes("APP_META"));
  assert.ok(monolithContent.includes("executeCommand"));
});
