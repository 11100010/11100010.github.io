import { APP_META, PROFILE } from "./data.js";
import { getCompletions, parseSlashCommand, validateConfig } from "./terminal.js";

const STORAGE_KEY = "11100010_hacker_chat_prefs_v2";

const state = {
  mode: "guest", // "guest" | "admin"
  theme: "dark",
  scanlines: "on",
  relayUrl: PROFILE.defaultRelayUrl,
  relayOnline: false,
  accessKey: "",
  handle: "anon",
  adminSecret: "",
  adminUnlocked: false,
  selectedKeyId: null,
  activeThread: null,
  adminThreads: [],
  sysLogs: []
};

let pollTimer = null;

function loadPrefs() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const cfg = validateConfig(JSON.parse(raw));
      state.theme = cfg.theme;
      state.scanlines = cfg.scanlines;
      if (cfg.relayUrl) state.relayUrl = cfg.relayUrl;
      if (cfg.handle) state.handle = cfg.handle;
    }
  } catch {
    // Ignore storage failures.
  }

  const params = new URLSearchParams(window.location.search);
  const apiParam = params.get("api");
  if (apiParam) {
    state.relayUrl = apiParam.trim().replace(/\/+$/, "");
  }
  const keyParam = params.get("key");
  if (keyParam) {
    state.accessKey = keyParam.trim();
  }
}

function savePrefs() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        theme: state.theme,
        scanlines: state.scanlines,
        relayUrl: state.relayUrl,
        handle: state.handle
      })
    );
  } catch {
    // Ignore storage failures.
  }
}

function pushSysLog(text, tone = "muted") {
  state.sysLogs.push({ kind: "sys", text, tone });
  if (state.sysLogs.length > 100) state.sysLogs.shift();
  renderChatLog();
}

function applyAppearance() {
  document.documentElement.setAttribute("data-theme", state.theme);
  document.documentElement.setAttribute("data-scanlines", state.scanlines);

  const vBtn = document.getElementById("btn-version");
  if (vBtn) vBtn.textContent = `v${APP_META.version}`;

  const tBtn = document.getElementById("btn-theme");
  if (tBtn) tBtn.textContent = state.theme === "dark" ? "Light" : "Dark";

  const cBtn = document.getElementById("btn-scanlines");
  if (cBtn) cBtn.textContent = state.scanlines === "on" ? "CRT: On" : "CRT: Off";

  document.getElementById("mode-guest")?.classList.toggle("is-active", state.mode === "guest");
  document.getElementById("mode-admin")?.classList.toggle("is-active", state.mode === "admin");
  const guestPanel = document.getElementById("guest-panel");
  const adminPanel = document.getElementById("admin-panel");
  if (guestPanel) guestPanel.hidden = state.mode !== "guest";
  if (adminPanel) adminPanel.hidden = state.mode !== "admin";

  const dot = document.getElementById("relay-dot");
  const statusEl = document.getElementById("relay-status");
  if (dot) dot.classList.toggle("is-online", state.relayOnline);
  if (statusEl) {
    statusEl.classList.toggle("is-online", state.relayOnline);
    statusEl.textContent = state.relayOnline ? "ONLINE" : "OFFLINE";
  }

  const relayInput = document.getElementById("relay-url-input");
  if (relayInput && document.activeElement !== relayInput) {
    relayInput.value = state.relayUrl;
  }
  const keyInput = document.getElementById("guest-key-input");
  if (keyInput && document.activeElement !== keyInput && state.accessKey) {
    keyInput.value = state.accessKey;
  }
  const handleInput = document.getElementById("guest-handle-input");
  if (handleInput && document.activeElement !== handleInput) {
    handleInput.value = state.handle;
  }
}

