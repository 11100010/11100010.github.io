import { APP_META, PROFILE, CATEGORIES, PROJECTS, SKILL_GROUPS } from "./data.js";
import { executeCommand, getCompletions, validateConfig } from "./terminal.js";

const STORAGE_KEY = "11100010_terminal_prefs_v1";

const siteData = {
  appMeta: APP_META,
  profile: PROFILE,
  categories: CATEGORIES,
  projects: PROJECTS,
  skillGroups: SKILL_GROUPS
};

const state = {
  theme: "dark",
  scanlines: "on",
  activeCategory: "all",
  history: [],
  historyIndex: -1
};

function loadPreferences() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = validateConfig(JSON.parse(raw));
    state.theme = parsed.theme;
    state.scanlines = parsed.scanlines;
    state.history = parsed.history;
    state.historyIndex = state.history.length;
    if (CATEGORIES.some((c) => c.id === parsed.activeCategory)) {
      state.activeCategory = parsed.activeCategory;
    }
  } catch {
    // Fall back safely to defaults when storage is unavailable or corrupted.
  }
}

function savePreferences() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        theme: state.theme,
        scanlines: state.scanlines,
        history: state.history.slice(-50),
        activeCategory: state.activeCategory
      })
    );
  } catch {
    // Ignore storage quota / privacy mode failures.
  }
}

function applyAppearance() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-scanlines", state.scanlines);

  const themeBtn = document.getElementById("btn-theme");
  if (themeBtn) {
    themeBtn.textContent = state.theme === "dark" ? "Theme: Dark" : "Theme: Light";
    themeBtn.setAttribute("aria-pressed", String(state.theme === "light"));
  }

  const crtBtn = document.getElementById("btn-scanlines");
  if (crtBtn) {
    crtBtn.textContent = state.scanlines === "on" ? "CRT: On" : "CRT: Off";
    crtBtn.setAttribute("aria-pressed", String(state.scanlines === "on"));
  }
}

function appendTerminalLines(lines) {
  const output = document.getElementById("terminal-output");
  if (!output) return;
  for (const entry of lines) {
    const div = document.createElement("div");
    div.className = `term-line tone-${entry.tone || "normal"}`;
    div.textContent = entry.text;
    output.appendChild(div);
  }
  output.scrollTop = output.scrollHeight;
}

function printWelcomeBanner() {
  appendTerminalLines([
    { text: `${PROFILE.promptHost} — Personal Site & Terminal Shell v${APP_META.version}`, tone: "accent" },
    { text: `Hosted at ${PROFILE.siteUrl} | GitHub: ${PROFILE.githubUrl}`, tone: "muted" },
    { text: `Type "help" for commands, "projects" to browse builds, or click any quick command above.`, tone: "muted" },
    { text: "" }
  ]);
}

