# 11100010.github.io

Personal developer portfolio and interactive terminal site for **aLaunf (`11100010`)**, hosted on GitHub Pages at [https://11100010.github.io](https://11100010.github.io).

## Features

- **10 Randomly Served UIs**: Each fresh visit randomly serves one of 10 distinct UI styles (avoiding immediate repeats across refreshes):
  1. `terminal` — Phosphor Terminal
  2. `bento` — Bento Grid Studio
  3. `editorial` — Swiss Editorial
  4. `cyberpunk` — Neon Cyberdeck
  5. `retro95` — Retro OS 95
  6. `brutalist` — Neo-Brutalist Zine
  7. `minimal` — Zen Monochrome
  8. `amber` — Amber Mainframe
  9. `glass` — Aurora Glassmorphism
  10. `blueprint` — CAD Blueprint
- **Instant Shuffle, Switcher & Deep Links**: Use the top-bar UI switcher or `Shuffle` button, share a specific UI with `?ui=<id>`, or pin your preferred UI in Preferences.
- **Interactive Terminal Shell**: Execute commands directly in the browser with `↑`/`↓` command history, `Tab` autocomplete, and clickable quick-command chips.
- **Project Showcase**: Filterable grid of GitHub repositories and systems/CLI/trading/wearable projects, each inspectable in a modal or via `cat projects/<slug>.md`.
- **Dark & Light Themes**: Every UI supports Dark and Light mode toggling, optional CRT scanlines, in-app Changelog synced from `CHANGELOG.md`, and JSON config backup/restore.
- **Dual-Maintained Monolith**: Standalone `11100010.github.io_monolith.html` generated and kept in exact parity via `npm run sync`.

## Interactive Terminal Commands

| Command | Aliases | Arguments | Description |
| :--- | :--- | :--- | :--- |
| `help` | `?`, `man` | `[command]` | Show available commands or detailed usage for a specific command. |
| `ui` | `style`, `layout`, `skin` | `[id\|1-10\|list\|random\|pin\|unpin]` | List all 10 UI styles, shuffle randomly, switch live, or pin/unpin a default UI. |
| `whoami` | `id`, `about` | — | Display profile identity, bio, and active domain. |
| `ls` | `dir` | `[path]` | List files and directories in the virtual filesystem (`~`, `projects`). |
| `cat` | `read`, `less` | `<file>` | Print contents of a virtual file (e.g. `cat about.txt`, `cat projects/xiangqi_terminal.md`). |
| `projects` | `ls-projects`, `work` | `[category]` | List featured projects, optionally filtered (`all`, `github`, `terminal`, `crypto`, `wearables`). |
| `filter` | `tag` | `<category>` | Update the visual project grid filter (`all`, `github`, `terminal`, `crypto`, `wearables`). |
| `skills` | `stack` | — | Display languages, frameworks, and hardware/OS platforms. |
| `contact` | `links`, `social` | — | Display GitHub and site links. |
| `theme` | `mode` | `[dark\|light\|toggle]` | Switch or toggle between Dark and Light modes across any UI. |
| `scanlines` | `crt` | `[on\|off\|toggle]` | Toggle the subtle CRT scanline overlay. |
| `changelog` | `version`, `whatsnew` | — | Open or print release version and changelog notes. |
| `open` | `visit`, `inspect` | `<target>` | Open a project modal by slug or open `github`. |
| `export` | `backup` | — | Download current preferences as a JSON config file. |
| `clear` | `cls` | — | Clear the terminal output buffer. |

### Examples

```text
ui list
ui random
ui cyberpunk
ui 6
ui pin bento
ui unpin
help cat
cat projects/xiangqi_terminal.md
filter crypto
theme light
```

## Development & Verification

```bash
# Sync version metadata from package.json / CHANGELOG.md and regenerate the monolith
npm run sync

# Run unit tests (verifies terminal commands, 10-UI selection, virtual FS, config validation, and monolith parity)
npm test

# Local static preview
python3 -m http.server 8080
```