async function apiFetch(pathname, { method = "GET", headers = {}, body = null } = {}) {
  const res = await fetch(`${state.relayUrl}${pathname}`, {
    method,
    headers: {
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...headers
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `HTTP ${res.status}`);
  }
  return data;
}

async function pingRelay() {
  try {
    await apiFetch("/api/health");
    state.relayOnline = true;
    applyAppearance();
    return true;
  } catch {
    state.relayOnline = false;
    applyAppearance();
    return false;
  }
}

async function syncGuestThread({ quiet = false } = {}) {
  if (!state.accessKey) return;
  try {
    const data = await apiFetch("/api/thread", {
      headers: { "X-Access-Key": state.accessKey }
    });
    state.relayOnline = true;
    state.activeThread = data.thread;
    document.getElementById("thread-banner").textContent =
      `Connected 1-on-1 Thread: ${data.thread.label} (@${data.thread.senderHandle})`;
    document.getElementById("poll-meta").textContent = `Synced ${new Date().toLocaleTimeString()}`;
    applyAppearance();
    renderChatLog();
  } catch (err) {
    if (!quiet) pushSysLog(`Connect failed: ${err.message}`, "error");
    await pingRelay();
  }
}

async function syncAdminInbox({ quiet = false } = {}) {
  if (!state.adminSecret) return;
  try {
    const data = await apiFetch("/api/admin/threads", {
      headers: { "X-Admin-Secret": state.adminSecret }
    });
    state.relayOnline = true;
    state.adminUnlocked = true;
    state.adminThreads = data.threads;
    document.getElementById("admin-controls").hidden = false;

    if (!state.selectedKeyId && state.adminThreads.length > 0) {
      state.selectedKeyId = state.adminThreads[0].keyId;
    }
    if (state.selectedKeyId) {
      const detail = await apiFetch(`/api/admin/threads/${encodeURIComponent(state.selectedKeyId)}`, {
        headers: { "X-Admin-Secret": state.adminSecret }
      });
      state.activeThread = detail.thread;
      document.getElementById("thread-banner").textContent =
        `Admin Inbox -> ${detail.thread.label} (${detail.thread.keyId}) [${detail.thread.key.active ? "ACTIVE" : "REVOKED"}]`;
    } else {
      state.activeThread = null;
      document.getElementById("thread-banner").textContent = "Admin Inbox unlocked — mint a key to start.";
    }
    document.getElementById("poll-meta").textContent = `Synced ${new Date().toLocaleTimeString()}`;
    applyAppearance();
    renderAdminThreads();
    renderChatLog();
  } catch (err) {
    state.adminUnlocked = false;
    if (!quiet) pushSysLog(`Admin auth failed: ${err.message}`, "error");
    await pingRelay();
  }
}

function renderAdminThreads() {
  const listEl = document.getElementById("admin-thread-list");
  if (!listEl) return;
  listEl.innerHTML = "";

  for (const t of state.adminThreads) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `thread-item${t.keyId === state.selectedKeyId ? " is-selected" : ""}`;

    const top = document.createElement("div");
    top.className = "thread-top";
    const name = document.createElement("span");
    name.textContent = `${t.label} (@${t.senderHandle})`;
    top.appendChild(name);
    if (t.unreadByAdmin > 0) {
      const badge = document.createElement("span");
      badge.className = "unread-badge";
      badge.textContent = `${t.unreadByAdmin} new`;
      top.appendChild(badge);
    }

    const meta = document.createElement("div");
    meta.className = "thread-meta";
    meta.textContent = `${t.keyId} • ${t.key.active ? "ACTIVE" : "REVOKED"} • ${t.messageCount} msg(s)`;

    const actions = document.createElement("div");
    actions.className = "row-actions";
    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn";
    toggleBtn.textContent = t.key.active ? "Revoke Key" : "Reactivate";
    toggleBtn.addEventListener("click", async (e) => {
      e.stopPropagation();
      await toggleKeyStatus(t.keyId);
    });
    actions.appendChild(toggleBtn);

    btn.append(top, meta, actions);
    btn.addEventListener("click", async () => {
      state.selectedKeyId = t.keyId;
      await syncAdminInbox();
    });
    listEl.appendChild(btn);
  }
}

