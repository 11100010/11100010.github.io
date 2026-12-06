// Single-file server monolith generated from server/store.mjs and server/index.mjs

import crypto from "node:crypto";

import fs from "node:fs";

import http from "node:http";

import path from "node:path";

import { fileURLToPath } from "node:url";



const MAX_MESSAGE_LEN = 4000;
const MAX_HANDLE_LEN = 32;
const MAX_LABEL_LEN = 48;

function hashKey(plaintextKey) {
  return crypto.createHash("sha256").update(String(plaintextKey).trim()).digest("hex");
}

function generateInviteKey() {
  const raw = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `KEY-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function sanitizeText(value, maxLen) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

class InboxStore {
  constructor(dataFile) {
    this.dataFile = dataFile;
    this.data = { keys: [], threads: {} };
    this.load();
  }

  load() {
    if (!fs.existsSync(this.dataFile)) {
      this.save();
      return;
    }
    const raw = fs.readFileSync(this.dataFile, "utf8");
    const parsed = JSON.parse(raw);
    if (parsed && Array.isArray(parsed.keys) && parsed.threads && typeof parsed.threads === "object") {
      this.data = parsed;
    }
  }

  save() {
    const dir = path.dirname(this.dataFile);
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    const tmpFile = `${this.dataFile}.${process.pid}.${Date.now()}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(this.data, null, 2), { encoding: "utf8", mode: 0o600 });
    fs.renameSync(tmpFile, this.dataFile);
  }

  mintKey(label = "Guest") {
    const cleanLabel = sanitizeText(label, MAX_LABEL_LEN) || "Guest";
    const plaintextKey = generateInviteKey();
    const id = `k_${crypto.randomBytes(6).toString("hex")}`;
    const now = new Date().toISOString();

    const keyRecord = {
      id,
      label: cleanLabel,
      prefix: plaintextKey.slice(0, 8),
      hash: hashKey(plaintextKey),
      active: true,
      createdAt: now,
      lastUsedAt: null
    };

    this.data.keys.push(keyRecord);
    this.data.threads[id] = {
      keyId: id,
      label: cleanLabel,
      senderHandle: cleanLabel.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 20) || "anon",
      updatedAt: now,
      unreadByAdmin: 0,
      messages: []
    };
    this.save();
    return { keyRecord: this.publicKeyView(keyRecord), plaintextKey };
  }

  publicKeyView(keyRecord) {
    return {
      id: keyRecord.id,
      label: keyRecord.label,
      prefix: keyRecord.prefix,
      active: keyRecord.active,
      createdAt: keyRecord.createdAt,
      lastUsedAt: keyRecord.lastUsedAt
    };
  }

  authenticateKey(plaintextKey) {
    if (!plaintextKey || typeof plaintextKey !== "string") return null;
    const candidateHash = hashKey(plaintextKey);
    const match = this.data.keys.find((k) => {
      if (!k.active) return false;
      const a = Buffer.from(k.hash, "hex");
      const b = Buffer.from(candidateHash, "hex");
      return a.length === b.length && crypto.timingSafeEqual(a, b);
    });
    return match || null;
  }

  toggleKey(keyId) {
    const record = this.data.keys.find((k) => k.id === keyId);
    if (!record) return null;
    record.active = !record.active;
    this.save();
    return this.publicKeyView(record);
  }

  getThreadForSender(keyRecord) {
    const thread = this.data.threads[keyRecord.id];
    if (!thread) return null;
    return {
      keyId: thread.keyId,
      label: thread.label,
      senderHandle: thread.senderHandle,
      updatedAt: thread.updatedAt,
      messages: thread.messages
    };
  }

  appendSenderMessage(keyRecord, { handle, text } = {}) {
    const cleanText = sanitizeText(text, MAX_MESSAGE_LEN);
    if (!cleanText) {
      throw new Error("Message text cannot be empty.");
    }
    const thread = this.data.threads[keyRecord.id];
    if (!thread) {
      throw new Error("Thread not found for key.");
    }

    const cleanHandle = sanitizeText(handle, MAX_HANDLE_LEN);
    if (cleanHandle) {
      thread.senderHandle = cleanHandle;
    }

    const now = new Date().toISOString();
    const message = {
      id: `m_${crypto.randomBytes(6).toString("hex")}`,
      from: "sender",
      handle: thread.senderHandle || "anon",
      text: cleanText,
      at: now
    };

    thread.messages.push(message);
    thread.updatedAt = now;
    thread.unreadByAdmin = (thread.unreadByAdmin || 0) + 1;
    keyRecord.lastUsedAt = now;
    this.save();

    return { thread: this.getThreadForSender(keyRecord), message };
  }

  listThreadsForAdmin() {
    return this.data.keys
      .map((k) => {
        const thread = this.data.threads[k.id] || {
          keyId: k.id,
          label: k.label,
          senderHandle: "anon",
          updatedAt: k.createdAt,
          unreadByAdmin: 0,
          messages: []
        };
        const lastMsg = thread.messages[thread.messages.length - 1] || null;
        return {
          key: this.publicKeyView(k),
          keyId: k.id,
          label: thread.label,
          senderHandle: thread.senderHandle,
          updatedAt: thread.updatedAt,
          unreadByAdmin: thread.unreadByAdmin || 0,
          messageCount: thread.messages.length,
          lastMessage: lastMsg
        };
      })
      .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
  }

  getThreadForAdmin(keyId) {
    const keyRecord = this.data.keys.find((k) => k.id === keyId);
    const thread = this.data.threads[keyId];
    if (!keyRecord || !thread) return null;
    if (thread.unreadByAdmin > 0) {
      thread.unreadByAdmin = 0;
      this.save();
    }
    return {
      key: this.publicKeyView(keyRecord),
      ...thread
    };
  }

  appendAdminReply(keyId, text) {
    const cleanText = sanitizeText(text, MAX_MESSAGE_LEN);
    if (!cleanText) {
      throw new Error("Reply text cannot be empty.");
    }
    const keyRecord = this.data.keys.find((k) => k.id === keyId);
    const thread = this.data.threads[keyId];
    if (!keyRecord || !thread) {
      return null;
    }

    const now = new Date().toISOString();
    const message = {
      id: `m_${crypto.randomBytes(6).toString("hex")}`,
      from: "admin",
      handle: "11100010",
      text: cleanText,
      at: now
    };

    thread.messages.push(message);
    thread.updatedAt = now;
    thread.unreadByAdmin = 0;
    this.save();

    return { thread: { key: this.publicKeyView(keyRecord), ...thread }, message };
  }
}


