function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === null) continue;
    if (k === "className") node.className = v;
    else if (k === "textContent") node.textContent = v;
    else if (k.startsWith("on") && typeof v === "function") {
      node.addEventListener(k.slice(2).toLowerCase(), v);
    } else {
      node.setAttribute(k, String(v));
    }
  }
  for (const child of Array.isArray(children) ? children : [children]) {
    if (child === null || child === undefined) continue;
    node.appendChild(typeof child === "string" ? document.createTextNode(child) : child);
  }
  return node;
}

function buildControlsFragment(ctx) {
  const { data, state, actions } = ctx;
  const select = el("select", {
    id: "ui-select",
    className: "ui-select",
    "aria-label": "Select Website Design",
    onChange: (e) => actions.switchUi(e.target.value, "manual")
  });

  for (const skin of data.uiSkins) {
    const opt = el("option", {
      value: skin.id,
      textContent: `${skin.number}/10 ${skin.name}`
    });
    if (skin.id === state.activeUi) opt.selected = true;
    select.appendChild(opt);
  }

  return el("div", { className: "controls-cluster" }, [
    select,
    el("button", {
      id: "btn-shuffle-ui",
      type: "button",
      className: "ctrl-btn",
      textContent: "Shuffle",
      title: "Serve another random design",
      onClick: actions.shuffleUi
    }),
    el("button", {
      id: "btn-theme",
      type: "button",
      className: "ctrl-btn",
      textContent: state.theme === "dark" ? "Light" : "Dark",
      onClick: actions.toggleTheme
    }),
    el("button", {
      id: "btn-version",
      type: "button",
      className: "ctrl-btn ctrl-accent",
      textContent: `v${data.appMeta.version}`,
      onClick: actions.openChangelog
    }),
    el("button", {
      id: "btn-config",
      type: "button",
      className: "ctrl-btn",
      textContent: "Prefs",
      onClick: actions.openConfig
    })
  ]);
}

function buildTerminalBox(ctx, { title, compact = false, quickCmds = ["help", "ui random", "projects", "whoami", "clear"] } = {}) {
  const { data, actions } = ctx;
  const output = el("div", { id: "terminal-output", className: "terminal-output", "aria-live": "polite" });
  const input = el("input", {
    id: "terminal-input",
    className: "terminal-input",
    type: "text",
    autocomplete: "off",
    autocapitalize: "off",
    spellcheck: "false",
    placeholder: "Type 'help', 'ui random', 'projects', or 'open xiangqi_terminal'..."
  });

  const body = el("div", {
    id: "terminal-body",
    className: `terminal-body${compact ? " is-compact" : ""}`,
    onClick: () => input.focus()
  }, output);

  const quickBar = el("div", { className: "quick-bar" }, [
    el("span", { className: "quick-label", textContent: "cmd:" }),
    ...quickCmds.map((cmd) =>
      el("button", {
        type: "button",
        className: "chip-cmd",
        textContent: cmd,
        onClick: () => {
          actions.runCommand(cmd);
          input.focus();
        }
      })
    )
  ]);

  const inputRow = el("div", { className: "terminal-input-row" }, [
    el("label", { for: "terminal-input", className: "prompt-label", textContent: `${data.profile.promptHost}:~$` }),
    input
  ]);

  return el("section", { className: "terminal-shell", "aria-label": "Interactive Shell" }, [
    el("div", { className: "terminal-chrome" }, [
      el("span", { className: "chrome-title", textContent: title || "zsh — 11100010.github.io" }),
      el("span", { className: "chrome-hint", textContent: "/ focus • Tab complete" })
    ]),
    quickBar,
    body,
    inputRow
  ]);
}

function filteredProjects(ctx) {
  const { data, state } = ctx;
  return state.activeCategory === "all"
    ? data.projects
    : data.projects.filter((p) => p.category === state.activeCategory);
}

function buildFilterPills(ctx, className = "filter-row") {
  const { data, state, actions } = ctx;
  return el("div", { className }, data.categories.map((cat) =>
    el("button", {
      type: "button",
      className: `filter-btn${state.activeCategory === cat.id ? " is-active" : ""}`,
      textContent: cat.label,
      onClick: () => actions.setCategory(cat.id)
    })
  ));
}

/* ============================================================
   1. TERMINAL — Zsh Workstation (Shell-first workspace + drawer)
   ============================================================ */
function renderTerminalDesign(ctx) {
  const { data, actions, skin } = ctx;
  const list = filteredProjects(ctx);

  const topbar = el("header", { className: "d-term-bar" }, [
    el("div", { className: "d-term-brand" }, [
      el("span", { className: "pulse-dot" }),
      el("strong", { textContent: `${data.profile.handle}@github.io` }),
      el("span", { className: "muted-meta", textContent: `[1/10 ${skin.name}]` })
    ]),
    buildControlsFragment(ctx)
  ]);

  const asciiHero = el("pre", {
    className: "d-term-ascii",
    textContent: [
      `  __ _  _  _  ___   ___   ___  __  ___`,
      ` /_ / |/ |/ |/ _ \\ / _ \\ / _ \\/_ |/ _ \\   ${data.profile.displayName} (${data.profile.handle})`,
      `  | | || || | | | | | | | | | || | | | |  ${data.profile.headline}`,
      `  |_|_||_||_|\\___/ \\___/ \\___/ |_|\\___/   ${data.profile.siteUrl}`
    ].join("\n")
  });

  const terminal = buildTerminalBox(ctx, {
    title: skin.chromeTitle,
    quickCmds: ["help", "ui list", "ui random", "ls projects", "whoami", "skills", "clear"]
  });

  const drawer = el("section", { className: "d-term-drawer" }, [
    el("div", { className: "d-term-drawer-head" }, [
      el("h2", { textContent: `$ ls ./projects (${list.length})` }),
      buildFilterPills(ctx)
    ]),
    el("div", { className: "d-term-table" }, list.map((p) =>
      el("div", { className: "d-term-row" }, [
        el("span", { className: "d-term-perm", textContent: p.source === "github" ? "drwx--gh" : "drwxr-xr" }),
        el("button", {
          type: "button",
          className: "d-term-slug",
          textContent: p.slug,
          onClick: () => actions.openProject(p.slug)
        }),
        el("span", { className: "d-term-lang", textContent: p.language }),
        el("span", { className: "d-term-desc", textContent: p.summary }),
        p.url
          ? el("a", { className: "d-term-link", href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "[repo]" })
          : el("span", { className: "d-term-link muted-meta", textContent: "[local]" })
      ])
    ))
  ]);

  return el("div", { className: "design-shell design-terminal" }, [
    topbar,
    el("main", { className: "d-term-main" }, [asciiHero, terminal, drawer])
  ]);
}

