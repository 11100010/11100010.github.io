export const COMMANDS = [
  {
    name: "help",
    aliases: ["?", "man"],
    usage: "help [command]",
    description: "List all available commands or show detailed usage for one command.",
    examples: ["help", "help cat", "? projects"]
  },
  {
    name: "whoami",
    aliases: ["id", "about"],
    usage: "whoami",
    description: "Display developer identity, bio, and active GitHub Pages domain.",
    examples: ["whoami"]
  },
  {
    name: "ls",
    aliases: ["dir"],
    usage: "ls [path]",
    description: "List virtual files and directories (~ or projects).",
    examples: ["ls", "ls projects"]
  },
  {
    name: "cat",
    aliases: ["read", "less"],
    usage: "cat <file>",
    description: "Print the contents of a virtual file (e.g. about.txt, projects/xiangqi_terminal.md).",
    examples: ["cat about.txt", "cat contact.txt", "cat projects/xiangqi_terminal.md"]
  },
  {
    name: "projects",
    aliases: ["work", "ls-projects"],
    usage: "projects [category]",
    description: "Print featured projects, optionally filtered by category (all, github, terminal, crypto, wearables).",
    examples: ["projects", "projects github", "projects crypto"]
  },
  {
    name: "filter",
    aliases: ["tag"],
    usage: "filter <category>",
    description: "Filter the visual project grid below (all, github, terminal, crypto, wearables).",
    examples: ["filter all", "filter terminal", "filter wearables"]
  },
  {
    name: "skills",
    aliases: ["stack"],
    usage: "skills",
    description: "Print technical stack across systems, web, wearables, and tooling.",
    examples: ["skills"]
  },
  {
    name: "contact",
    aliases: ["links", "social"],
    usage: "contact",
    description: "Show GitHub profile and live personal domain links.",
    examples: ["contact"]
  },
  {
    name: "theme",
    aliases: ["mode"],
    usage: "theme [dark|light|toggle]",
    description: "Switch or toggle between Dark phosphor and Light paper terminal themes.",
    examples: ["theme dark", "theme light", "theme toggle"]
  },
  {
    name: "scanlines",
    aliases: ["crt"],
    usage: "scanlines [on|off|toggle]",
    description: "Toggle the subtle CRT scanline overlay.",
    examples: ["scanlines on", "scanlines off", "scanlines toggle"]
  },
  {
    name: "changelog",
    aliases: ["version", "whatsnew"],
    usage: "changelog",
    description: "Display release version and open the What's New dialog.",
    examples: ["changelog", "version"]
  },
  {
    name: "open",
    aliases: ["visit", "inspect"],
    usage: "open <slug|github>",
    description: "Open a project inspector modal by slug, or open GitHub profile.",
    examples: ["open xiangqi_terminal", "open lrcdl", "open github"]
  },
  {
    name: "export",
    aliases: ["backup"],
    usage: "export",
    description: "Download current terminal preferences as a JSON config backup.",
    examples: ["export"]
  },
  {
    name: "clear",
    aliases: ["cls"],
    usage: "clear",
    description: "Clear the terminal output history.",
    examples: ["clear"]
  }
];

function formatProjectMarkdown(project) {
  const lines = [
    `# ${project.title}`,
    `Slug: ${project.slug}`,
    `Category: ${project.category} | Language: ${project.language} | Source: ${project.source}`,
    project.url ? `URL: ${project.url}` : `Workspace: ~/AGY0/${project.slug}`,
    "",
    project.summary,
    "",
    "Highlights:"
  ];
  for (const item of project.highlights) {
    lines.push(`- ${item}`);
  }
  lines.push("", `Tags: ${project.tags.join(", ")}`);
  return lines.join("\n");
}