const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const MAX_BODY_BYTES = 64 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 90;

function ensureAdminSecret(envFile = path.join(__dirname, ".env.local")) {
  if (process.env.ADMIN_SECRET && process.env.ADMIN_SECRET.trim()) {
    return process.env.ADMIN_SECRET.trim();
  }
  if (fs.existsSync(envFile)) {
    const content = fs.readFileSync(envFile, "utf8");
    const match = content.match(/^ADMIN_SECRET=(.+)$/m);
    if (match && match[1].trim()) {
      return match[1].trim();
    }
  }
  const secret = crypto.randomBytes(24).toString("hex");
  fs.mkdirSync(path.dirname(envFile), { recursive: true, mode: 0o700 });
  fs.writeFileSync(envFile, `ADMIN_SECRET=${secret}\n`, { encoding: "utf8", mode: 0o600 });
  return secret;
}

function timingSafeMatch(a, b) {
  const bufA = Buffer.from(String(a || ""));
  const bufB = Buffer.from(String(b || ""));
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const chunks = [];
    req.on("data", (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(new Error("Payload too large."));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8").trim();
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error("Invalid JSON body."));
      }
    });
    req.on("error", reject);
  });
}

function sendJson(res, status, payload, originHeader) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": originHeader || "*",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, X-Access-Key, X-Admin-Secret",
    "Vary": "Origin"
  };
  res.writeHead(status, headers);
  res.end(JSON.stringify(payload));
}

function isOriginAllowed(origin, allowedOrigins) {
  if (!origin) return "*";
  if (allowedOrigins.includes("*")) return origin;
  if (allowedOrigins.includes(origin)) return origin;
  if (/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(origin)) return origin;
  if (origin === "null") return "null";
  return null;
}

