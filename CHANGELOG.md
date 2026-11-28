# Changelog

All notable changes to `11100010.github.io` are documented in this file.

## [1.1.0] - 2026-11-28

### Added
- **10 Randomly Served UIs Engine**: Every fresh visit now randomly selects one of 10 distinct UI designs (`terminal`, `bento`, `editorial`, `cyberpunk`, `retro95`, `brutalist`, `minimal`, `amber`, `glass`, `blueprint`), avoiding repeating the previous skin across refreshes.
- **UI Switcher & Shuffle Controls**: Added a live UI selector and `Shuffle UI` button in the top navigation bar, plus `?ui=<id>` URL query parameter support for sharing or previewing any specific design.
- **New `ui` Terminal Command**: Added `ui [id|1-10|list|random|pin|unpin]` (aliases: `style`, `layout`, `skin`) to inspect, shuffle, switch, or pin UI styles directly from the shell.
- **Full Light/Dark Parity & Config Backup**: Updated all 10 UIs to support Light and Dark modes and added optional `pinnedUi` persistence in JSON config export/import.

## [1.0.0] - 2026-11-27

### Added
- Initial release of the interactive terminal & hacker-aesthetic personal website for `https://11100010.github.io`.
- Interactive command shell supporting `help` (`?`), `whoami`, `ls`, `cat`, `projects`, `filter`, `skills`, `contact`, `theme`, `scanlines`, `changelog`, `export`, `open`, and `clear`, with command history (`↑`/`↓`) and `Tab` autocompletion.
- Filterable showcase featuring curated GitHub repositories (`lrcdl`, `clunarc`, `Braille-ASCII-Art`, `kawa`, `dotfiles`) and local engineering projects (`xiangqi_terminal`, `multicoin_charts`, `trex3_football_miniapp`, `shsat_exam_tui`, `binance_live_volume`, `coinglass_liquidation_map`).
- Light/Dark phosphor terminal themes, optional subtle CRT scanline toggle, project inspection modal, in-app Changelog / What's New dialog, and JSON configuration backup/restore.
- Standalone single-file monolith (`11100010.github.io_monolith.html`) synced with the modular codebase via `scripts/sync.mjs`.
- Automated Node.js unit test suite (`tests/terminal.test.mjs`).
