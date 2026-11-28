import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function parseChangelog(markdown) {
  const releases = [];
  let currentRelease = null;
  let currentSection = null;

  for (const rawLine of markdown.split(/\r?\n/)) {
    const line = rawLine.trim();
    const relMatch = line.match(/^## \[([^\]]+)\]\s*-\s*(\S+)/);
    if (relMatch) {
      currentRelease = {
        version: relMatch[1],
        date: relMatch[2],
        sections: []
      };
      releases.push(currentRelease);
      currentSection = null;
      continue;
    }

    const secMatch = line.match(/^### (.+)/);
    if (secMatch && currentRelease) {
      currentSection = { heading: secMatch[1].trim(), items: [] };
      currentRelease.sections.push(currentSection);
      continue;
    }

    const itemMatch = line.match(/^- (.+)/);
    if (itemMatch && currentSection) {
      currentSection.items.push(itemMatch[1].trim());
    }
  }

  return releases;
}

function stripModuleSyntax(code) {
  return code
    .replace(/^import\s+[\s\S]*?from\s+["'][^"']+["'];?\s*\n?/gm, "")
    .replace(/^export\s+(?=(?:const|let|var|function|class)\b)/gm, "");
}

export function buildArtifacts({ write = true } = {}) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const changelogMd = fs.readFileSync(path.join(ROOT, "CHANGELOG.md"), "utf8");
  const releases = parseChangelog(changelogMd);

  const repoUrl = String(pkg.repository?.url || "")
    .replace(/^git\+/, "")
    .replace(/\.git$/, "");

  const appMeta = {
    name: pkg.name,
    version: pkg.version,
    repository: repoUrl,
    releases
  };

  const generatedBlock =
    `/* GENERATED_META_START */\nexport const APP_META = ${JSON.stringify(appMeta, null, 2)};\n/* GENERATED_META_END */`;

  const dataPath = path.join(ROOT, "src", "data.js");
  const existingData = fs.readFileSync(dataPath, "utf8");
  const updatedData = existingData.replace(
    /\/\* GENERATED_META_START \*\/[\s\S]*?\/\* GENERATED_META_END \*\//,
    generatedBlock
  );

  if (!updatedData.includes("/* GENERATED_META_START */")) {
    throw new Error("Missing GENERATED_META_START marker in src/data.js");
  }

  if (write && updatedData !== existingData) {
    fs.writeFileSync(dataPath, updatedData, "utf8");
  }

  const indexHtml = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  const stylesCss = fs.readFileSync(path.join(ROOT, "src", "styles.css"), "utf8");
  const terminalJs = fs.readFileSync(path.join(ROOT, "src", "terminal.js"), "utf8");
  const designsJs = fs.readFileSync(path.join(ROOT, "src", "designs.js"), "utf8");
  const appJs = fs.readFileSync(path.join(ROOT, "src", "app.js"), "utf8");

  const bundledScript = [
    "// Single-file monolith bundle generated from src/data.js, src/terminal.js, src/designs.js, src/app.js",
    "(() => {",
    '"use strict";',
    stripModuleSyntax(updatedData),
    stripModuleSyntax(terminalJs),
    stripModuleSyntax(designsJs),
    stripModuleSyntax(appJs),
    "})();"
  ].join("\n\n");

  const monolithHtml = indexHtml
    .replace(
      /\s*<!-- STYLES_PLACEHOLDER -->\s*<link rel="stylesheet" href="src\/styles\.css">/,
      () => `\n  <style>\n${stylesCss.trimEnd()}\n  </style>`
    )
    .replace(
      /\s*<!-- SCRIPTS_PLACEHOLDER -->\s*<script type="module" src="src\/app\.js"><\/script>/,
      () => `\n  <script>\n${bundledScript}\n  </script>`
    );

  const monolithPath = path.join(ROOT, "11100010.github.io_monolith.html");
  const existingMonolith = fs.existsSync(monolithPath)
    ? fs.readFileSync(monolithPath, "utf8")
    : "";

  if (write && monolithHtml !== existingMonolith) {
    fs.writeFileSync(monolithPath, monolithHtml, "utf8");
  }

  return {
    dataUpToDate: updatedData === existingData,
    monolithUpToDate: monolithHtml === existingMonolith,
    monolithPath,
    version: pkg.version
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const checkOnly = process.argv.includes("--check");
  const result = buildArtifacts({ write: !checkOnly });
  if (checkOnly) {
    if (!result.dataUpToDate || !result.monolithUpToDate) {
      console.error("Out-of-sync artifacts detected. Run `npm run sync`.");
      process.exit(1);
    }
    console.log(`All artifacts verified in sync at v${result.version}.`);
  } else {
    console.log(`Synced v${result.version} -> src/data.js and 11100010.github.io_monolith.html`);
  }
}
