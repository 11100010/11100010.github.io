# 11100010.github.io — Hacker Chat (1-on-1 Key-Gated Inbox)

A hacker-terminal chat frontend hosted on **https://11100010.github.io/** paired with a self-hosted **Node.js relay server** (`server/`) on your Mac. Anyone with an invite key you issue can message you in a private 1-on-1 thread, and you can check and reply anytime from your browser or terminal—just like an email server.

## Quick Start (Backend Server on Your Mac)

```bash
# 1. Start the local inbox server (auto-generates ADMIN_SECRET in server/.env.local)
npm run server
```

On first launch, the server prints your `ADMIN_SECRET` (saved in `server/.env.local`, which is gitignored) and listens on `http://127.0.0.1:8787`.

### Expose to `https://11100010.github.io/` via Cloudflare Tunnel

```bash
# Install cloudflared once
brew install cloudflared

# Create a free HTTPS tunnel to your local server
cloudflared tunnel --url http://127.0.0.1:8787
```

Copy the `https://*.trycloudflare.com` URL printed by `cloudflared`, open `https://11100010.github.io/`, and set it in the **Relay URL** field (or run `/relay https://your-tunnel.trycloudflare.com`).

### Manage Inbox from Your Mac Terminal

```bash
npm run server:cli -- help
npm run server:cli -- newkey "Friend"
npm run server:cli -- list
npm run server:cli -- read <threadId>
npm run server:cli -- reply <threadId> "Got your message!"
npm run server:cli -- revoke <keyId>
```

## Browser Chat Slash Commands

| Command | Aliases | Arguments | Description |
| :--- | :--- | :--- | :--- |
| `/help` | `/?`, `/man` | `[command]` | Show all commands or usage for one command. |
| `/connect` | `/login`, `/key` | `<key> [handle]` | Connect to your private 1-on-1 thread using an invite key. |
| `/relay` | `/server`, `/api` | `<url>` | Set the backend relay server URL. |
| `/sync` | `/refresh`, `/pull` | — | Fetch the latest messages from the server. |
| `/admin` | `/inbox` | `<secret>` | Authenticate as owner (`11100010`) to view all threads and reply. |
| `/newkey` | `/mint` | `<label>` | *(Admin)* Create a new 1-on-1 invite key. |
| `/revoke` | `/ban` | `<keyId>` | *(Admin)* Revoke an invite key. |
| `/theme` | `/mode` | `[dark\|light\|toggle]` | Switch between Dark phosphor and Light terminal themes. |
| `/scanlines` | `/crt` | `[on\|off\|toggle]` | Toggle the subtle CRT scanline overlay. |
| `/changelog` | `/version`, `/whatsnew` | — | Open the What's New / Changelog dialog. |
| `/export` | `/backup` | — | Download non-secret client preferences as JSON. |
| `/clear` | `/cls` | — | Clear the local terminal log view. |

### Examples

```text
/relay https://example.trycloudflare.com
/connect KEY-ABCD-1234 alice
/sync
/admin your-admin-secret
/newkey Alice
```

## Development & Verification

```bash
npm run sync
npm test
```