function renderChatLog() {
  const logEl = document.getElementById("chat-log");
  if (!logEl) return;
  logEl.innerHTML = "";

  if (state.activeThread && Array.isArray(state.activeThread.messages)) {
    for (const m of state.activeThread.messages) {
      const row = document.createElement("div");
      row.className = `msg-row ${m.from === "admin" ? "is-admin" : "is-sender"}`;

      const meta = document.createElement("div");
      meta.className = "msg-meta";
      const author = document.createElement("span");
      author.className = "msg-author";
      author.textContent = m.from === "admin" ? "11100010" : (m.handle || "anon");
      const ts = document.createElement("span");
      ts.textContent = ` • ${new Date(m.at).toLocaleString()}`;
      meta.append(author, ts);

      const body = document.createElement("div");
      body.className = "msg-body";
      body.textContent = m.text;

      row.append(meta, body);
      logEl.appendChild(row);
    }
  }

  for (const entry of state.sysLogs) {
    const line = document.createElement("div");
    line.className = `sys-line tone-${entry.tone || "muted"}`;
    line.textContent = entry.text;
    logEl.appendChild(line);
  }

  logEl.scrollTop = logEl.scrollHeight;
}

async function mintNewKey(label) {
  try {
    const res = await apiFetch("/api/admin/keys", {
      method: "POST",
      headers: { "X-Admin-Secret": state.adminSecret },
      body: { label }
    });
    const inviteUrl = `${window.location.origin}${window.location.pathname}?key=${encodeURIComponent(res.plaintextKey)}&api=${encodeURIComponent(state.relayUrl)}`;
    const box = document.getElementById("minted-key-box");
    if (box) {
      box.hidden = false;
      box.textContent = `Key (${res.keyRecord.label}): ${res.plaintextKey}\nInvite Link: ${inviteUrl}`;
    }
    pushSysLog(`Minted key ${res.keyRecord.id} (${res.keyRecord.label}): ${res.plaintextKey}`, "accent");
    state.selectedKeyId = res.keyRecord.id;
    await syncAdminInbox();
  } catch (err) {
    pushSysLog(`Mint failed: ${err.message}`, "error");
  }
}

async function toggleKeyStatus(keyId) {
  try {
    const res = await apiFetch(`/api/admin/keys/${encodeURIComponent(keyId)}/toggle`, {
      method: "POST",
      headers: { "X-Admin-Secret": state.adminSecret }
    });
    pushSysLog(`Key ${res.key.id} is now ${res.key.active ? "ACTIVE" : "REVOKED"}.`, "amber");
    await syncAdminInbox();
  } catch (err) {
    pushSysLog(`Toggle failed: ${err.message}`, "error");
  }
}

async function sendTextMessage(text) {
  if (state.mode === "admin") {
    if (!state.adminUnlocked || !state.selectedKeyId) {
      pushSysLog("Unlock Admin Inbox and select a thread first.", "error");
      return;
    }
    try {
      await apiFetch("/api/admin/reply", {
        method: "POST",
        headers: { "X-Admin-Secret": state.adminSecret },
        body: { keyId: state.selectedKeyId, text }
      });
      await syncAdminInbox();
    } catch (err) {
      pushSysLog(`Reply failed: ${err.message}`, "error");
    }
    return;
  }

  if (!state.accessKey) {
    pushSysLog("Enter an invite key first (or type /connect <key> [handle]).", "error");
    return;
  }
  try {
    await apiFetch("/api/messages", {
      method: "POST",
      headers: { "X-Access-Key": state.accessKey },
      body: { handle: state.handle, text }
    });
    await syncGuestThread();
  } catch (err) {
    pushSysLog(`Send failed: ${err.message}`, "error");
  }
}

