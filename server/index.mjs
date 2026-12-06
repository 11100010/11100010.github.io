import crypto from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { InboxStore } from "./store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const MAX_BODY_BYTES = 64 * 1024;
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 90;

export function ensureAdminSecret(envFile = path.join(__dirname, ".env.local")) {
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

export function createRelayServer({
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
