import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const MAX_MESSAGE_LEN = 4000;
const MAX_HANDLE_LEN = 32;
const MAX_LABEL_LEN = 48;

export function hashKey(plaintextKey) {
  return crypto.createHash("sha256").update(String(plaintextKey).trim()).digest("hex");
}

export function generateInviteKey() {
  const raw = crypto.randomBytes(6).toString("hex").toUpperCase();
  return `KEY-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function sanitizeText(value, maxLen) {
  return String(value ?? "").replace(/\r\n/g, "\n").trim().slice(0, maxLen);
}

export class InboxStore {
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