async function handleChatSubmit(raw) {
  const parsed = parseSlashCommand(raw, { appMeta: APP_META, state });
  if (!parsed.isCommand) {
    if (parsed.text) await sendTextMessage(parsed.text);
    return;
  }

  for (const l of parsed.lines) {
    pushSysLog(l.text, l.tone);
  }

  for (const eff of parsed.effects) {
    if (eff.type === "clear") {
      state.sysLogs = [];
      renderChatLog();
    } else if (eff.type === "relay") {
      state.relayUrl = eff.url.replace(/\/+$/, "");
      savePrefs();
      applyAppearance();
      await pingRelay();
    } else if (eff.type === "connect") {
      state.mode = "guest";
      state.accessKey = eff.key;
      if (eff.handle) state.handle = eff.handle;
      savePrefs();
      applyAppearance();
      await syncGuestThread();
    } else if (eff.type === "sync") {
      if (state.mode === "admin") await syncAdminInbox();
      else await syncGuestThread();
    } else if (eff.type === "admin") {
      state.mode = "admin";
      state.adminSecret = eff.secret;
      applyAppearance();
      await syncAdminInbox();
    } else if (eff.type === "newkey") {
      await mintNewKey(eff.label);
    } else if (eff.type === "revoke") {
      await toggleKeyStatus(eff.keyId);
    } else if (eff.type === "theme") {
      state.theme = eff.value;
      savePrefs();
      applyAppearance();
    } else if (eff.type === "scanlines") {
      state.scanlines = eff.value;
      savePrefs();
      applyAppearance();
    } else if (eff.type === "openModal" && eff.target === "changelog") {
      openChangelogModal();
    } else if (eff.type === "exportConfig") {
      exportConfigFile();
    }
  }
}

function exportConfigFile() {
  const payload = {
    app: APP_META.name,
    version: APP_META.version,
    theme: state.theme,
    scanlines: state.scanlines,
    relayUrl: state.relayUrl,
    handle: state.handle
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `11100010-chat-config-v${APP_META.version}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function openModal(title, buildFn) {
  const backdrop = document.getElementById("modal-backdrop");
  const titleEl = document.getElementById("modal-title");
  const bodyEl = document.getElementById("modal-body");
  if (!backdrop || !titleEl || !bodyEl) return;
  titleEl.textContent = title;
  bodyEl.innerHTML = "";
  buildFn(bodyEl);
  backdrop.hidden = false;
}

function closeModal() {
  const backdrop = document.getElementById("modal-backdrop");
  if (backdrop) backdrop.hidden = true;
}

function openChangelogModal() {
  openModal(`What's New — v${APP_META.version}`, (body) => {
    for (const rel of APP_META.releases) {
      const h = document.createElement("h3");
      h.textContent = `v${rel.version} (${rel.date})`;
      body.appendChild(h);
      for (const sec of rel.sections) {
        const strong = document.createElement("strong");
        strong.textContent = sec.heading;
        const ul = document.createElement("ul");
        for (const item of sec.items) {
          const li = document.createElement("li");
          li.textContent = item;
          ul.appendChild(li);
        }
        body.append(strong, ul);
      }
    }
  });
}

function openConfigModal() {
  openModal("Preferences & Backup", (body) => {
    const p = document.createElement("p");
    p.textContent = "Export or restore non-secret client preferences (Relay URL, Handle, Theme, CRT Scanlines). Keys and Admin Secret are never exported.";
    const row = document.createElement("div");
    row.className = "row-actions";

    const expBtn = document.createElement("button");
    expBtn.type = "button";
    expBtn.className = "btn btn-accent";
    expBtn.textContent = "Export JSON";
    expBtn.addEventListener("click", exportConfigFile);

    const impLabel = document.createElement("label");
    impLabel.className = "btn";
    impLabel.textContent = "Import JSON";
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
          const cfg = validateConfig(JSON.parse(String(reader.result || "")));
          state.theme = cfg.theme;
          state.scanlines = cfg.scanlines;
          if (cfg.relayUrl) state.relayUrl = cfg.relayUrl;
          if (cfg.handle) state.handle = cfg.handle;
          savePrefs();
          applyAppearance();
          pushSysLog("Preferences imported.", "accent");
          closeModal();
        } catch (err) {
          pushSysLog(`Import failed: ${err.message}`, "error");
        }
      };
      reader.readAsText(file);
    });
    impLabel.appendChild(fileInput);
    row.append(expBtn, impLabel);
    body.append(p, row);
  });
}