function exportConfigFile() {
  const payload = {
    app: APP_META.name,
    version: APP_META.version,
    theme: state.theme,
    scanlines: state.scanlines,
    activeCategory: state.activeCategory,
    history: state.history.slice(-50)
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `11100010-terminal-config-v${APP_META.version}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function runShellCommand(rawCommand) {
  const trimmed = rawCommand.trim();
  if (!trimmed) return;

  appendTerminalLines([{ text: `${PROFILE.promptHost}:~$ ${trimmed}`, tone: "cmd" }]);
  if (state.history[state.history.length - 1] !== trimmed) {
    state.history.push(trimmed);
    if (state.history.length > 50) state.history.shift();
  }
  state.historyIndex = state.history.length;
  savePreferences();

  const result = executeCommand(trimmed, { data: siteData, state });
  if (result.lines.length > 0) {
    appendTerminalLines(result.lines);
  }

  for (const effect of result.effects) {
    if (effect.type === "clear") {
      const output = document.getElementById("terminal-output");
      if (output) output.innerHTML = "";
    } else if (effect.type === "theme") {
      state.theme = effect.value;
      applyAppearance();
      savePreferences();
    } else if (effect.type === "scanlines") {
      state.scanlines = effect.value;
      applyAppearance();
      savePreferences();
    } else if (effect.type === "filter") {
      state.activeCategory = effect.value;
      renderFilters();
      renderProjects();
      savePreferences();
    } else if (effect.type === "openModal") {
      if (effect.target === "changelog") {
        openChangelogModal();
      } else if (effect.target === "project") {
        openProjectModal(effect.slug);
      }
    } else if (effect.type === "openUrl") {
      window.open(effect.url, "_blank", "noopener,noreferrer");
    } else if (effect.type === "exportConfig") {
      exportConfigFile();
    }
  }
}

function renderFilters() {
  const container = document.getElementById("filter-tabs");
  if (!container) return;
  container.innerHTML = "";
  for (const cat of CATEGORIES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `filter-btn${state.activeCategory === cat.id ? " active" : ""}`;
    btn.textContent = cat.label;
    btn.addEventListener("click", () => {
      state.activeCategory = cat.id;
      renderFilters();
      renderProjects();
      savePreferences();
    });
    container.appendChild(btn);
  }
}

function renderProjects() {
  const grid = document.getElementById("projects-grid");
  if (!grid) return;
  grid.innerHTML = "";

  const list = state.activeCategory === "all"
    ? PROJECTS
    : PROJECTS.filter((p) => p.category === state.activeCategory);

  for (const project of list) {
    const card = document.createElement("article");
    card.className = "project-card";

    const top = document.createElement("div");
    const metaRow = document.createElement("div");
    metaRow.className = "card-top";

    const badge = document.createElement("span");
    badge.className = `card-source${project.source === "github" ? " is-github" : ""}`;
    badge.textContent = project.source === "github" ? "GitHub" : "Workspace";

    const lang = document.createElement("span");
    lang.className = "card-lang";
    lang.textContent = project.language;

    metaRow.append(badge, lang);

    const title = document.createElement("h3");
    title.className = "card-title";
    title.textContent = project.title;

    const summary = document.createElement("p");
    summary.className = "card-summary";
    summary.textContent = project.summary;

    top.append(metaRow, title, summary);

    const bottom = document.createElement("div");
    const tags = document.createElement("div");
    tags.className = "tag-row";
    for (const tagText of project.tags) {
      const span = document.createElement("span");
      span.className = "tag";
      span.textContent = tagText;
      tags.appendChild(span);
    }

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const inspectBtn = document.createElement("button");
    inspectBtn.type = "button";
    inspectBtn.className = "btn-pill";
    inspectBtn.textContent = "Inspect";
    inspectBtn.addEventListener("click", () => openProjectModal(project.slug));
    actions.appendChild(inspectBtn);

    if (project.url) {
      const link = document.createElement("a");
      link.className = "card-link";
      link.href = project.url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = "Repo ↗";
      actions.appendChild(link);
    } else {
      const slugHint = document.createElement("span");
      slugHint.className = "card-lang";
      slugHint.textContent = `cat projects/${project.slug}.md`;
      actions.appendChild(slugHint);
    }

    bottom.append(tags, actions);
    card.append(top, bottom);
    grid.appendChild(card);
  }
}

function renderSkills() {
  const grid = document.getElementById("skills-grid");
  if (!grid) return;
  grid.innerHTML = "";

  for (const group of SKILL_GROUPS) {
    const box = document.createElement("div");
    box.className = "skill-box";

    const heading = document.createElement("h3");
    heading.textContent = group.group;

    const list = document.createElement("div");
    list.className = "skill-list";
    for (const item of group.items) {
      const span = document.createElement("span");
      span.className = "tag";
      span.textContent = item;
      list.appendChild(span);
    }

    box.append(heading, list);
    grid.appendChild(box);
  }
}

function openModal(titleText, buildBodyFn) {
  const backdrop = document.getElementById("modal-backdrop");
  const titleEl = document.getElementById("modal-title");
  const bodyEl = document.getElementById("modal-body");
  if (!backdrop || !titleEl || !bodyEl) return;

  titleEl.textContent = titleText;
  bodyEl.innerHTML = "";
  buildBodyFn(bodyEl);
  backdrop.hidden = false;
  document.getElementById("modal-close")?.focus();
}

function closeModal() {
  const backdrop = document.getElementById("modal-backdrop");
  if (backdrop) backdrop.hidden = true;
}

function openProjectModal(slug) {
  const project = PROJECTS.find((p) => p.slug === slug);
  if (!project) return;

  openModal(project.title, (body) => {
    const meta = document.createElement("p");
    meta.style.fontFamily = "var(--font-mono)";
    meta.style.fontSize = "0.82rem";
    meta.style.color = "var(--text-muted)";
    meta.textContent = `${project.language} • ${project.source === "github" ? "Public GitHub Repository" : "Local Workspace Project"}`;

    const summary = document.createElement("p");
    summary.textContent = project.summary;

    const ul = document.createElement("ul");
    for (const item of project.highlights) {
      const li = document.createElement("li");
      li.textContent = item;
      ul.appendChild(li);
    }

    body.append(meta, summary, ul);

    if (project.url) {
      const linkWrap = document.createElement("p");
      const a = document.createElement("a");
      a.href = project.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = `Open ${project.url} ↗`;
      linkWrap.appendChild(a);
      body.appendChild(linkWrap);
    }
  });
}

function openChangelogModal() {
  openModal(`What's New — v${APP_META.version}`, (body) => {
    for (const rel of APP_META.releases) {
      const heading = document.createElement("h3");
      heading.style.fontFamily = "var(--font-mono)";
      heading.style.fontSize = "0.95rem";
      heading.textContent = `v${rel.version} (${rel.date})`;
      body.appendChild(heading);

      for (const sec of rel.sections) {
        const sub = document.createElement("strong");
        sub.textContent = sec.heading;
        const ul = document.createElement("ul");
        for (const item of sec.items) {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        }
        body.append(sub, ul);
      }
    }
  });
}

