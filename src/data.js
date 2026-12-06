/* GENERATED_META_START */
export const APP_META = {
  "name": "11100010.github.io",
  "version": "2.0.0",
  "repository": "https://github.com/11100010/11100010.github.io",
  "releases": [
    {
      "version": "2.0.0",
      "date": "2026-12-06",
      "sections": [
        {
          "heading": "Changed",
          "items": [
            "**Hacker Chat & 1-on-1 Key-Gated Async Inbox**: Replaced the portfolio homepage with a terminal-style encrypted-look hacker chat where anyone holding a valid invite key can send messages to a private 1-on-1 thread with `11100010` and receive replies asynchronously (like an email server)."
          ]
        },
        {
          "heading": "Added",
          "items": [
            "**Local Node.js Relay Server (`server/index.mjs`, `server/store.mjs`)**: Zero-dependency persistent JSON store (`server/data/inbox.json`, gitignored) with SHA-256 key hashing, timing-safe admin auth, per-IP rate limiting, CORS support for `https://11100010.github.io`, and Cloudflare Tunnel (`cloudflared`) compatibility.",
            "**Terminal Inbox CLI (`server/cli.mjs`)**: Check threads, reply to senders, mint new 1-on-1 keys, and revoke keys directly from your Mac terminal.",
            "**Admin Inbox & Key Manager UI**: Log in from the browser with your `ADMIN_SECRET` (or `/admin <secret>`) to inspect all 1-on-1 threads, reply in real time, mint invite links (`?key=...&api=...`), and revoke/reactivate keys.",
            "**Slash Commands & Monolith Parity**: Added `/help`, `/connect`, `/relay`, `/sync`, `/admin`, `/newkey`, `/revoke`, `/theme`, `/scanlines`, `/changelog`, `/export`, and `/clear`, synced across [11100010.github.io_monolith.html](11100010.github.io_monolith.html) and [server/hacker_chat_server_monolith.mjs](server/hacker_chat_server_monolith.mjs)."
          ]
        }
      ]
    },
    {
      "version": "1.2.0",
      "date": "2026-12-06",
      "sections": [
        {
          "heading": "Changed",
          "items": [
            "Previous 10-design portfolio release."
          ]
        }
      ]
    }
  ]
};
/* GENERATED_META_END */

export const PROFILE = {
  handle: "11100010",
  displayName: "aLaunf",
  domain: "11100010.github.io",
  siteUrl: "https://11100010.github.io",
  githubUrl: "https://github.com/11100010",
  defaultRelayUrl: "http://127.0.0.1:8787"
};