/* ============================================================
   2. NEWSPAPER — The 11100010 Chronicle (Broadsheet Front Page)
   ============================================================ */
function renderNewspaperDesign(ctx) {
  const { data, actions, skin } = ctx;
  const list = filteredProjects(ctx);
  const lead = list[0] || data.projects[0];
  const dispatches = list.slice(1);

  const masthead = el("header", { className: "d-news-masthead" }, [
    el("div", { className: "d-news-utility" }, [
      el("span", { textContent: `EDITION 2/10 • ${skin.name.toUpperCase()} • ${data.profile.domain.toUpperCase()}` }),
      buildControlsFragment(ctx)
    ]),
    el("h1", { className: "d-news-title", textContent: "THE 11100010 CHRONICLE" }),
    el("div", { className: "d-news-dateline" }, [
      el("span", { textContent: `PUBLISHED BY ${data.profile.displayName.toUpperCase()}` }),
      el("span", { textContent: data.profile.headline.toUpperCase() }),
      el("a", { href: data.profile.githubUrl, target: "_blank", rel: "noopener noreferrer", textContent: "GITHUB ARCHIVE ↗" })
    ])
  ]);

  const leadArticle = el("article", { className: "d-news-lead" }, [
    el("span", { className: "d-news-kicker", textContent: "FEATURED DISPATCH" }),
    el("h2", { textContent: lead.title }),
    el("p", { className: "d-news-byline", textContent: `By ${data.profile.displayName} • ${lead.language} • ${lead.source.toUpperCase()}` }),
    el("p", { className: "d-news-dropcap", textContent: `${lead.summary} ${lead.highlights.join(" ")}` }),
    el("div", { className: "d-news-actions" }, [
      el("button", { type: "button", className: "ctrl-btn", textContent: "Read Full Brief", onClick: () => actions.openProject(lead.slug) }),
      lead.url ? el("a", { href: lead.url, target: "_blank", rel: "noopener noreferrer", textContent: "Visit Repository ↗" }) : null
    ])
  ]);

  const telegraphSidebar = el("aside", { className: "d-news-sidebar" }, [
    el("div", { className: "d-news-brief-box" }, [
      el("h3", { textContent: "ABOUT THE EDITOR" }),
      el("p", { textContent: data.profile.bio })
    ]),
    el("div", { className: "d-news-brief-box" }, [
      el("h3", { textContent: "TECHNICAL TELEGRAPH" }),
      ...data.skillGroups.map((g) =>
        el("div", { className: "d-news-skill-line" }, [
          el("strong", { textContent: `${g.group}: ` }),
          el("span", { textContent: g.items.join(" · ") })
        ])
      )
    ]),
    el("div", { className: "d-news-wire" }, [
      el("h3", { textContent: "LIVE TELEGRAPH WIRE" }),
      buildTerminalBox(ctx, { title: "WIRE // SHELL", compact: true, quickCmds: ["help", "ui random", "whoami", "clear"] })
    ])
  ]);

  const gridColumns = el("section", { className: "d-news-columns" }, [
    el("div", { className: "d-news-section-bar" }, [
      el("h3", { textContent: "PROJECT DISPATCHES & CLASSIFIEDS" }),
      buildFilterPills(ctx)
    ]),
    el("div", { className: "d-news-articles" }, dispatches.map((p, idx) =>
      el("article", { className: "d-news-card" }, [
        el("span", { className: "d-news-num", textContent: `NO. ${String(idx + 2).padStart(2, "0")} • ${p.language.toUpperCase()}` }),
        el("h4", { textContent: p.title }),
        el("p", { textContent: p.summary }),
        el("div", { className: "d-news-card-foot" }, [
          el("button", { type: "button", className: "link-btn", textContent: "Inspect →", onClick: () => actions.openProject(p.slug) }),
          p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "Source ↗" }) : null
        ])
      ])
    ))
  ]);

  return el("div", { className: "design-shell design-newspaper" }, [
    masthead,
    el("main", { className: "d-news-grid" }, [
      el("div", { className: "d-news-front" }, [leadArticle, gridColumns]),
      telegraphSidebar
    ])
  ]);
}

/* ============================================================
   3. OS_DESKTOP — Windowed Desktop OS 95
   ============================================================ */
