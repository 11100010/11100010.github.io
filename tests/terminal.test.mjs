import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

import { APP_META, PROFILE, UI_SKINS, CATEGORIES, PROJECTS, SKILL_GROUPS } from "../src/data.js";
import {
  COMMANDS,
  buildVirtualFs,
  executeCommand,
  findUiSkin,
  getCompletions,
  pickRandomUi,
  resolveInitialUi,
  validateConfig
} from "../src/terminal.js";
import { buildArtifacts } from "../scripts/sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const testData = {
  appMeta: APP_META,
  profile: PROFILE,
  uiSkins: UI_SKINS,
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
      activeUi: "terminal",
      pinnedUi: null,
      ...overrides
    }
  };
}

test("APP_META version matches package.json and CHANGELOG.md", () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  assert.equal(APP_META.version, pkg.version);
  assert.ok(APP_META.releases.length >= 3);
  assert.equal(APP_META.releases[0].version, pkg.version);
});

test("UI_SKINS defines 10 distinct designs with sequential numbers 1..10", () => {
  assert.equal(UI_SKINS.length, 10);
  const ids = new Set(UI_SKINS.map((s) => s.id));
  assert.equal(ids.size, 10);
  const designsSrc = fs.readFileSync(path.join(ROOT, "src", "designs.js"), "utf8");
  UI_SKINS.forEach((skin, idx) => {
    assert.equal(skin.number, idx + 1);
    assert.ok(skin.name && skin.tagline && skin.chromeTitle);
    assert.ok(designsSrc.includes(`case "${skin.id}":`), `designs.js missing layout case for ${skin.id}`);
  });
});

test("random UI selection avoids immediate repeats and respects query/pin precedence", () => {
  for (let i = 0; i < 20; i += 1) {
    const rngVal = i / 20;
    const picked = pickRandomUi(UI_SKINS, { excludeId: "terminal", rng: () => rngVal });
    assert.notEqual(picked.id, "terminal");
  }

  const fromQuery = resolveInitialUi({
    skins: UI_SKINS,
    queryUi: "newspaper",
    pinnedUi: "bento",
    lastUi: "terminal"
  });
  assert.equal(fromQuery.skin.id, "newspaper");
  assert.equal(fromQuery.reason, "query");

  const fromPin = resolveInitialUi({
    skins: UI_SKINS,
    queryUi: "nonexistent",
    pinnedUi: "ide",
    lastUi: "terminal"
  });
  assert.equal(fromPin.skin.id, "ide");
  assert.equal(fromPin.reason, "pinned");

  const fromRandom = resolveInitialUi({
    skins: UI_SKINS,
    queryUi: null,
    pinnedUi: null,
    lastUi: "kanban",
    rng: () => 0.45
  });
  assert.equal(fromRandom.reason, "random");
  assert.notEqual(fromRandom.skin.id, "kanban");
  assert.equal(findUiSkin(UI_SKINS, "6").id, "slides");
});

test("ui command handles list, random, id/number switching, pin, unpin, and errors", () => {
  const listRes = executeCommand("ui list", makeContext());
  const listText = listRes.lines.map((l) => l.text).join("\n");
  for (const skin of UI_SKINS) {
    assert.ok(listText.includes(skin.id), `ui list missing ${skin.id}`);
  }

  const randRes = executeCommand("ui random", {
    ...makeContext({ activeUi: "terminal" }),
    rng: () => 0.3
  });
  assert.equal(randRes.effects[0].type, "ui");
  assert.notEqual(randRes.effects[0].value, "terminal");

  const byId = executeCommand("ui newspaper", makeContext());
  assert.deepEqual(byId.effects, [{ type: "ui", value: "newspaper" }]);

  const byNum = executeCommand("style 10", makeContext());
  assert.deepEqual(byNum.effects, [{ type: "ui", value: "zine" }]);

  const pinRes = executeCommand("ui pin bento", makeContext());
  assert.deepEqual(pinRes.effects, [
    { type: "ui", value: "bento" },
    { type: "pinUi", value: "bento" }
  ]);

  const unpinRes = executeCommand("ui unpin", makeContext({ pinnedUi: "bento" }));
  assert.deepEqual(unpinRes.effects, [{ type: "pinUi", value: null }]);

  const errRes = executeCommand("ui nonexistent", makeContext());
  assert.equal(errRes.lines[0].tone, "error");
});

test("help lists every registered command and supports single-command lookup", () => {
  const fullHelp = executeCommand("help", makeContext());
  const joined = fullHelp.lines.map((l) => l.text).join("\n");
  for (const cmd of COMMANDS) {
    assert.ok(joined.includes(cmd.name), `help output missing command: ${cmd.name}`);
  }

  const single = executeCommand("? ui", makeContext());
  assert.ok(single.lines[0].text.includes("ui"));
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

test("Tab autocompletion completes commands, UI designs, paths, and project slugs", () => {
  assert.deepEqual(getCompletions("who", testData), ["whoami"]);
  assert.deepEqual(getCompletions("ui news", testData), ["newspaper"]);
  assert.deepEqual(getCompletions("cat projects/xiang", testData), ["projects/xiangqi_terminal.md"]);
  assert.deepEqual(getCompletions("open lrc", testData), ["lrcdl"]);
});

test("validateConfig sanitizes valid configs including pinnedUi and rejects invalid shapes", () => {
  const validUiIds = UI_SKINS.map((s) => s.id);
  const valid = validateConfig({
    theme: "light",
    scanlines: "off",
    activeCategory: "crypto",
    pinnedUi: "cyberhud",
    history: ["help", 123, "ls"]
  }, validUiIds);
  assert.deepEqual(valid, {
    theme: "light",
    scanlines: "off",
    activeCategory: "crypto",
    pinnedUi: "cyberhud",
    history: ["help", "ls"]
  });

  const invalidPin = validateConfig({ pinnedUi: "unknown_skin" }, validUiIds);
  assert.equal(invalidPin.pinnedUi, null);

  assert.throws(() => validateConfig(null));
  assert.throws(() => validateConfig([]));
});

test("README documents every command and all 10 designs, and monolith is completely in sync", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  for (const cmd of COMMANDS) {
    assert.ok(readme.includes(`\`${cmd.name}\``), `README missing command: ${cmd.name}`);
  }
  for (const skin of UI_SKINS) {
    assert.ok(readme.includes(`\`${skin.id}\``), `README missing UI design: ${skin.id}`);
  }

  const syncState = buildArtifacts({ write: false });
  assert.equal(syncState.dataUpToDate, true, "src/data.js is out of sync with package.json/CHANGELOG.md");
  assert.equal(syncState.monolithUpToDate, true, "11100010.github.io_monolith.html is out of sync");

  const monolithContent = fs.readFileSync(syncState.monolithPath, "utf8");
  assert.ok(!monolithContent.includes('href="src/styles.css"'));
  assert.ok(!monolithContent.includes('src="src/app.js"'));
  assert.ok(monolithContent.includes("renderDesignLayout"));
  assert.ok(monolithContent.includes("resolveInitialUi"));

  const scriptMatch = monolithContent.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(scriptMatch, "monolith missing inline <script>");
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]), "monolith inline JS failed syntax check");
});
