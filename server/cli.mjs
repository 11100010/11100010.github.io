import path from "node:path";
import { fileURLToPath } from "node:url";
import { InboxStore } from "./store.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataFile = path.join(__dirname, "data", "inbox.json");

function printHelp() {
  console.log([
    "11100010 Hacker Chat — Terminal Inbox CLI",
    "",
    "Usage:",
    "  npm run server:cli -- help",
    "  npm run server:cli -- list",
    "  npm run server:cli -- read <keyId>",
    "  npm run server:cli -- reply <keyId> <message>",
    "  npm run server:cli -- newkey <label>",
    "  npm run server:cli -- revoke <keyId>"
  ].join("\n"));
}

const [, , cmd = "help", ...args] = process.argv;
const store = new InboxStore(dataFile);

switch (cmd) {
  case "help":
  case "--help":
  case "-h":
    printHelp();
    break;

  case "list": {
    const threads = store.listThreadsForAdmin();
    if (threads.length === 0) {
      console.log("No threads yet. Run `newkey <label>` to create one.");
      break;
    }
    for (const t of threads) {
      const status = t.key.active ? "ACTIVE" : "REVOKED";
      const unread = t.unreadByAdmin ? ` [UNREAD:${t.unreadByAdmin}]` : "";
      const preview = t.lastMessage ? ` — ${t.lastMessage.from}: ${t.lastMessage.text.slice(0, 48)}` : "";
      console.log(`${t.keyId}  [${status}]${unread}  ${t.label} (@${t.senderHandle})  msgs=${t.messageCount}${preview}`);
    }
    break;
  }

  case "read": {
    const keyId = args[0];
    if (!keyId) {
      console.error("Missing <keyId>. Run `list` first.");
      process.exit(1);
    }
    const thread = store.getThreadForAdmin(keyId);
    if (!thread) {
      console.error(`Thread not found: ${keyId}`);
      process.exit(1);
    }
    console.log(`=== ${thread.label} (${thread.keyId}) [${thread.key.active ? "ACTIVE" : "REVOKED"}] ===`);
    for (const m of thread.messages) {
      console.log(`[${m.at}] ${m.from === "admin" ? "11100010" : m.handle}: ${m.text}`);
    }
    break;
  }

  case "reply": {
    const [keyId, ...rest] = args;
    const text = rest.join(" ").trim();
    if (!keyId || !text) {
      console.error("Usage: reply <keyId> <message>");
      process.exit(1);
    }
    const res = store.appendAdminReply(keyId, text);
    if (!res) {
      console.error(`Thread not found: ${keyId}`);
      process.exit(1);
    }
    console.log(`Replied to ${res.thread.label} (${keyId}).`);
    break;
  }

  case "newkey": {
    const label = args.join(" ").trim() || "Guest";
    const created = store.mintKey(label);
    console.log(`Created key ${created.keyRecord.id} (${created.keyRecord.label}): ${created.plaintextKey}`);
    break;
  }

  case "revoke": {
    const keyId = args[0];
    if (!keyId) {
      console.error("Usage: revoke <keyId>");
      process.exit(1);
    }
    const updated = store.toggleKey(keyId);
    if (!updated) {
      console.error(`Key not found: ${keyId}`);
      process.exit(1);
    }
    console.log(`Key ${updated.id} (${updated.label}) is now ${updated.active ? "ACTIVE" : "REVOKED"}.`);
    break;
  }

  default:
    console.error(`Unknown command: ${cmd}`);
    printHelp();
    process.exit(1);
}