function renderOsDesktopDesign(ctx) {
  const { data, state, actions } = ctx;
  const list = filteredProjects(ctx);
  const activeWin = state.osActiveWindow || "projects";
  const startOpen = Boolean(state.osStartOpen);

  const desktopIcons = [
    { id: "projects", icon: "📁", label: "Projects.dir" },
    { id: "terminal", icon: "⌨️", label: "Terminal.exe" },
    { id: "about", icon: "📄", label: "About.txt" },
    { id: "skills", icon: "⚙️", label: "Skills.dll" }
  ];

  const iconCol = el("aside", { className: "d-os-icons" }, [
    ...desktopIcons.map((item) =>
      el("button", {
        type: "button",
        className: `d-os-icon${activeWin === item.id ? " is-selected" : ""}`,
        onClick: () => actions.setOsWindow(item.id)
      }, [
        el("span", { className: "d-os-glyph", textContent: item.icon }),
        el("span", { className: "d-os-label", textContent: item.label })
      ])
    ),
    el("a", {
      className: "d-os-icon",
      href: data.profile.githubUrl,
      target: "_blank",
      rel: "noopener noreferrer"
    }, [
      el("span", { className: "d-os-glyph", textContent: "🌐" }),
      el("span", { className: "d-os-label", textContent: "GitHub.url" })
    ])
  ]);

  const projectsWin = el("section", {
    className: `d-os-window${activeWin === "projects" ? " is-front" : " is-hidden-win"}`,
    "aria-label": "Projects Explorer"
  }, [
    el("div", { className: "d-os-titlebar" }, [
      el("span", { textContent: `Projects Explorer — C:\\${data.profile.handle}\\projects` }),
      el("span", { className: "d-os-winbtns", textContent: "[ _ ] [ □ ] [ × ]" })
    ]),
    el("div", { className: "d-os-menubar" }, [
      buildFilterPills(ctx, "d-os-filters")
    ]),
    el("div", { className: "d-os-winbody d-os-filegrid" }, list.map((p) =>
      el("div", { className: "d-os-filecard" }, [
        el("div", { className: "d-os-filehead" }, [
          el("strong", { textContent: p.title }),
          el("span", { className: "tag-pill", textContent: p.language })
        ]),
        el("p", { textContent: p.summary }),
        el("div", { className: "d-os-fileactions" }, [
          el("button", { type: "button", className: "ctrl-btn", textContent: "Open...", onClick: () => actions.openProject(p.slug) }),
          p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "GitHub ↗" }) : null
        ])
      ])
    ))
  ]);

  const terminalWin = el("section", {
    className: `d-os-window${activeWin === "terminal" ? " is-front" : " is-hidden-win"}`,
    "aria-label": "MS-DOS Terminal"
  }, [
    el("div", { className: "d-os-titlebar" }, [
      el("span", { textContent: "COMMAND.COM — Interactive Shell" }),
      el("span", { className: "d-os-winbtns", textContent: "[ _ ] [ □ ] [ × ]" })
    ]),
    el("div", { className: "d-os-winbody" }, [
      buildTerminalBox(ctx, { title: "C:\\11100010> COMMAND.COM", quickCmds: ["help", "ui random", "projects", "whoami", "clear"] })
    ])
  ]);

  const aboutWin = el("section", {
    className: `d-os-window${activeWin === "about" ? " is-front" : " is-hidden-win"}`,
    "aria-label": "About Notepad"
  }, [
    el("div", { className: "d-os-titlebar" }, [
      el("span", { textContent: "About.txt — Notepad" }),
      el("span", { className: "d-os-winbtns", textContent: "[ _ ] [ □ ] [ × ]" })
    ]),
    el("div", { className: "d-os-winbody d-os-notepad" }, [
      el("h2", { textContent: `${data.profile.displayName} (${data.profile.handle})` }),
      el("p", { textContent: data.profile.headline }),
      el("p", { textContent: data.profile.bio }),
      el("p", { textContent: `Domain: ${data.profile.siteUrl}` }),
      el("p", { textContent: `GitHub: ${data.profile.githubUrl}` })
    ])
  ]);

  const skillsWin = el("section", {
    className: `d-os-window${activeWin === "skills" ? " is-front" : " is-hidden-win"}`,
    "aria-label": "System Properties"
  }, [
    el("div", { className: "d-os-titlebar" }, [
      el("span", { textContent: "System Properties — Skills.dll" }),
      el("span", { className: "d-os-winbtns", textContent: "[ _ ] [ □ ] [ × ]" })
    ]),
    el("div", { className: "d-os-winbody d-os-skills" }, data.skillGroups.map((g) =>
      el("fieldset", { className: "d-os-fieldset" }, [
        el("legend", { textContent: g.group }),
        el("div", { className: "tag-wrap" }, g.items.map((item) => el("span", { className: "tag-pill", textContent: item })))
      ])
    ))
  ]);

  const startMenu = startOpen
    ? el("div", { className: "d-os-startmenu" }, [
        el("div", { className: "d-os-start-rail", textContent: "11100010 OS 95" }),
        el("div", { className: "d-os-start-items" }, [
          ...desktopIcons.map((item) =>
            el("button", {
              type: "button",
              className: "d-os-start-item",
              textContent: `${item.icon}  ${item.label}`,
              onClick: () => {
                actions.setOsWindow(item.id);
                actions.toggleOsStart(false);
              }
            })
          ),
          el("hr"),
          el("button", {
            type: "button",
            className: "d-os-start-item",
            textContent: "🎲  Shuffle Website Design",
            onClick: actions.shuffleUi
          }),
          el("button", {
            type: "button",
            className: "d-os-start-item",
            textContent: "📋  Changelog / What's New",
            onClick: () => {
              actions.toggleOsStart(false);
              actions.openChangelog();
            }
          })
        ])
      ])
    : null;

  const taskbar = el("footer", { className: "d-os-taskbar" }, [
    el("div", { className: "d-os-task-left" }, [
      el("button", {
        type: "button",
        className: `d-os-startbtn${startOpen ? " is-pressed" : ""}`,
        textContent: "⊞ Start",
        onClick: () => actions.toggleOsStart()
      }),
      ...desktopIcons.map((item) =>
        el("button", {
          type: "button",
          className: `d-os-taskbtn${activeWin === item.id ? " is-active" : ""}`,
          textContent: `${item.icon} ${item.label}`,
          onClick: () => actions.setOsWindow(item.id)
        })
      )
    ]),
    buildControlsFragment(ctx)
  ]);

  return el("div", { className: "design-shell design-os" }, [
    el("div", { className: "d-os-workspace" }, [
      iconCol,
      el("main", { className: "d-os-stage" }, [projectsWin, terminalWin, aboutWin, skillsWin]),
      startMenu
    ]),
    taskbar
  ]);
}

