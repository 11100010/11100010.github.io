# 11100010.github.io

Personal developer website for **aLaunf (`11100010`)**, hosted on GitHub Pages at [https://11100010.github.io](https://11100010.github.io).

Every fresh visit randomly serves one of **10 completely different website designs and layouts** (avoiding consecutive repeats across refreshes).

## The 10 Website Designs

1. `terminal` — **Zsh Workstation** (full-screen interactive terminal shell + compact matrix)
2. `newspaper` — **Print Broadsheet** (multi-column newspaper front page, masthead, dispatches & briefs)
3. `os_desktop` — **Desktop OS 95** (desktop icons, switchable windows, bottom taskbar & Start menu)
4. `bento` — **Bento Studio** (sticky sidebar navigation + 12-column asymmetric bento dashboard)
5. `ide` — **Code Workbench** (3-pane IDE with file tree, line-numbered buffer & bottom terminal)
6. `slides` — **Slide Deck** (full-viewport interactive pitch deck with keyboard `←`/`→` navigation)
7. `kanban` — **Kanban Board** (4-column horizontal project board with live search & shell drawer)
8. `cyberhud` — **Tactical HUD** (3-column cockpit with system gauges, live schematic & target roster)
9. `timeline` — **Swiss Split Reader** (numbered 01–12 index left + live sticky reader right)
10. `zine` — **Brutalist Poster** (oversized poster layout, chunky index rows & floating bottom command dock)

## Interactive Terminal Commands

| Command | Aliases | Arguments | Description |
| :--- | :--- | :--- | :--- |
| `help` | `?`, `man` | `[command]` | Show available commands or detailed usage for a specific command. |
| `ui` | `style`, `layout`, `skin` | `[id\|1-10\|list\|random\|pin\|unpin]` | List all 10 designs, shuffle randomly, switch live, or pin/unpin a default design. |
| `whoami` | `id`, `about` | — | Display profile identity, bio, and active domain. |
| `ls` | `dir` | `[path]` | List files and directories in the virtual filesystem (`~`, `projects`). |
| `cat` | `read`, `less` | `<file>` | Print contents of a virtual file (e.g. `cat about.txt`, `cat projects/xiangqi_terminal.md`). |
| `projects` | `ls-projects`, `work` | `[category]` | List featured projects, optionally filtered (`all`, `github`, `terminal`, `crypto`, `wearables`). |
| `filter` | `tag` | `<category>` | Update the active project category filter (`all`, `github`, `terminal`, `crypto`, `wearables`). |
| `skills` | `stack` | — | Display languages, frameworks, and hardware/OS platforms. |
| `contact` | `links`, `social` | — | Display GitHub and site links. |
| `theme` | `mode` | `[dark\|light\|toggle]` | Switch or toggle between Dark and Light modes across any design. |
| `scanlines` | `crt` | `[on\|off\|toggle]` | Toggle the subtle CRT scanline overlay. |
| `changelog` | `version`, `whatsnew` | — | Open or print release version and changelog notes. |
| `open` | `visit`, `inspect` | `<target>` | Open a project modal by slug or open `github`. |
| `export` | `backup` | — | Download current preferences as a JSON config file. |
| `clear` | `cls` | — | Clear the terminal output buffer. |

### Examples

```text
ui list
ui random
ui newspaper
ui ide
ui 3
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

# Run unit tests
npm test

# Local static preview
python3 -m http.server 8080
```
