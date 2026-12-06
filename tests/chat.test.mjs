import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

import { InboxStore } from "../server/store.mjs";
import { createRelayServer } from "../server/index.mjs";
import { APP_META } from "../src/data.js";
import { COMMANDS, getCompletions, parseSlashCommand, validateConfig } from "../src/terminal.js";
import { buildArtifacts } from "../scripts/sync.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

function makeTempStore() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "hacker-chat-test-"));
  const file = path.join(dir, "inbox.json");
  return { dir, file, store: new InboxStore(file) };
}

test("InboxStore enforces 1-on-1 thread isolation, persistence, and key revocation", () => {
  const { dir, file, store } = makeTempStore();
  try {
    const alice = store.mintKey("Alice");
    const bob = store.mintKey("Bob");

    const authAlice = store.authenticateKey(alice.plaintextKey);
    const authBob = store.authenticateKey(bob.plaintextKey);
    assert.ok(authAlice && authBob);
    assert.notEqual(authAlice.id, authBob.id);

    store.appendSenderMessage(authAlice, { handle: "alice", text: "secret for 11100010" });
    store.appendAdminReply(alice.keyRecord.id, "hi alice!");

    const aliceThread = store.getThreadForSender(authAlice);
    const bobThread = store.getThreadForSender(authBob);
    assert.equal(aliceThread.messages.length, 2);
    assert.equal(bobThread.messages.length, 0);

    // Persistence across reload
    const reloaded = new InboxStore(file);
    const reloadedAdminThread = reloaded.getThreadForAdmin(alice.keyRecord.id);
    assert.equal(reloadedAdminThread.messages.length, 2);
    assert.equal(reloadedAdminThread.messages[1].from, "admin");

    // Revoke Bob's key
    const toggled = reloaded.toggleKey(bob.keyRecord.id);
    assert.equal(toggled.active, false);
    assert.equal(reloaded.authenticateKey(bob.plaintextKey), null);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("HTTP relay server handles key auth, admin inbox, replies, and revocation end-to-end", async () => {
  const { dir, store } = makeTempStore();
  const adminSecret = "test-admin-secret-1234";
  const server = createRelayServer({ store, adminSecret, allowedOrigins: ["*"] });

  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;

  try {
    const health = await fetch(`${baseUrl}/api/health`).then((r) => r.json());
    assert.equal(health.ok, true);

    // Unauthorized admin request rejected
    const badAdmin = await fetch(`${baseUrl}/api/admin/threads`, {
      headers: { "X-Admin-Secret": "wrong" }
    });
    assert.equal(badAdmin.status, 403);

    // Mint key as admin
    const mintRes = await fetch(`${baseUrl}/api/admin/keys`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Secret": adminSecret },
      body: JSON.stringify({ label: "Visitor-1" })
    });
    assert.equal(mintRes.status, 201);
    const minted = await mintRes.json();

    // Send message as guest
    const sendRes = await fetch(`${baseUrl}/api/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Access-Key": minted.plaintextKey },
      body: JSON.stringify({ handle: "v1", text: "ping from visitor" })
    });
    assert.equal(sendRes.status, 201);

    // Admin lists threads and replies
    const listData = await fetch(`${baseUrl}/api/admin/threads`, {
      headers: { "X-Admin-Secret": adminSecret }
    }).then((r) => r.json());
    assert.equal(listData.threads.length, 1);
    assert.equal(listData.threads[0].unreadByAdmin, 1);

    const replyRes = await fetch(`${baseUrl}/api/admin/reply`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Secret": adminSecret },
      body: JSON.stringify({ keyId: minted.keyRecord.id, text: "pong from 11100010" })
    });
    assert.equal(replyRes.status, 201);

    // Guest reads thread and sees admin reply
    const threadData = await fetch(`${baseUrl}/api/thread`, {
      headers: { "X-Access-Key": minted.plaintextKey }
    }).then((r) => r.json());
    assert.equal(threadData.thread.messages.length, 2);
    assert.equal(threadData.thread.messages[1].text, "pong from 11100010");

    // Revoke key blocks guest
    await fetch(`${baseUrl}/api/admin/keys/${minted.keyRecord.id}/toggle`, {
      method: "POST",
      headers: { "X-Admin-Secret": adminSecret }
    });
    const blocked = await fetch(`${baseUrl}/api/thread`, {
      headers: { "X-Access-Key": minted.plaintextKey }
    });
    assert.equal(blocked.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("slash command parser, completions, and config validation work as expected", () => {
  const ctx = {
    appMeta: APP_META,
    state: { theme: "dark", scanlines: "on", relayUrl: "http://127.0.0.1:8787" }
  };

  const msg = parseSlashCommand("hello world", ctx);
  assert.equal(msg.isCommand, false);
  assert.equal(msg.text, "hello world");

  const help = parseSlashCommand("/help", ctx);
  const helpText = help.lines.map((l) => l.text).join("\n");
  for (const cmd of COMMANDS) {
    assert.ok(helpText.includes(cmd.name), `/help missing ${cmd.name}`);
  }

  const conn = parseSlashCommand("/connect KEY-1111 alice", ctx);
  assert.deepEqual(conn.effects, [{ type: "connect", key: "KEY-1111", handle: "alice" }]);

  assert.deepEqual(getCompletions("/con"), ["/connect"]);
  assert.deepEqual(getCompletions("/theme l"), ["light"]);

  const cfg = validateConfig({ theme: "light", scanlines: "off", relayUrl: "https://x.trycloudflare.com/", handle: "alice" });
  assert.deepEqual(cfg, {
    theme: "light",
    scanlines: "off",
    relayUrl: "https://x.trycloudflare.com",
    handle: "alice"
  });
  assert.throws(() => validateConfig(null));
});

test("README documents all slash commands and both monoliths are valid and in sync", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  for (const cmd of COMMANDS) {
    assert.ok(readme.includes(`\`${cmd.name}\``), `README missing command: ${cmd.name}`);
  }

  const syncState = buildArtifacts({ write: false });
  assert.equal(syncState.dataUpToDate, true);
  assert.equal(syncState.monolithUpToDate, true);
  assert.equal(syncState.serverMonolithUpToDate, true);

  const html = fs.readFileSync(syncState.monolithPath, "utf8");
  const scriptMatch = html.match(/<script>([\s\S]*)<\/script>/);
  assert.ok(scriptMatch);
  assert.doesNotThrow(() => new vm.Script(scriptMatch[1]));
});