/* ============================================================
   4. BENTO — Sticky Sidebar + 12-Col Asymmetric Bento Dashboard
   ============================================================ */
function renderBentoDesign(ctx) {
  const { data, actions, skin } = ctx;
  const list = filteredProjects(ctx);

  const sidebar = el("aside", { className: "d-bento-sidebar" }, [
    el("div", { className: "d-bento-avatar", textContent: "10" }),
    el("h1", { className: "d-bento-name", textContent: data.profile.displayName }),
    el("p", { className: "d-bento-handle", textContent: `@${data.profile.handle} • ${skin.name}` }),
    el("p", { className: "d-bento-bio", textContent: data.profile.bio }),
    el("div", { className: "d-bento-stats" }, [
      el("div", { className: "d-bento-stat" }, [
        el("strong", { textContent: String(data.projects.length) }),
        el("span", { textContent: "Builds" })
      ]),
      el("div", { className: "d-bento-stat" }, [
        el("strong", { textContent: String(data.uiSkins.length) }),
        el("span", { textContent: "Designs" })
      ]),
      el("div", { className: "d-bento-stat" }, [
        el("strong", { textContent: `v${data.appMeta.version}` }),
        el("span", { textContent: "Release" })
      ])
    ]),
    el("nav", { className: "d-bento-nav" }, [
      el("a", { href: "#bento-projects", textContent: "Projects Grid" }),
      el("a", { href: "#bento-stack", textContent: "Tech Stack" }),
      el("a", { href: data.profile.githubUrl, target: "_blank", rel: "noopener noreferrer", textContent: "GitHub Profile ↗" })
    ]),
    buildControlsFragment(ctx)
  ]);

  const topTiles = el("div", { className: "d-bento-mosaic" }, [
    el("div", { className: "bento-tile bento-span-5 bento-hero-tile" }, [
      el("span", { className: "tag-pill", textContent: `4/10 ${skin.name}` }),
      el("h2", { textContent: data.profile.headline }),
      el("p", { textContent: "Every refresh serves a different site layout. Switch designs or run shell commands inside the console tile." }),
      el("div", { className: "tag-wrap" }, data.skillGroups[0].items.map((item) => el("span", { className: "tag-pill", textContent: item })))
    ]),
    el("div", { className: "bento-tile bento-span-7 bento-shell-tile" }, [
      buildTerminalBox(ctx, { title: skin.chromeTitle, compact: true, quickCmds: ["help", "ui random", "projects", "clear"] })
    ])
  ]);

  const projectTiles = el("section", { id: "bento-projects", className: "d-bento-section" }, [
    el("div", { className: "section-head" }, [
      el("h2", { textContent: "Featured Bento Matrix" }),
      buildFilterPills(ctx)
    ]),
    el("div", { className: "d-bento-cards" }, list.map((p, i) =>
      el("article", { className: `bento-tile d-bento-card${i === 0 ? " is-wide" : ""}` }, [
        el("div", { className: "card-top" }, [
          el("span", { className: "tag-pill", textContent: p.source === "github" ? "GitHub" : "Workspace" }),
          el("span", { className: "muted-meta", textContent: p.language })
        ]),
        el("h3", { textContent: p.title }),
        el("p", { textContent: p.summary }),
        el("div", { className: "card-bottom" }, [
          el("button", { type: "button", className: "ctrl-btn", textContent: "Inspect", onClick: () => actions.openProject(p.slug) }),
          p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "Repo ↗" }) : null
        ])
      ])
    ))
  ]);

  const stackTiles = el("section", { id: "bento-stack", className: "d-bento-section" }, [
    el("h2", { textContent: "Capabilities & Platforms" }),
    el("div", { className: "d-bento-stack-grid" }, data.skillGroups.map((g) =>
      el("div", { className: "bento-tile" }, [
        el("h3", { textContent: g.group }),
        el("div", { className: "tag-wrap" }, g.items.map((i) => el("span", { className: "tag-pill", textContent: i })))
      ])
    ))
  ]);

  return el("div", { className: "design-shell design-bento" }, [
    sidebar,
    el("main", { className: "d-bento-main" }, [topTiles, projectTiles, stackTiles])
  ]);
}

/* ============================================================
   5. IDE — 3-Pane Code Editor Workbench
   ============================================================ */