function bindEvents() {
  document.getElementById("mode-guest")?.addEventListener("click", () => {
    state.mode = "guest";
    state.activeThread = null;
    applyAppearance();
    renderChatLog();
    if (state.accessKey) syncGuestThread({ quiet: true });
  });

  document.getElementById("mode-admin")?.addEventListener("click", () => {
    state.mode = "admin";
    state.activeThread = null;
    applyAppearance();
    renderChatLog();
    if (state.adminSecret) syncAdminInbox({ quiet: true });
  });

  document.getElementById("btn-help")?.addEventListener("click", () => handleChatSubmit("/help"));
  document.getElementById("btn-version")?.addEventListener("click", openChangelogModal);
  document.getElementById("btn-config")?.addEventListener("click", openConfigModal);
  document.getElementById("btn-theme")?.addEventListener("click", () => {
    state.theme = state.theme === "dark" ? "light" : "dark";
    savePrefs();
    applyAppearance();
  });
  document.getElementById("btn-scanlines")?.addEventListener("click", () => {
    state.scanlines = state.scanlines === "on" ? "off" : "on";
    savePrefs();
    applyAppearance();
  });

  document.getElementById("btn-save-relay")?.addEventListener("click", async () => {
    const val = document.getElementById("relay-url-input")?.value.trim();
    if (val) {
      state.relayUrl = val.replace(/\/+$/, "");
      savePrefs();
      const ok = await pingRelay();
      pushSysLog(ok ? `Relay online: ${state.relayUrl}` : `Relay unreachable: ${state.relayUrl}`, ok ? "accent" : "error");
    }
  });

  document.getElementById("btn-sync")?.addEventListener("click", () => handleChatSubmit("/sync"));

  document.getElementById("btn-connect-key")?.addEventListener("click", async () => {
    const key = document.getElementById("guest-key-input")?.value.trim() || "";
    const handle = document.getElementById("guest-handle-input")?.value.trim() || "anon";
    if (!key) {
      pushSysLog("Please enter an invite key.", "error");
      return;
    }
    state.accessKey = key;
    state.handle = handle;
    savePrefs();
    await syncGuestThread();
  });

  document.getElementById("btn-admin-login")?.addEventListener("click", async () => {
    const secret = document.getElementById("admin-secret-input")?.value.trim() || "";
    if (!secret) {
      pushSysLog("Enter ADMIN_SECRET to unlock inbox.", "error");
      return;
    }
    state.adminSecret = secret;
    await syncAdminInbox();
  });

  document.getElementById("btn-mint-key")?.addEventListener("click", async () => {
    const label = document.getElementById("new-key-label")?.value.trim() || "Guest";
    await mintNewKey(label);
  });

  const chatInput = document.getElementById("chat-input");
  chatInput?.addEventListener("keydown", (event) => {
    if (event.key === "Tab") {
      event.preventDefault();
      const matches = getCompletions(chatInput.value);
      if (matches.length === 1) chatInput.value = `${matches[0]} `;
      else if (matches.length > 1) pushSysLog(matches.join("   "), "muted");
    }
  });

  document.getElementById("chat-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const val = chatInput?.value || "";
    if (chatInput) chatInput.value = "";
    await handleChatSubmit(val);
  });

  document.getElementById("modal-close")?.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
}

async function init() {
  loadPrefs();
  applyAppearance();
  bindEvents();
  pushSysLog(`11100010 Hacker Chat v${APP_META.version} ready. Type /help for commands.`, "accent");
  await pingRelay();
  if (state.accessKey) {
    await syncGuestThread();
  }
  pollTimer = window.setInterval(() => {
    if (state.mode === "guest" && state.accessKey) syncGuestThread({ quiet: true });
    else if (state.mode === "admin" && state.adminUnlocked) syncAdminInbox({ quiet: true });
  }, 5000);
}

init();