export function buildVirtualFs(data) {
  const { appMeta, profile, projects, skillGroups } = data;

  const files = {
    "about.txt": [
      `${profile.displayName} (${profile.handle}) — ${profile.headline}`,
      `Domain: https://${profile.domain}`,
      `GitHub: ${profile.githubUrl}`,
      `Site Version: v${appMeta.version}`,
      "",
      profile.bio
    ].join("\n"),

    "contact.txt": [
      `GitHub : ${profile.githubUrl}`,
      `Website: ${profile.siteUrl}`,
      `Handle : ${profile.handle} (${profile.displayName})`
    ].join("\n"),

    "skills.json": JSON.stringify(
      Object.fromEntries(skillGroups.map((g) => [g.group, g.items])),
      null,
      2
    ),

    "CHANGELOG.md": appMeta.releases
      .map((rel) => {
        const body = rel.sections
          .map((sec) => `### ${sec.heading}\n` + sec.items.map((i) => `- ${i}`).join("\n"))
          .join("\n\n");
        return `## [${rel.version}] - ${rel.date}\n\n${body}`;
      })
      .join("\n\n")
  };

  for (const project of projects) {
    files[`projects/${project.slug}.md`] = formatProjectMarkdown(project);
  }

  return {
    rootEntries: [
      { name: "about.txt", type: "file" },
      { name: "contact.txt", type: "file" },
      { name: "skills.json", type: "file" },
      { name: "CHANGELOG.md", type: "file" },
      { name: "projects/", type: "dir" }
    ],
    projectEntries: projects.map((p) => ({ name: `${p.slug}.md`, type: "file" })),
    files
  };
}

export function findCommandSpec(token) {
  const key = token.toLowerCase();
  return COMMANDS.find(
    (cmd) => cmd.name === key || cmd.aliases.includes(key)
  ) || null;
}