function buildIdeFileContents(ctx, fileKey) {
  const { data } = ctx;
  if (fileKey === "about.md") {
    return [
      `# ${data.profile.displayName} (${data.profile.handle})`,
      `// ${data.profile.headline}`,
      "",
      `export const profile = {`,
      `  handle: "${data.profile.handle}",`,
      `  domain: "https://${data.profile.domain}",`,
      `  github: "${data.profile.githubUrl}",`,
      `  version: "${data.appMeta.version}",`,
      `  summary: "${data.profile.bio}"`,
      `};`
    ];
  }
  if (fileKey === "skills.json") {
    return JSON.stringify(
      Object.fromEntries(data.skillGroups.map((g) => [g.group, g.items])),
      null,
      2
    ).split("\n");
  }
  const proj = data.projects.find((p) => p.slug === fileKey) || data.projects[0];
  return [
    `// File: ~/11100010/projects/${proj.slug}.ts`,
    `// Source: ${proj.source.toUpperCase()} | Language: ${proj.language}`,
    "",
    `export const ${proj.slug.replace(/[^a-zA-Z0-9_]/g, "_")} = {`,
    `  title: ${JSON.stringify(proj.title)},`,
    `  category: ${JSON.stringify(proj.category)},`,
    proj.url ? `  repository: ${JSON.stringify(proj.url)},` : `  workspace: "~/AGY0/${proj.slug}",`,
    `  summary: ${JSON.stringify(proj.summary)},`,
    `  highlights: [`,
    ...proj.highlights.map((h) => `    ${JSON.stringify(h)},`),
    `  ],`,
    `  tags: ${JSON.stringify(proj.tags)}`,
    `};`
  ];
}

function renderIdeDesign(ctx) {
  const { data, state, actions, skin } = ctx;
  const activeFile = state.ideFile || "about.md";
  const codeLines = buildIdeFileContents(ctx, activeFile);
  const activeProject = data.projects.find((p) => p.slug === activeFile);

  const titlebar = el("header", { className: "d-ide-titlebar" }, [
    el("div", { className: "d-ide-brand" }, [
      el("span", { className: "d-ide-logo", textContent: "{ }" }),
      el("span", { textContent: `${data.profile.domain} — Code Workbench [5/10 ${skin.name}]` })
    ]),
    buildControlsFragment(ctx)
  ]);

  const explorer = el("aside", { className: "d-ide-explorer" }, [
    el("div", { className: "d-ide-pane-title", textContent: "EXPLORER: 11100010" }),
    el("button", {
      type: "button",
      className: `d-ide-tree-item${activeFile === "about.md" ? " is-active" : ""}`,
      textContent: "📄 about.md",
      onClick: () => actions.setIdeFile("about.md")
    }),
    el("button", {
      type: "button",
      className: `d-ide-tree-item${activeFile === "skills.json" ? " is-active" : ""}`,
      textContent: "🔧 skills.json",
      onClick: () => actions.setIdeFile("skills.json")
    }),
    el("div", { className: "d-ide-folder", textContent: "▾ 📁 projects/" }),
    el("div", { className: "d-ide-tree-list" }, data.projects.map((p) =>
      el("button", {
        type: "button",
        className: `d-ide-tree-item is-nested${activeFile === p.slug ? " is-active" : ""}`,
        textContent: `TS ${p.slug}.ts`,
        onClick: () => actions.setIdeFile(p.slug)
      })
    ))
  ]);

  const editorTabs = el("div", { className: "d-ide-tabs" }, [
    el("span", {
      className: "d-ide-tab is-active",
      textContent: activeFile.includes(".") ? activeFile : `projects/${activeFile}.ts`
    }),
    activeProject
      ? el("button", {
          type: "button",
          className: "ctrl-btn",
          textContent: "Preview Modal",
          onClick: () => actions.openProject(activeProject.slug)
        })
      : null,
    activeProject?.url
      ? el("a", {
          className: "ctrl-btn",
          href: activeProject.url,
          target: "_blank",
          rel: "noopener noreferrer",
          textContent: "Open GitHub ↗"
        })
      : null
  ]);

  const editorBuffer = el("div", { className: "d-ide-buffer" }, codeLines.map((lineText, idx) =>
    el("div", { className: "d-ide-line" }, [
      el("span", { className: "d-ide-ln", textContent: String(idx + 1) }),
      el("code", { className: "d-ide-code", textContent: lineText || " " })
    ])
  ));

  const mainCol = el("div", { className: "d-ide-maincol" }, [
    el("div", { className: "d-ide-editor" }, [editorTabs, editorBuffer]),
    el("div", { className: "d-ide-bottom" }, [
      buildTerminalBox(ctx, { title: "TERMINAL — zsh", compact: true, quickCmds: ["help", "ui random", "projects", "cat about.txt", "clear"] })
    ])
  ]);

  const statusbar = el("footer", { className: "d-ide-statusbar" }, [
    el("span", { textContent: `main*  |  ${data.projects.length} projects  |  UTF-8` }),
    el("span", { textContent: `Ln ${codeLines.length}, Col 1  |  v${data.appMeta.version}` })
  ]);

  return el("div", { className: "design-shell design-ide" }, [
    titlebar,
    el("div", { className: "d-ide-workbench" }, [explorer, mainCol]),
    statusbar
  ]);
}

/* ============================================================
   6. SLIDES — Full-Viewport Presentation Deck
   ============================================================ */