function openConfigModal() {
  openModal("Preferences & Backup", (body) => {
    const desc = document.createElement("p");
    desc.textContent = "Export your theme, CRT scanline setting, active filter, and command history as JSON, or restore from a saved backup file.";

    const actions = document.createElement("div");
    actions.className = "config-actions";

    const exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "btn-pill btn-version";
    exportBtn.textContent = "Export Config JSON";
    exportBtn.addEventListener("click", () => {
      exportConfigFile();
      status.textContent = "Exported configuration JSON.";
      status.className = "status-banner";
    });

    const importLabel = document.createElement("label");
    importLabel.className = "btn-pill";
    importLabel.textContent = "Import Config JSON";

    const fileInput = document.createElement("input");
    fileInput.type = "file";
    fileInput.accept = "application/json,.json";
    fileInput.hidden = true;
    fileInput.addEventListener("change", () => {
      const file = fileInput.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const validated = validateConfig(JSON.parse(String(reader.result || "")));
          state.theme = validated.theme;
          state.scanlines = validated.scanlines;
          state.history = validated.history;
          state.historyIndex = state.history.length;
          if (CATEGORIES.some((c) => c.id === validated.activeCategory)) {
            state.activeCategory = validated.activeCategory;
          }
          applyAppearance();
          renderFilters();
          renderProjects();
          savePreferences();
          status.textContent = "Preferences restored successfully.";
          status.className = "status-banner";
        } catch (err) {
          status.textContent = `Import failed: ${err instanceof Error ? err.message : "Invalid JSON"}`;
          status.className = "status-banner is-error";
        }
      };
      reader.onerror = () => {
        status.textContent = "Unable to read selected file.";
        status.className = "status-banner is-error";
      };
      reader.readAsText(file);
    });

    importLabel.appendChild(fileInput);

    const status = document.createElement("div");
    status.className = "status-banner";

    actions.append(exportBtn, importLabel);
    body.append(desc, actions, status);
  });
}

function hydrateDynamicMetadata() {
  const versionBtn = document.getElementById("btn-version");
  if (versionBtn) {
    versionBtn.textContent = `v${APP_META.version}`;
  }
  const footerMeta = document.getElementById("footer-meta");
  if (footerMeta) {
    footerMeta.textContent = `${PROFILE.displayName} (${PROFILE.handle}) • ${PROFILE.domain} • v${APP_META.version}`;
  }
}

function bindEvents() {
  const input = document.getElementById("terminal-input");
  const termWindow = document.getElementById("terminal-body");

  termWindow?.addEventListener("click", () => input?.focus());

  input?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      const val = input.value;
      input.value = "";
      runShellCommand(val);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (state.historyIndex > 0) {
        state.historyIndex -= 1;
        input.value = state.history[state.historyIndex] || "";
      }
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (state.historyIndex < state.history.length - 1) {
        state.historyIndex += 1;
        input.value = state.history[state.historyIndex] || "";
      } else {
        state.historyIndex = state.history.length;
        input.value = "";
      }
    } else if (event.key === "Tab") {
      event.preventDefault();
      const matches = getCompletions(input.value, siteData);
      if (matches.length === 1) {
        const parts = input.value.trimStart().split(/\s+/);
        if (parts.length <= 1 && !/\s$/.test(input.value)) {
          input.value = `${matches[0]} `;
        } else if (/\s$/.test(input.value)) {
          input.value = `${input.value}${matches[0]}`;
        } else {
          parts[parts.length - 1] = matches[0];
          input.value = parts.join(" ");
        }
      } else if (matches.length > 1) {
        appendTerminalLines([{ text: matches.join("   "), tone: "muted" }]);
      }
    } else if (event.ctrlKey && event.key.toLowerCase() === "l") {
      event.preventDefault();
      runShellCommand("clear");
    }
  });

  document.querySelectorAll("[data-quick-cmd]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const cmd = btn.getAttribute("data-quick-cmd") || "";
      runShellCommand(cmd);
      input?.focus();
    });
  });

  document.getElementById("btn-theme")?.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    applyAppearance();
    savePreferences();
  });

  document.getElementById("btn-scanlines")?.addEventListener("click", () => {
    state.scanlines = state.scanlines === "on" ? "off" : "on";
    applyAppearance();
    savePreferences();
  });

  document.getElementById("btn-version")?.addEventListener("click", openChangelogModal);
  document.getElementById("btn-config")?.addEventListener("click", openConfigModal);
  document.getElementById("modal-close")?.addEventListener("click", closeModal);

  document.getElementById("modal-backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
    if (event.key === "/" && document.activeElement !== input) {
      const backdrop = document.getElementById("modal-backdrop");
      if (backdrop?.hidden) {
        event.preventDefault();
        input?.focus();
      }
    }
  });
}

function init() {
  loadPreferences();
  applyAppearance();
  hydrateDynamicMetadata();
  renderFilters();
  renderProjects();
  renderSkills();
  printWelcomeBanner();
  bindEvents();
}

init();
