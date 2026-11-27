# 11100010.github.io

Personal developer portfolio and interactive terminal site for **aLaunf (`11100010`)**, hosted on GitHub Pages at [https://11100010.github.io](https://11100010.github.io).

## Features

- **Interactive Terminal Shell**: Execute commands directly in the browser with `↑`/`↓` command history, `Tab` autocomplete, and clickable quick-command chips.
- **Project Showcase**: Filterable grid of GitHub repositories and original systems/CLI/trading/wearable projects, each inspectable in a modal or via `cat projects/<slug>`.
- **Dark & Light Themes**: Phosphor dark terminal (default) and crisp light paper-terminal mode, plus an optional CRT scanline overlay toggle.
- **In-App Changelog & Config Backup**: View live release notes synced from `CHANGELOG.md` and export/import your terminal preferences as JSON.
- **Dual-Maintained Monolith**: Standalone `11100010.github.io_monolith.html` generated and kept in exact parity via `npm run sync`.

## Interactive Terminal Commands

| Command | Aliases | Arguments | Description |
| :--- | :--- | :--- | :--- |
| `help` | `?`, `man` | `[command]` | Show available commands or detailed usage for a specific command. |
| `whoami` | `id`, `about` | — | Display profile identity, bio, and active domain. |
| `ls` | `dir` | `[path]` | List files and directories in the virtual filesystem (`~`, `projects`). |
| `cat` | `read`, `less` | `<file>` | Print contents of a virtual file (e.g. `cat about.txt`, `cat projects/xiangqi_terminal.md`). |
| `projects` | `ls-projects`, `work` | `[category]` | List featured projects, optionally filtered (`all`, `github`, `terminal`, `crypto`, `wearables`). |
| `filter` | `tag` | `<category>` | Update the visual project grid filter (`all`, `github`, `terminal`, `crypto`, `wearables`). |
| `skills` | `stack` | — | Display languages, frameworks, and hardware/OS platforms. |
| `contact` | `links`, `social` | — | Display GitHub and site links. |
| `theme` | `mode` | `[dark\|light\|toggle]` | Switch or toggle between Dark and Light terminal themes. |
| `scanlines` | `crt` | `[on\|off\|toggle]` | Toggle the subtle CRT scanline overlay. |
| `changelog` | `version`, `whatsnew` | — | Open or print release version and changelog notes. |
| `open` | `visit`, `inspect` | `<target>` | Open a project modal by slug or open `github`. |
| `export` | `backup` | — | Download current preferences as a JSON config file. |
| `clear` | `cls` | — | Clear the terminal output buffer. |

### Examples

```text
help cat
ls projects
cat projects/xiangqi_terminal.md
filter crypto
theme light
open multicoin_charts
```

## Development & Verification

```bash
# Sync version metadata from package.json / CHANGELOG.md and regenerate the monolith
npm run sync

# Run unit tests (verifies terminal commands, virtual FS, config validation, and monolith parity)
npm test

# Local static preview
python3 -m http.server 8080
```