function renderSlidesDesign(ctx) {
  const { data, state, actions, skin } = ctx;
  const totalSlides = 5;
  const idx = Math.max(0, Math.min(totalSlides - 1, Number(state.slideIndex) || 0));

  const topbar = el("header", { className: "d-slides-bar" }, [
    el("span", { className: "d-slides-kicker", textContent: `DECK 6/10 • ${skin.name} • SLIDE 0${idx + 1}/0${totalSlides}` }),
    buildControlsFragment(ctx)
  ]);

  let slideNode;
  if (idx === 0) {
    slideNode = el("div", { className: "d-slide-card is-cover" }, [
      el("span", { className: "tag-pill", textContent: `${data.profile.domain} • v${data.appMeta.version}` }),
      el("h1", { className: "d-slide-hero", textContent: `${data.profile.displayName} (${data.profile.handle})` }),
      el("p", { className: "d-slide-sub", textContent: data.profile.headline }),
      el("p", { className: "d-slide-body", textContent: data.profile.bio }),
      el("div", { className: "d-slide-cta" }, [
        el("button", { type: "button", className: "ctrl-btn ctrl-accent", textContent: "Next: Selected Builds →", onClick: () => actions.setSlide(1) }),
        el("a", { className: "ctrl-btn", href: data.profile.githubUrl, target: "_blank", rel: "noopener noreferrer", textContent: "GitHub ↗" })
      ])
    ]);
  } else if (idx === 1) {
    const featured = data.projects.filter((p) => p.source === "workspace");
    slideNode = el("div", { className: "d-slide-card" }, [
      el("h2", { textContent: "02 // Systems, Crypto & Wearable Builds" }),
      el("div", { className: "d-slide-grid" }, featured.map((p) =>
        el("div", { className: "d-slide-item" }, [
          el("strong", { textContent: p.title }),
          el("span", { className: "muted-meta", textContent: p.language }),
          el("p", { textContent: p.summary }),
          el("button", { type: "button", className: "link-btn", textContent: "Inspect →", onClick: () => actions.openProject(p.slug) })
        ])
      ))
    ]);
  } else if (idx === 2) {
    const gh = data.projects.filter((p) => p.source === "github");
    slideNode = el("div", { className: "d-slide-card" }, [
      el("h2", { textContent: "03 // Open Source GitHub Repositories" }),
      el("div", { className: "d-slide-grid" }, gh.map((p) =>
        el("div", { className: "d-slide-item" }, [
          el("strong", { textContent: p.title }),
          el("span", { className: "muted-meta", textContent: p.language }),
          el("p", { textContent: p.summary }),
          el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "Open Repo ↗" })
        ])
      ))
    ]);
  } else if (idx === 3) {
    slideNode = el("div", { className: "d-slide-card" }, [
      el("h2", { textContent: "04 // Technical Stack & Platforms" }),
      el("div", { className: "d-slide-grid" }, data.skillGroups.map((g) =>
        el("div", { className: "d-slide-item" }, [
          el("strong", { textContent: g.group }),
          el("div", { className: "tag-wrap" }, g.items.map((i) => el("span", { className: "tag-pill", textContent: i })))
        ])
      ))
    ]);
  } else {
    slideNode = el("div", { className: "d-slide-card" }, [
      el("h2", { textContent: "05 // Interactive Shell & Controls" }),
      buildTerminalBox(ctx, { title: "PRESENTATION SHELL", quickCmds: ["help", "ui random", "projects", "whoami", "clear"] })
    ]);
  }

  // Keep terminal input mounted on non-shell slides via compact footer bar so commands always work
  const hiddenShellMount = idx !== 4
    ? el("div", { className: "d-slide-mini-shell" }, [
        buildTerminalBox(ctx, { title: "QUICK SHELL", compact: true, quickCmds: ["ui random", "help", "projects"] })
      ])
    : null;

  const deckControls = el("footer", { className: "d-slides-footer" }, [
    el("button", {
      type: "button",
      className: "ctrl-btn",
      textContent: "← Prev",
      disabled: idx === 0 ? "disabled" : null,
      onClick: () => actions.setSlide(Math.max(0, idx - 1))
    }),
    el("div", { className: "d-slide-dots" }, Array.from({ length: totalSlides }, (_, i) =>
      el("button", {
        type: "button",
        className: `d-slide-dot${i === idx ? " is-active" : ""}`,
        "aria-label": `Go to slide ${i + 1}`,
        textContent: `0${i + 1}`,
        onClick: () => actions.setSlide(i)
      })
    )),
    el("button", {
      type: "button",
      className: "ctrl-btn",
      textContent: "Next →",
      disabled: idx === totalSlides - 1 ? "disabled" : null,
      onClick: () => actions.setSlide(Math.min(totalSlides - 1, idx + 1))
    })
  ]);

  return el("div", { className: "design-shell design-slides" }, [
    topbar,
    el("main", { className: "d-slides-stage" }, [slideNode, hiddenShellMount]),
    deckControls
  ]);
}

/* ============================================================
   7. KANBAN — 4-Column Project Board + Search & Shell Drawer
   ============================================================ */