function createRelayServer({
  store,
  adminSecret,
  allowedOrigins = ["https://11100010.github.io"],
  version = "2.0.0"
}) {
  const hitsByIp = new Map();

  function checkRateLimit(ip) {
    const now = Date.now();
    const recent = (hitsByIp.get(ip) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
    recent.push(now);
    hitsByIp.set(ip, recent);
    return recent.length <= RATE_LIMIT;
  }

  return http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const allowedOrigin = isOriginAllowed(origin, allowedOrigins);
    if (origin && !allowedOrigin) {
      sendJson(res, 403, { error: "Origin not allowed." }, "https://11100010.github.io");
      return;
    }

    if (req.method === "OPTIONS") {
      res.writeHead(204, {
        "Access-Control-Allow-Origin": allowedOrigin || "*",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, X-Access-Key, X-Admin-Secret",
        "Access-Control-Max-Age": "600"
      });
      res.end();
      return;
    }

    const clientIp = req.socket?.remoteAddress || "local";
    if (!checkRateLimit(clientIp)) {
      sendJson(res, 429, { error: "Rate limit exceeded." }, allowedOrigin);
      return;
    }

    const url = new URL(req.url || "/", "http://127.0.0.1");
    const pathname = url.pathname;

    try {
      if (req.method === "GET" && pathname === "/api/health") {
        sendJson(res, 200, { ok: true, service: "11100010-hacker-chat", version }, allowedOrigin);
        return;
      }

      // Sender endpoints (Key-gated 1-on-1 thread)
      if (pathname === "/api/thread" && req.method === "GET") {
        const keyRecord = store.authenticateKey(req.headers["x-access-key"]);
        if (!keyRecord) {
          sendJson(res, 401, { error: "Invalid or revoked access key." }, allowedOrigin);
          return;
        }
        sendJson(res, 200, { thread: store.getThreadForSender(keyRecord) }, allowedOrigin);
        return;
      }

      if (pathname === "/api/messages" && req.method === "POST") {
        const keyRecord = store.authenticateKey(req.headers["x-access-key"]);
        if (!keyRecord) {
          sendJson(res, 401, { error: "Invalid or revoked access key." }, allowedOrigin);
          return;
        }
        const body = await readJsonBody(req);
        const result = store.appendSenderMessage(keyRecord, {
          handle: body.handle,
          text: body.text
        });
        sendJson(res, 201, result, allowedOrigin);
        return;
      }

      // Admin endpoints
      if (pathname.startsWith("/api/admin/")) {
        const providedSecret = req.headers["x-admin-secret"];
        if (!timingSafeMatch(providedSecret, adminSecret)) {
          sendJson(res, 403, { error: "Invalid admin secret." }, allowedOrigin);
          return;
        }

        if (pathname === "/api/admin/threads" && req.method === "GET") {
          sendJson(res, 200, { threads: store.listThreadsForAdmin() }, allowedOrigin);
          return;
        }

        const threadMatch = pathname.match(/^\/api\/admin\/threads\/([^/]+)$/);
        if (threadMatch && req.method === "GET") {
          const thread = store.getThreadForAdmin(decodeURIComponent(threadMatch[1]));
          if (!thread) {
            sendJson(res, 404, { error: "Thread not found." }, allowedOrigin);
            return;
          }
          sendJson(res, 200, { thread }, allowedOrigin);
          return;
        }

        if (pathname === "/api/admin/reply" && req.method === "POST") {
          const body = await readJsonBody(req);
          const result = store.appendAdminReply(body.keyId, body.text);
          if (!result) {
            sendJson(res, 404, { error: "Target thread not found." }, allowedOrigin);
            return;
          }
          sendJson(res, 201, result, allowedOrigin);
          return;
        }

        if (pathname === "/api/admin/keys" && req.method === "POST") {
          const body = await readJsonBody(req);
          const created = store.mintKey(body.label || "Guest");
          sendJson(res, 201, created, allowedOrigin);
          return;
        }

        const toggleMatch = pathname.match(/^\/api\/admin\/keys\/([^/]+)\/toggle$/);
        if (toggleMatch && req.method === "POST") {
          const updated = store.toggleKey(decodeURIComponent(toggleMatch[1]));
          if (!updated) {
            sendJson(res, 404, { error: "Key not found." }, allowedOrigin);
            return;
          }
          sendJson(res, 200, { key: updated }, allowedOrigin);
          return;
        }
      }

      sendJson(res, 404, { error: "Route not found." }, allowedOrigin);
    } catch (err) {
      sendJson(
        res,
        400,
        { error: err instanceof Error ? err.message : "Bad request." },
        allowedOrigin
      );
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || "127.0.0.1";
  const dataFile = path.join(__dirname, "data", "inbox.json");
  const store = new InboxStore(dataFile);
  const adminSecret = ensureAdminSecret();

  if (store.listThreadsForAdmin().length === 0) {
    const first = store.mintKey("First-Guest");
    console.log(`[init] Created starter invite key (${first.keyRecord.id}): ${first.plaintextKey}`);
  }

  const server = createRelayServer({
    store,
    adminSecret,
    version: pkg.version
  });

  server.listen(port, host, () => {
    console.log(`[11100010-hacker-chat] Relay listening at http://${host}:${port}`);
    console.log(`[11100010-hacker-chat] ADMIN_SECRET: ${adminSecret}`);
    console.log(`[11100010-hacker-chat] Data store: ${dataFile}`);
  });
}
