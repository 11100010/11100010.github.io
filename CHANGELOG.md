# Changelog

All notable changes to `11100010.github.io` are documented in this file.

## [1.2.0] - 2026-11-28

### Changed
- **10 Structurally Distinct Website Designs**: Replaced CSS-only color skins with 10 completely different page architectures, layouts, and interactive paradigms (`terminal`, `newspaper`, `os_desktop`, `bento`, `ide`, `slides`, `kanban`, `cyberhud`, `timeline`, `zine`), randomly served on every visit.
  - `terminal` — Full-screen interactive Zsh workstation & project drawer
  - `newspaper` — Multi-column print broadsheet front page (*The 11100010 Chronicle*)
  - `os_desktop` — Windowed 1995 desktop OS with desktop icons, taskbar, Start menu, and switchable windows
  - `bento` — Sticky sidebar + 12-column asymmetric SaaS bento dashboard
  - `ide` — 3-pane VS Code-style workbench with file explorer, line-numbered code viewer, and terminal panel
  - `slides` — Full-viewport interactive presentation slide deck (`←`/`→` and dot navigation)
  - `kanban` — 4-column horizontal Kanban project board with live search & shell drawer
  - `cyberhud` — 3-column tactical HUD cockpit with system vitals, live target schematic, and roster
  - `timeline` — Swiss split-pane index with sticky live reader
  - `zine` — Neo-brutalist poster wall with chunky stamps and floating bottom command dock

### Added
- Dedicated layout engine (`src/designs.js`) and updated monolith bundler (`scripts/sync.mjs`) to keep `11100010.github.io_monolith.html` in full parity.

## [1.1.0] - 2026-11-28

### Added
- **10 Randomly Served UIs Engine**: Every fresh visit randomly selected one of 10 UI styles, avoiding repeating the previous style across refreshes.
- **UI Switcher & Shuffle Controls**: Added live UI selector, `Shuffle UI` button, `?ui=<id>` query parameter support, and the `ui` terminal command.

## [1.0.0] - 2026-11-27

### Added
- Initial release of the interactive terminal & hacker-aesthetic personal website for `https://11100010.github.io`.