function renderKanbanDesign(ctx) {
  const { data, state, actions, skin } = ctx;
  const query = (state.kanbanQuery || "").trim().toLowerCase();
  const drawerOpen = state.kanbanDrawerOpen !== false;
  const columns = data.categories.filter((c) => c.id !== "all");

  const header = el("header", { className: "d-kanban-bar" }, [
    el("div", { className: "d-kanban-title" }, [
      el("strong", { textContent: `${data.profile.displayName} // Project Board` }),
      el("span", { className: "tag-pill", textContent: `7/10 ${skin.name}` })
    ]),
    el("div", { className: "d-kanban-tools" }, [
      el("input", {
        type: "search",
        className: "d-kanban-search",
        value: state.kanbanQuery || "",
        placeholder: "Filter board cards...",
        "aria-label": "Filter board cards",
        onInput: (e) => actions.setKanbanQuery(e.target.value)
      }),
      el("button", {
        type: "button",
        className: "ctrl-btn",
        textContent: drawerOpen ? "Hide Shell" : "Show Shell",
        onClick: () => actions.toggleKanbanDrawer()
      }),
      buildControlsFragment(ctx)
    ])
  ]);

  const board = el("main", { className: "d-kanban-board" }, columns.map((col) => {
    const items = data.projects.filter((p) => {
      if (p.category !== col.id) return false;
      if (!query) return true;
      return `${p.title} ${p.language} ${p.summary} ${p.tags.join(" ")}`.toLowerCase().includes(query);
    });
    return el("section", { className: "d-kanban-col" }, [
      el("div", { className: "d-kanban-colhead" }, [
        el("span", { textContent: col.label }),
        el("span", { className: "tag-pill", textContent: String(items.length) })
      ]),
      el("div", { className: "d-kanban-list" }, items.map((p) =>
        el("article", { className: "d-kanban-card" }, [
          el("div", { className: "card-top" }, [
            el("span", { className: "tag-pill", textContent: p.language }),
            p.url ? el("a", { href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "GH ↗" }) : null
          ]),
          el("h3", { textContent: p.title }),
          el("p", { textContent: p.summary }),
          el("button", { type: "button", className: "link-btn", textContent: "Open Spec →", onClick: () => actions.openProject(p.slug) })
        ])
      ))
    ]);
  }));

  const drawer = el("section", { className: `d-kanban-drawer${drawerOpen ? "" : " is-collapsed"}` }, [
    buildTerminalBox(ctx, { title: "KANBAN SHELL DRAWER", compact: true, quickCmds: ["help", "ui random", "skills", "clear"] })
  ]);

  return el("div", { className: "design-shell design-kanban" }, [header, board, drawer]);
}

/* ============================================================
   8. CYBERHUD — 3-Column Sci-Fi Cockpit & Target Lock
   ============================================================ */
function renderCyberHudDesign(ctx) {
  const { data, state, actions, skin } = ctx;
  const target = data.projects.find((p) => p.slug === state.selectedSlug) || data.projects[0];

  const topbar = el("header", { className: "d-hud-bar" }, [
    el("div", { className: "d-hud-id" }, [
      el("span", { className: "pulse-dot" }),
      el("strong", { textContent: `UNIT // ${data.profile.handle}` }),
      el("span", { className: "muted-meta", textContent: `8/10 ${skin.name}` })
    ]),
    buildControlsFragment(ctx)
  ]);

  const leftVitals = el("aside", { className: "d-hud-panel" }, [
    el("h2", { className: "d-hud-heading", textContent: "SYSTEM VITALS" }),
    el("p", { className: "d-hud-bio", textContent: data.profile.bio }),
    ...data.skillGroups.map((g, i) =>
      el("div", { className: "d-hud-gauge" }, [
        el("div", { className: "d-hud-gauge-row" }, [
          el("span", { textContent: g.group }),
          el("span", { textContent: `${84 + ((i * 4) % 15)}%` })
        ]),
        el("div", { className: "d-hud-meter" }, el("div", { className: "d-hud-fill", style: `width:${84 + ((i * 4) % 15)}%` })),
        el("div", { className: "muted-meta", textContent: g.items.join(" / ") })
      ])
    )
  ]);

  const centerSchematic = el("section", { className: "d-hud-center" }, [
    el("div", { className: "d-hud-panel d-hud-target" }, [
      el("div", { className: "d-hud-heading-row" }, [
        el("h2", { className: "d-hud-heading", textContent: `TARGET LOCK // ${target.slug.toUpperCase()}` }),
        el("span", { className: "tag-pill", textContent: target.language })
      ]),
      el("h3", { className: "d-hud-target-title", textContent: target.title }),
      el("p", { textContent: target.summary }),
      el("ul", { className: "d-hud-list" }, target.highlights.map((h) => el("li", { textContent: h }))),
      el("div", { className: "d-hud-actions" }, [
        el("button", { type: "button", className: "ctrl-btn ctrl-accent", textContent: "Open Schematic Modal", onClick: () => actions.openProject(target.slug) }),
        target.url ? el("a", { className: "ctrl-btn", href: target.url, target: "_blank", rel: "noopener noreferrer", textContent: "GitHub Uplink ↗" }) : null
      ])
    ]),
    buildTerminalBox(ctx, { title: skin.chromeTitle, compact: true, quickCmds: ["help", "ui random", "projects", "clear"] })
  ]);

  const rightRoster = el("aside", { className: "d-hud-panel" }, [
    el("h2", { className: "d-hud-heading", textContent: `TARGET ROSTER (${data.projects.length})` }),
    el("div", { className: "d-hud-roster" }, data.projects.map((p, i) =>
      el("button", {
        type: "button",
        className: `d-hud-roster-btn${p.slug === target.slug ? " is-locked" : ""}`,
        onClick: () => actions.selectSlug(p.slug)
      }, [
        el("span", { textContent: `${String(i + 1).padStart(2, "0")} ${p.title}` }),
        el("span", { className: "muted-meta", textContent: p.language })
      ])
    ))
  ]);

  return el("div", { className: "design-shell design-cyberhud" }, [
    topbar,
    el("main", { className: "d-hud-grid" }, [leftVitals, centerSchematic, rightRoster])
  ]);
}

/* ============================================================
   9. TIMELINE — Swiss Split-Pane Index & Sticky Reader
   ============================================================ */