function normalizePath(rawPath) {
  return rawPath
    .trim()
    .replace(/^~\//, "")
    .replace(/^\.\//, "")
    .replace(/\/+$/, "");
}

function line(text, tone = "normal") {
  return { text, tone };
}

export function getCompletions(rawInput, data) {
  const trimmedStart = rawInput.trimStart();
  if (!trimmedStart) {
    return COMMANDS.map((c) => c.name);
  }

  const parts = trimmedStart.split(/\s+/);
  const trailingSpace = /\s$/.test(rawInput);

  if (parts.length === 1 && !trailingSpace) {
    const prefix = parts[0].toLowerCase();
    return COMMANDS.map((c) => c.name).filter((name) => name.startsWith(prefix));
  }

  const spec = findCommandSpec(parts[0]);
  if (!spec) return [];

  const argPrefix = trailingSpace ? "" : parts[parts.length - 1];

  if (spec.name === "help") {
    return COMMANDS.map((c) => c.name).filter((n) => n.startsWith(argPrefix.toLowerCase()));
  }
  if (spec.name === "cat") {
    const vfs = buildVirtualFs(data);
    return Object.keys(vfs.files).filter((f) => f.startsWith(normalizePath(argPrefix)));
  }
  if (spec.name === "ls") {
    return ["~", "projects"].filter((p) => p.startsWith(argPrefix));
  }
  if (spec.name === "projects" || spec.name === "filter") {
    return data.categories.map((c) => c.id).filter((id) => id.startsWith(argPrefix.toLowerCase()));
  }
  if (spec.name === "theme") {
    return ["dark", "light", "toggle"].filter((m) => m.startsWith(argPrefix.toLowerCase()));
  }
  if (spec.name === "scanlines") {
    return ["on", "off", "toggle"].filter((m) => m.startsWith(argPrefix.toLowerCase()));
  }
  if (spec.name === "open") {
    const targets = ["github", ...data.projects.map((p) => p.slug)];
    return targets.filter((t) => t.toLowerCase().startsWith(argPrefix.toLowerCase()));
  }

  return [];
}

export function executeCommand(rawInput, context) {
  const input = (rawInput || "").trim();
  if (!input) {
    return { lines: [], effects: [] };
  }

  const tokens = input.split(/\s+/);
  const cmdToken = tokens[0];
  const args = tokens.slice(1);
  const spec = findCommandSpec(cmdToken);

  if (!spec) {
    return {
      lines: [
        line(`command not found: ${cmdToken}`, "error"),
        line(`Type "help" to list available commands.`, "muted")
      ],
      effects: []
    };
  }

  const { data, state } = context;
  const vfs = buildVirtualFs(data);

  switch (spec.name) {
    case "clear":
      return { lines: [], effects: [{ type: "clear" }] };

    case "help": {
      if (args.length > 0) {
        const target = findCommandSpec(args[0]);
        if (!target) {
          return {
            lines: [line(`help: unknown command "${args[0]}"`, "error")],
            effects: []
          };
        }
        return {
          lines: [
            line(`${target.name} — ${target.description}`, "accent"),
            line(`Usage   : ${target.usage}`),
            line(`Aliases : ${target.aliases.length ? target.aliases.join(", ") : "none"}`, "muted"),
            line(`Examples: ${target.examples.join("  |  ")}`, "muted")
          ],
          effects: []
        };
      }

      const out = [
        line(`Interactive Shell v${data.appMeta.version} — Available Commands:`, "accent"),
        line("")
      ];
      for (const cmd of COMMANDS) {
        const padded = cmd.usage.padEnd(28, " ");
        out.push(line(`  ${padded} ${cmd.description}`));
      }
      out.push(
        line(""),
        line("Tips: Use ↑/↓ for history, Tab to autocomplete, Ctrl+L to clear, or 'help <cmd>' for examples.", "muted")
      );
      return { lines: out, effects: [] };
    }

    case "whoami":
      return {
        lines: [
          line(`${data.profile.displayName} (${data.profile.handle})`, "accent"),
          line(data.profile.headline),
          line(data.profile.bio, "muted"),
          line(`Domain: ${data.profile.siteUrl}  |  GitHub: ${data.profile.githubUrl}`, "muted")
        ],
        effects: []
      };

    case "ls": {
      const target = normalizePath(args[0] || "");
      if (!target || target === "~") {
        return {
          lines: [
            line(
              vfs.rootEntries
                .map((e) => (e.type === "dir" ? `${e.name}` : e.name))
                .join("   "),
              "accent"
            )
          ],
          effects: []
        };
      }
      if (target === "projects") {
        return {
          lines: vfs.projectEntries.map((e) => line(`projects/${e.name}`)),
          effects: []
        };
      }
      return {
        lines: [line(`ls: cannot access '${args[0]}': No such file or directory`, "error")],
        effects: []
      };
    }

    case "cat": {
      if (args.length === 0) {
        return {
          lines: [line("cat: missing file operand. Try 'cat about.txt' or 'ls projects'.", "error")],
          effects: []
        };
      }
      const key = normalizePath(args[0]);
      if (Object.prototype.hasOwnProperty.call(vfs.files, key)) {
        return {
          lines: vfs.files[key].split("\n").map((text) => line(text)),
          effects: []
        };
      }
      return {
        lines: [line(`cat: ${args[0]}: No such file in virtual filesystem`, "error")],
        effects: []
      };
    }

    case "projects": {
      const cat = (args[0] || "all").toLowerCase();
      const validIds = data.categories.map((c) => c.id);
      if (!validIds.includes(cat)) {
        return {
          lines: [
            line(`projects: unknown category "${cat}". Valid: ${validIds.join(", ")}`, "error")
          ],
          effects: []
        };
      }
      const list = cat === "all"
        ? data.projects
        : data.projects.filter((p) => p.category === cat);
      const out = [
        line(`Showing ${list.length} project(s) [category=${cat}]:`, "accent")
      ];
      for (const p of list) {
        const badge = p.source === "github" ? "GH" : "LOCAL";
        out.push(line(`  • ${p.slug.padEnd(26, " ")} [${badge}] (${p.language}) — ${p.summary}`));
      }
      out.push(line("Run 'open <slug>' or 'cat projects/<slug>.md' to inspect details.", "muted"));
      return { lines: out, effects: [] };
    }

    case "filter": {
      const cat = (args[0] || "").toLowerCase();
      const validIds = data.categories.map((c) => c.id);
      if (!validIds.includes(cat)) {
        return {
          lines: [line(`filter: expected one of (${validIds.join(", ")})`, "error")],
          effects: []
        };
      }
      return {
        lines: [line(`Project grid filtered to "${cat}".`, "accent")],
        effects: [{ type: "filter", value: cat }]
      };
    }

    case "skills": {
      const out = [line("Technical Stack & Platforms:", "accent")];
      for (const group of data.skillGroups) {
        out.push(line(`  ${group.group.padEnd(20, " ")} : ${group.items.join(", ")}`));
      }
      return { lines: out, effects: [] };
    }

    case "contact":
      return {
        lines: [
          line(`GitHub : ${data.profile.githubUrl}`, "accent"),
          line(`Website: ${data.profile.siteUrl}`, "accent"),
          line(`Repo   : ${data.appMeta.repository}`, "muted")
        ],
        effects: []
      };

    case "theme": {
      const arg = (args[0] || "toggle").toLowerCase();
      if (!["dark", "light", "toggle"].includes(arg)) {
        return {
          lines: [line(`theme: invalid mode "${arg}". Use dark, light, or toggle.`, "error")],
          effects: []
        };
      }
      const next = arg === "toggle"
        ? (state.theme === "dark" ? "light" : "dark")
        : arg;
      return {
        lines: [line(`Theme set to "${next}".`, "accent")],
        effects: [{ type: "theme", value: next }]
      };
    }

    case "scanlines": {
      const arg = (args[0] || "toggle").toLowerCase();
      if (!["on", "off", "toggle"].includes(arg)) {
        return {
          lines: [line(`scanlines: invalid option "${arg}". Use on, off, or toggle.`, "error")],
          effects: []
        };
      }
      const next = arg === "toggle"
        ? (state.scanlines === "on" ? "off" : "on")
        : arg;
      return {
        lines: [line(`CRT scanlines turned ${next}.`, "accent")],
        effects: [{ type: "scanlines", value: next }]
      };
    }

    case "changelog": {
      const latest = data.appMeta.releases[0];
      const out = [
        line(`${data.appMeta.name} v${data.appMeta.version}`, "accent")
      ];
      if (latest) {
        out.push(line(`Latest release (${latest.date}):`, "muted"));
        for (const sec of latest.sections) {
          for (const item of sec.items) {
            out.push(line(`  • ${item}`));
          }
        }
      }
      return {
        lines: out,
        effects: [{ type: "openModal", target: "changelog" }]
      };
    }

    case "open": {
      if (args.length === 0) {
        return {
          lines: [line("open: specify a project slug or 'github'. Example: open xiangqi_terminal", "error")],
          effects: []
        };
      }
      const target = args[0].toLowerCase();
      if (target === "github") {
        return {
          lines: [line(`Opening ${data.profile.githubUrl} ...`, "accent")],
          effects: [{ type: "openUrl", url: data.profile.githubUrl }]
        };
      }
      const project = data.projects.find((p) => p.slug.toLowerCase() === target);
      if (!project) {
        return {
          lines: [line(`open: project "${args[0]}" not found. Run 'projects' to list slugs.`, "error")],
          effects: []
        };
      }
      return {
        lines: [line(`Inspecting ${project.title} (${project.slug})...`, "accent")],
        effects: [{ type: "openModal", target: "project", slug: project.slug }]
      };
    }

    case "export":
      return {
        lines: [line("Exporting terminal preferences JSON backup...", "accent")],
        effects: [{ type: "exportConfig" }]
      };

    default:
      return {
        lines: [line(`Unhandled command: ${spec.name}`, "error")],
        effects: []
      };
  }
}

export function validateConfig(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Configuration must be a JSON object.");
  }
  const theme = raw.theme === "light" ? "light" : "dark";
  const scanlines = raw.scanlines === "off" ? "off" : "on";
  const history = Array.isArray(raw.history)
    ? raw.history.filter((item) => typeof item === "string").slice(-50)
    : [];
  const activeCategory = typeof raw.activeCategory === "string" ? raw.activeCategory : "all";
  return { theme, scanlines, history, activeCategory };
}
