import { APP_META, PROFILE, UI_SKINS, CATEGORIES, PROJECTS, SKILL_GROUPS } from "./data.js";
import {
  executeCommand,
  findUiSkin,
  getCompletions,
  pickRandomUi,
  resolveInitialUi,
  validateConfig
} from "./terminal.js";
import { renderDesignLayout } from "./designs.js";

const STORAGE_KEY = "11100010_terminal_prefs_v1";
const LAST_UI_KEY = "11100010_last_ui_v1";

const siteData = {
  appMeta: APP_META,
  profile: PROFILE,
  uiSkins: UI_SKINS,
  categories: CATEGORIES,
  projects: PROJECTS,
  skillGroups: SKILL_GROUPS
};

const state = {
  theme: "dark",
  scanlines: "on",
  activeCategory: "all",
  activeUi: "terminal",
  pinnedUi: null,
  uiSelectionReason: "random",
  history: [],
  historyIndex: -1,
  terminalBuffer: [],
  selectedSlug: PROJECTS[0].slug,
  ideFile: "about.md",
  slideIndex: 0,
  osActiveWindow: "projects",
  osStartOpen: false,
  kanbanQuery: "",
  kanbanDrawerOpen: true
};

const validUiIds = UI_SKINS.map((s) => s.id);

function readStorage(storage, key) {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(storage, key, value) {
  try {
    storage.setItem(key, value);
  } catch {
    // Ignore storage quota or private mode restrictions.
  }
}

function loadPreferences() {
  try {
    const raw = readStorage(localStorage, STORAGE_KEY);
    if (!raw) return;
    const parsed = validateConfig(JSON.parse(raw), validUiIds);
    state.theme = parsed.theme;
    state.scanlines = parsed.scanlines;
    state.history = parsed.history;
    state.historyIndex = state.history.length;
    state.pinnedUi = parsed.pinnedUi;
    if (CATEGORIES.some((c) => c.id === parsed.activeCategory)) {
      state.activeCategory = parsed.activeCategory;
    }
  } catch {
    // Fall back safely to defaults when storage is unavailable or corrupted.
  }
}

function savePreferences() {
  writeStorage(
    localStorage,
    STORAGE_KEY,
    JSON.stringify({
      theme: state.theme,
      scanlines: state.scanlines,
      history: state.history.slice(-50),
      activeCategory: state.activeCategory,
      pinnedUi: state.pinnedUi
    })
  );
}

function initializeUiSelection() {
  const params = new URLSearchParams(window.location.search);
  const queryUi = params.get("ui");
  const lastUi = readStorage(localStorage, LAST_UI_KEY);
  const resolved = resolveInitialUi({
    skins: UI_SKINS,
    queryUi,
    pinnedUi: state.pinnedUi,
    lastUi
  });
  state.activeUi = resolved.skin.id;
  state.uiSelectionReason = resolved.reason;
  writeStorage(localStorage, LAST_UI_KEY, state.activeUi);
}

function seedWelcomeBanner() {
  const skin = findUiSkin(UI_SKINS, state.activeUi) || UI_SKINS[0];
  state.terminalBuffer = [
    { text: `${PROFILE.promptHost} — Personal Site & Shell v${APP_META.version}`, tone: "accent" },
    { text: `Serving Design [${skin.number}/${UI_SKINS.length}]: ${skin.name} (${skin.id}) — ${skin.tagline}`, tone: "amber" },
    { text: `Domain: ${PROFILE.siteUrl} | GitHub: ${PROFILE.githubUrl}`, tone: "muted" },
    { text: `Type "help" for commands, "ui list" to inspect all 10 designs, or "ui random" to shuffle.`, tone: "muted" },
    { text: "" }
  ];
}

function flushTerminalBuffer() {
  const output = document.getElementById("terminal-output");
  if (!output) return;
  output.innerHTML = "";
  for (const entry of state.terminalBuffer) {
    const div = document.createElement("div");
    div.className = `term-line tone-${entry.tone || "normal"}`;
    div.textContent = entry.text;
    output.appendChild(div);
  }
  output.scrollTop = output.scrollHeight;
}

function appendTerminalLines(lines) {
  state.terminalBuffer.push(...lines);
  if (state.terminalBuffer.length > 300) {
    state.terminalBuffer = state.terminalBuffer.slice(-300);
  }
  flushTerminalBuffer();
}

function exportConfigFile() {
  const payload = {
    app: APP_META.name,
    version: APP_META.version,
    theme: state.theme,
    scanlines: state.scanlines,
    activeCategory: state.activeCategory,
    pinnedUi: state.pinnedUi,
    history: state.history.slice(-50)
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `11100010-config-v${APP_META.version}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function bindTerminalInput({ focusAfter = false } = {}) {
  const input = document.getElementById("terminal-input");
  if (!input) return;

  input.addEventListener("keydown", (event) => {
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

  if (focusAfter) input.focus();
}

function renderApp({ preserveInputFocus = false } = {}) {
  const skin = findUiSkin(UI_SKINS, state.activeUi) || UI_SKINS[0];
  document.documentElement.setAttribute("data-ui", skin.id);
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-scanlines", state.scanlines);

  const root = document.getElementById("app-root");
  if (!root) return;

  const actions = {
    switchUi: (nextId, reason = "manual") => {
      const nextSkin = findUiSkin(UI_SKINS, nextId);
      if (!nextSkin) return;
      state.activeUi = nextSkin.id;
      state.uiSelectionReason = reason;
      writeStorage(localStorage, LAST_UI_KEY, nextSkin.id);
      renderApp();
    },
    shuffleUi: () => {
      const picked = pickRandomUi(UI_SKINS, { excludeId: state.activeUi });
      state.activeUi = picked.id;
      state.uiSelectionReason = "random";
      writeStorage(localStorage, LAST_UI_KEY, picked.id);
      state.terminalBuffer.push({
        text: `Shuffled Design -> [${picked.number}/${UI_SKINS.length}] ${picked.name} (${picked.id})`,
        tone: "accent"
      });
      renderApp();
    },
    toggleTheme: () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      savePreferences();
      renderApp();
    },
    setCategory: (catId) => {
      state.activeCategory = catId;
      savePreferences();
      renderApp();
    },
    selectSlug: (slug) => {
      state.selectedSlug = slug;
      renderApp();
    },
    setIdeFile: (fileKey) => {
      state.ideFile = fileKey;
      renderApp();
    },
    setSlide: (idx) => {
      state.slideIndex = idx;
      renderApp();
    },
    setOsWindow: (winId) => {
      state.osActiveWindow = winId;
      state.osStartOpen = false;
      renderApp();
    },
    toggleOsStart: (forceVal) => {
      state.osStartOpen = typeof forceVal === "boolean" ? forceVal : !state.osStartOpen;
      renderApp();
    },
    setKanbanQuery: (q) => {
      state.kanbanQuery = q;
      const activeEl = document.activeElement;
      const caret = activeEl && activeEl.classList.contains("d-kanban-search")
        ? activeEl.selectionStart
        : null;
      renderApp();
      if (caret !== null) {
        const search = document.querySelector(".d-kanban-search");
        search?.focus();
        search?.setSelectionRange(caret, caret);
      }
    },
    toggleKanbanDrawer: () => {
      state.kanbanDrawerOpen = !state.kanbanDrawerOpen;
      renderApp();
    },
    openProject: (slug) => openProjectModal(slug),
    openChangelog: () => openChangelogModal(),
    openConfig: () => openConfigModal(),
    runCommand: (cmd) => runShellCommand(cmd)
  };

  root.innerHTML = "";
  root.appendChild(renderDesignLayout(skin.id, { data: siteData, state, skin, actions }));
  flushTerminalBuffer();
  bindTerminalInput({ focusAfter: preserveInputFocus });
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

  let needsRender = false;

  for (const effect of result.effects) {
    if (effect.type === "clear") {
      state.terminalBuffer = [];
      flushTerminalBuffer();
    } else if (effect.type === "ui") {
      const nextSkin = findUiSkin(UI_SKINS, effect.value);
      if (nextSkin) {
        state.activeUi = nextSkin.id;
        state.uiSelectionReason = "manual";
        writeStorage(localStorage, LAST_UI_KEY, nextSkin.id);
        needsRender = true;
      }
    } else if (effect.type === "pinUi") {
      state.pinnedUi = effect.value;
      state.uiSelectionReason = effect.value ? "pinned" : "random";
      savePreferences();
      needsRender = true;
    } else if (effect.type === "theme") {
      state.theme = effect.value;
      savePreferences();
      needsRender = true;
    } else if (effect.type === "scanlines") {
      state.scanlines = effect.value;
      document.documentElement.setAttribute("data-scanlines", state.scanlines);
      savePreferences();
    } else if (effect.type === "filter") {
      state.activeCategory = effect.value;
      savePreferences();
      needsRender = true;
    } else if (effect.type === "openModal") {
      if (effect.target === "changelog") openChangelogModal();
      else if (effect.target === "project") openProjectModal(effect.slug);
    } else if (effect.type === "openUrl") {
      window.open(effect.url, "_blank", "noopener,noreferrer");
    } else if (effect.type === "exportConfig") {
      exportConfigFile();
    }
  }

  if (needsRender) {
    renderApp({ preserveInputFocus: true });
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
    meta.className = "muted-meta";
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
  openModal("Preferences, Design Pinning & Backup", (body) => {
    const desc = document.createElement("p");
    desc.textContent = "Every fresh visit randomly serves one of 10 distinct designs. You can pin the active design here, re-enable random-on-visit, toggle CRT scanlines, or export/import JSON preferences.";

    const actions = document.createElement("div");
    actions.className = "config-actions";

    const status = document.createElement("div");
    status.className = "status-banner";

    const pinBtn = document.createElement("button");
    pinBtn.type = "button";
    pinBtn.className = "ctrl-btn";
    const updatePinLabel = () => {
      pinBtn.textContent = state.pinnedUi === state.activeUi
        ? `Unpin "${state.activeUi}" (Enable Random)`
        : `Pin Current Design (${state.activeUi})`;
    };
    updatePinLabel();
    pinBtn.addEventListener("click", () => {
      if (state.pinnedUi === state.activeUi) {
        state.pinnedUi = null;
        state.uiSelectionReason = "random";
        status.textContent = "Random-on-visit mode restored.";
      } else {
        state.pinnedUi = state.activeUi;
        state.uiSelectionReason = "pinned";
        status.textContent = `Pinned design to "${state.activeUi}".`;
      }
      status.className = "status-banner";
      updatePinLabel();
      savePreferences();
    });

    const crtBtn = document.createElement("button");
    crtBtn.type = "button";
    crtBtn.className = "ctrl-btn";
    crtBtn.textContent = `Scanlines: ${state.scanlines === "on" ? "On" : "Off"}`;
    crtBtn.addEventListener("click", () => {
      state.scanlines = state.scanlines === "on" ? "off" : "on";
      crtBtn.textContent = `Scanlines: ${state.scanlines === "on" ? "On" : "Off"}`;
      document.documentElement.setAttribute("data-scanlines", state.scanlines);
      savePreferences();
    });

    const exportBtn = document.createElement("button");
    exportBtn.type = "button";
    exportBtn.className = "ctrl-btn ctrl-accent";
    exportBtn.textContent = "Export Config JSON";
    exportBtn.addEventListener("click", () => {
      exportConfigFile();
      status.textContent = "Exported configuration JSON.";
      status.className = "status-banner";
    });

    const importLabel = document.createElement("label");
    importLabel.className = "ctrl-btn";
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
          const validated = validateConfig(JSON.parse(String(reader.result || "")), validUiIds);
          state.theme = validated.theme;
          state.scanlines = validated.scanlines;
          state.history = validated.history;
          state.historyIndex = state.history.length;
          state.pinnedUi = validated.pinnedUi;
          if (validated.pinnedUi) {
            state.activeUi = validated.pinnedUi;
            state.uiSelectionReason = "pinned";
          }
          if (CATEGORIES.some((c) => c.id === validated.activeCategory)) {
            state.activeCategory = validated.activeCategory;
          }
          updatePinLabel();
          savePreferences();
          renderApp();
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
    actions.append(pinBtn, crtBtn, exportBtn, importLabel);
    body.append(desc, actions, status);
  });
}

function bindGlobalEvents() {
  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", (event) => {
    if (event.target === event.currentTarget) closeModal();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeModal();
    const activeTag = document.activeElement?.tagName;
    const typing = activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT";
    if (event.key === "/" && !typing) {
      const backdrop = document.getElementById("modal-backdrop");
      if (backdrop?.hidden) {
        event.preventDefault();
        document.getElementById("terminal-input")?.focus();
      }
    }
    if (!typing && state.activeUi === "slides") {
      if (event.key === "ArrowRight") {
        state.slideIndex = Math.min(4, state.slideIndex + 1);
        renderApp();
      } else if (event.key === "ArrowLeft") {
        state.slideIndex = Math.max(0, state.slideIndex - 1);
        renderApp();
      }
    }
  });
}

function init() {
  loadPreferences();
  initializeUiSelection();
  seedWelcomeBanner();
  bindGlobalEvents();
  renderApp();
}

init();