function renderTimelineDesign(ctx) {
  const { data, state, actions, skin } = ctx;
  const list = filteredProjects(ctx);
  const selected = list.find((p) => p.slug === state.selectedSlug) || list[0] || data.projects[0];

  const header = el("header", { className: "d-split-bar" }, [
    el("div", { className: "d-split-brand" }, [
      el("h1", { textContent: `${data.profile.displayName} — ${data.profile.handle}` }),
      el("span", { className: "muted-meta", textContent: `9/10 ${skin.name} • ${data.profile.headline}` })
    ]),
    buildControlsFragment(ctx)
  ]);

  const leftIndex = el("section", { className: "d-split-index" }, [
    el("div", { className: "d-split-filterhead" }, [
      el("h2", { textContent: "INDEX" }),
      buildFilterPills(ctx)
    ]),
    el("div", { className: "d-split-rows" }, list.map((p, i) =>
      el("button", {
        type: "button",
        className: `d-split-row${p.slug === selected.slug ? " is-selected" : ""}`,
        onClick: () => actions.selectSlug(p.slug)
      }, [
        el("span", { className: "d-split-num", textContent: String(i + 1).padStart(2, "0") }),
        el("span", { className: "d-split-title", textContent: p.title }),
        el("span", { className: "d-split-lang", textContent: p.language })
      ])
    ))
  ]);

  const rightReader = el("aside", { className: "d-split-reader" }, [
    el("div", { className: "d-split-sheet" }, [
      el("span", { className: "muted-meta", textContent: `${selected.source.toUpperCase()} • ${selected.language}` }),
      el("h2", { textContent: selected.title }),
      el("p", { textContent: selected.summary }),
      el("ul", {}, selected.highlights.map((h) => el("li", { textContent: h }))),
      el("div", { className: "tag-wrap" }, selected.tags.map((t) => el("span", { className: "tag-pill", textContent: t }))),
      el("div", { className: "d-split-actions" }, [
        el("button", { type: "button", className: "ctrl-btn", textContent: "Expand Modal", onClick: () => actions.openProject(selected.slug) }),
        selected.url ? el("a", { className: "ctrl-btn", href: selected.url, target: "_blank", rel: "noopener noreferrer", textContent: "Repository ↗" }) : null
      ])
    ]),
    buildTerminalBox(ctx, { title: "MINIMAL SHELL", compact: true, quickCmds: ["help", "ui random", "skills", "clear"] })
  ]);

  return el("div", { className: "design-shell design-timeline" }, [
    header,
    el("main", { className: "d-split-main" }, [leftIndex, rightReader])
  ]);
}

/* ============================================================
   10. ZINE — Neo-Brutalist Poster Wall + Floating Dock
   ============================================================ */
function renderZineDesign(ctx) {
  const { data, actions, skin } = ctx;
  const list = filteredProjects(ctx);

  const posterHero = el("header", { className: "d-zine-hero" }, [
    el("div", { className: "d-zine-toprow" }, [
      el("span", { className: "d-zine-stamp", textContent: `ISSUE 10/10 // ${skin.name.toUpperCase()}` }),
      buildControlsFragment(ctx)
    ]),
    el("h1", { className: "d-zine-mega", textContent: data.profile.handle }),
    el("div", { className: "d-zine-subgrid" }, [
      el("p", { textContent: `${data.profile.displayName} — ${data.profile.headline}. ${data.profile.bio}` }),
      el("div", { className: "d-zine-badges" }, [
        el("span", { className: "d-zine-sticker", textContent: `${data.projects.length} BUILDS` }),
        el("span", { className: "d-zine-sticker is-alt", textContent: "10 RANDOM UIS" }),
        el("a", { className: "d-zine-sticker", href: data.profile.githubUrl, target: "_blank", rel: "noopener noreferrer", textContent: "GITHUB ↗" })
      ])
    ])
  ]);

  const zineWall = el("main", { className: "d-zine-wall" }, [
    el("div", { className: "d-zine-filterbar" }, [
      el("h2", { textContent: "CATALOGUE" }),
      buildFilterPills(ctx)
    ]),
    el("div", { className: "d-zine-rows" }, list.map((p, i) =>
      el("article", { className: "d-zine-item" }, [
        el("span", { className: "d-zine-index", textContent: `#${String(i + 1).padStart(2, "0")}` }),
        el("div", { className: "d-zine-content" }, [
          el("h3", { textContent: p.title }),
          el("p", { textContent: p.summary })
        ]),
        el("div", { className: "d-zine-actions" }, [
          el("span", { className: "tag-pill", textContent: p.language }),
          el("button", { type: "button", className: "ctrl-btn", textContent: "INSPECT", onClick: () => actions.openProject(p.slug) }),
          p.url ? el("a", { className: "ctrl-btn ctrl-accent", href: p.url, target: "_blank", rel: "noopener noreferrer", textContent: "REPO ↗" }) : null
        ])
      ])
    ))
  ]);

  const bottomDock = el("section", { className: "d-zine-dock" }, [
    buildTerminalBox(ctx, { title: "ZINE COMMAND DOCK", compact: true, quickCmds: ["help", "ui random", "whoami", "clear"] })
  ]);

  return el("div", { className: "design-shell design-zine" }, [posterHero, zineWall, bottomDock]);
}

export function renderDesignLayout(designId, ctx) {
  switch (designId) {
    case "terminal":
      return renderTerminalDesign(ctx);
    case "newspaper":
      return renderNewspaperDesign(ctx);
    case "os_desktop":
      return renderOsDesktopDesign(ctx);
    case "bento":
      return renderBentoDesign(ctx);
    case "ide":
      return renderIdeDesign(ctx);
    case "slides":
      return renderSlidesDesign(ctx);
    case "kanban":
      return renderKanbanDesign(ctx);
    case "cyberhud":
      return renderCyberHudDesign(ctx);
    case "timeline":
      return renderTimelineDesign(ctx);
    case "zine":
      return renderZineDesign(ctx);
    default:
      return renderTerminalDesign(ctx);
  }
}
