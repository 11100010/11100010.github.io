/* GENERATED_META_START */
export const APP_META = {
  "name": "11100010.github.io",
  "version": "1.1.0",
  "repository": "https://github.com/11100010/11100010.github.io",
  "releases": [
    {
      "version": "1.1.0",
      "date": "2026-11-28",
      "sections": [
        {
          "heading": "Added",
          "items": [
            "**10 Randomly Served UIs Engine**: Every fresh visit now randomly selects one of 10 distinct UI designs (`terminal`, `bento`, `editorial`, `cyberpunk`, `retro95`, `brutalist`, `minimal`, `amber`, `glass`, `blueprint`), avoiding repeating the previous skin across refreshes.",
            "**UI Switcher & Shuffle Controls**: Added a live UI selector and `Shuffle UI` button in the top navigation bar, plus `?ui=<id>` URL query parameter support for sharing or previewing any specific design.",
            "**New `ui` Terminal Command**: Added `ui [id|1-10|list|random|pin|unpin]` (aliases: `style`, `layout`, `skin`) to inspect, shuffle, switch, or pin UI styles directly from the shell.",
            "**Full Light/Dark Parity & Config Backup**: Updated all 10 UIs to support Light and Dark modes and added optional `pinnedUi` persistence in JSON config export/import."
          ]
        }
      ]
    },
    {
      "version": "1.0.0",
      "date": "2026-11-27",
      "sections": [
        {
          "heading": "Added",
          "items": [
            "Initial release of the interactive terminal & hacker-aesthetic personal website for `https://11100010.github.io`.",
            "Interactive command shell supporting `help` (`?`), `whoami`, `ls`, `cat`, `projects`, `filter`, `skills`, `contact`, `theme`, `scanlines`, `changelog`, `export`, `open`, and `clear`, with command history (`↑`/`↓`) and `Tab` autocompletion.",
            "Filterable showcase featuring curated GitHub repositories (`lrcdl`, `clunarc`, `Braille-ASCII-Art`, `kawa`, `dotfiles`) and local engineering projects (`xiangqi_terminal`, `multicoin_charts`, `trex3_football_miniapp`, `shsat_exam_tui`, `binance_live_volume`, `coinglass_liquidation_map`).",
            "Light/Dark phosphor terminal themes, optional subtle CRT scanline toggle, project inspection modal, in-app Changelog / What's New dialog, and JSON configuration backup/restore.",
            "Standalone single-file monolith (`11100010.github.io_monolith.html`) synced with the modular codebase via `scripts/sync.mjs`.",
            "Automated Node.js unit test suite (`tests/terminal.test.mjs`)."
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
  headline: "Systems, CLI & Real-Time Tooling Builder",
  bio: "Building terminal applications, crypto market dashboards, macOS utilities, and wearable mini apps — with a focus on low-latency interfaces and clean, self-contained tooling.",
  promptHost: "11100010@github.io"
};

export const UI_SKINS = [
  {
    id: "terminal",
    number: 1,
    name: "Phosphor Terminal",
    tagline: "Classic emerald monospace shell & tmux chrome",
    chromeTitle: "zsh — 11100010.github.io"
  },
  {
    id: "bento",
    number: 2,
    name: "Bento Grid Studio",
    tagline: "Asymmetric bento dashboard with split hero & console",
    chromeTitle: "studio.console — bento"
  },
  {
    id: "editorial",
    number: 3,
    name: "Swiss Editorial",
    tagline: "High-contrast serif print layout & sharp rules",
    chromeTitle: "Edition 11100010 // Archive"
  },
  {
    id: "cyberpunk",
    number: 4,
    name: "Neon Cyberdeck",
    tagline: "Chamfered HUD frames, cyan-magenta glow & grid",
    chromeTitle: "CYBERDECK://11100010.IO"
  },
  {
    id: "retro95",
    number: 5,
    name: "Retro OS 95",
    tagline: "Beveled 1995 desktop windows & classic titlebars",
    chromeTitle: "C:\\USERS\\11100010\\COMMAND.COM"
  },
  {
    id: "brutalist",
    number: 6,
    name: "Neo-Brutalist Zine",
    tagline: "Thick ink borders, hard offset shadows & high contrast",
    chromeTitle: "ZINE_SHELL_V1.1"
  },
  {
    id: "minimal",
    number: 7,
    name: "Zen Monochrome",
    tagline: "Whisper-quiet architectural column & hairline grid",
    chromeTitle: "11100010 — shell"
  },
  {
    id: "amber",
    number: 8,
    name: "Amber Mainframe",
    tagline: "1982 phosphor-amber CRT bloom & double-line frames",
    chromeTitle: "VT220 // 11100010.GITHUB.IO"
  },
  {
    id: "glass",
    number: 9,
    name: "Aurora Glass",
    tagline: "Frosted translucent panels over ambient aurora mesh",
    chromeTitle: "aurora-session — zsh"
  },
  {
    id: "blueprint",
    number: 10,
    name: "CAD Blueprint",
    tagline: "Technical drafting grid, dashed specs & cyan ink",
    chromeTitle: "SPEC SHEET // 11100010-GH-IO"
  }
];

export const CATEGORIES = [
  { id: "all", label: "All Projects" },
  { id: "github", label: "GitHub Repos" },
  { id: "terminal", label: "Terminal & TUI" },
  { id: "crypto", label: "Crypto & Markets" },
  { id: "wearables", label: "Wearables & Apps" }
];

export const PROJECTS = [
  {
    slug: "xiangqi_terminal",
    title: "Xiangqi Terminal",
    category: "terminal",
    source: "workspace",
    language: "C++",
    summary: "Native C++ Chinese Chess in the terminal using the Kitty Graphics Protocol with automatic ANSI TrueColor Unicode fallback.",
    highlights: [
      "Uploads board and 14 piece textures once into terminal GPU memory for zero-flicker frame updates.",
      "Complete 9x10 Xiangqi rules engine including Flying General, horse leg / elephant eye blocking, and cannon screen jumps.",
      "Supports mouse tracking (SGR 1006), keyboard navigation, local PvP, and PvAI gameplay."
    ],
    tags: ["C++", "Kitty Graphics", "TUI", "Game Engine"]
  },
  {
    slug: "multicoin_charts",
    title: "MasterCharts Pro",
    category: "crypto",
    source: "workspace",
    language: "JavaScript / Python",
    summary: "Multi-exchange real-time cryptocurrency charting dashboard built with TradingView widgets and dynamic Flexbox grids.",
    highlights: [
      "Supports Binance, Coinbase, Kraken, OKX, Bybit, KuCoin, and Bitstamp feeds in configurable 1–6 column layouts.",
      "Per-chart ticker search, exchange scope filter, 20 timeframe intervals, fullscreen zoom, and left/right reordering.",
      "Client-side URL state synchronization alongside a local storage helper and standalone monolith build."
    ],
    tags: ["JavaScript", "TradingView", "Crypto", "Dashboard"]
  },
  {
    slug: "trex3_football_miniapp",
    title: "T-Rex 3 Football Tracker",
    category: "wearables",
    source: "workspace",
    language: "JavaScript (Zepp OS)",
    summary: "Standalone smartwatch mini app for Amazfit T-Rex 3 (480x480 AMOLED) to track football match scores from the watch app drawer.",
    highlights: [
      "Built for Zepp OS 3.0+ / 4.0 round displays without needing to start a workout session.",
      "Tracks live HOME and AWAY scores cleanly with high-contrast outdoor-readable typography.",
      "Paired with companion/extension variants for full match logging workflows."
    ],
    tags: ["Zepp OS", "Amazfit T-Rex 3", "Wearable", "JavaScript"]
  },
  {
    slug: "shsat_exam_tui",
    title: "SHSAT Exam Simulator TUI",
    category: "terminal",
    source: "workspace",
    language: "Python",
    summary: "High-fidelity terminal practice exam simulator reproducing the 180-minute, 114-question NYC SHSAT testing environment.",
    highlights: [
      "Drift-free monotonic 180-minute timer with pacing alerts at 30, 15, and 5 minutes remaining.",
      "Split-pane side-by-side reading comprehension passages, question flagging, and distractor strikethrough.",
      "Post-submission diagnostic scoring across ELA and Mathematics subtopics."
    ],
    tags: ["Python", "TUI", "Monotonic Timer", "Diagnostics"]
  },
  {
    slug: "binance_live_volume",
    title: "Binance Live Volume CLI",
    category: "crypto",
    source: "workspace",
    language: "Python",
    summary: "Command-line market monitor tracking live Binance trading volume with configurable alert rules and clipboard integration.",
    highlights: [
      "Streams and polls market volume metrics with terminal-formatted output.",
      "Includes modular alert triggers, formatting helpers, and a synced single-file monolith."
    ],
    tags: ["Python", "Binance API", "CLI", "Alerts"]
  },
  {
    slug: "coinglass_liquidation_map",
    title: "Coinglass Liquidation Map",
    category: "crypto",
    source: "workspace",
    language: "JavaScript",
    summary: "Aggregated liquidation map processor and visualization toolkit with CSV/JSON exports and test suite.",
    highlights: [
      "Processes aggregated liquidation level datasets into structured CSV and JSON outputs.",
      "Includes automated tests and a dedicated monolith build pipeline."
    ],
    tags: ["JavaScript", "Data Processing", "Crypto", "Testing"]
  },
  {
    slug: "lrcdl",
    title: "lrcdl",
    category: "github",
    source: "github",
    url: "https://github.com/11100010/lrcdl",
    language: "Python",
    summary: "A command-line tool for fetching synchronized lyrics directly from audio files.",
    highlights: [
      "Public GitHub repository hosted at github.com/11100010/lrcdl.",
      "Designed for fast terminal-first lyric lookup and audio library workflows."
    ],
    tags: ["Python", "CLI", "Audio", "Lyrics"]
  },
  {
    slug: "Braille-ASCII-Art",
    title: "Braille-ASCII-Art",
    category: "github",
    source: "github",
    url: "https://github.com/11100010/Braille-ASCII-Art",
    language: "TypeScript",
    summary: "Convert images into high-detail terminal ASCII art rendered with Unicode Braille patterns.",
    highlights: [
      "Maps pixel grids onto 2x4 Unicode Braille dot matrices for crisp terminal resolution.",
      "Public TypeScript repository at github.com/11100010/Braille-ASCII-Art."
    ],
    tags: ["TypeScript", "Unicode Braille", "ASCII Art", "CLI"]
  },
  {
    slug: "clunarc",
    title: "clunarc",
    category: "github",
    source: "github",
    url: "https://github.com/11100010/clunarc",
    language: "JavaScript",
    summary: "Chinese lunar calendar CLI for quick terminal date lookups and conversions.",
    highlights: [
      "Lightweight JavaScript CLI tool for lunar calendar inspection in the terminal.",
      "Public repository at github.com/11100010/clunarc."
    ],
    tags: ["JavaScript", "CLI", "Calendar"]
  },
  {
    slug: "kawa",
    title: "kawa",
    category: "github",
    source: "github",
    url: "https://github.com/11100010/kawa",
    language: "Swift",
    summary: "A macOS input source switcher controlled with user-defined global keyboard shortcuts.",
    highlights: [
      "Native Swift macOS utility for instant keyboard layout / IME switching.",
      "Public repository at github.com/11100010/kawa."
    ],
    tags: ["Swift", "macOS", "Productivity", "Shortcuts"]
  },
  {
    slug: "dotfiles",
    title: "dotfiles",
    category: "github",
    source: "github",
    url: "https://github.com/11100010/dotfiles",
    language: "Shell",
    summary: "Sensible macOS defaults and shell configuration dotfiles for reproducible terminal environments.",
    highlights: [
      "Captures zsh, macOS system defaults, and developer environment preferences.",
      "Public repository at github.com/11100010/dotfiles."
    ],
    tags: ["Shell", "macOS", "Zsh", "Dotfiles"]
  },
  {
    slug: "mapscii",
    title: "mapscii",
    category: "github",
    source: "github",
    url: "https://github.com/11100010/mapscii",
    language: "JavaScript",
    summary: "Braille & ASCII world map renderer for the console.",
    highlights: [
      "Interactive vector-tile world map rendered directly in terminal emulators.",
      "Public repository at github.com/11100010/mapscii."
    ],
    tags: ["JavaScript", "Terminal", "Braille", "Maps"]
  }
];

export const SKILL_GROUPS = [
  {
    group: "Systems & Terminal",
    items: ["C++", "Python", "Shell / Zsh", "Swift (macOS)", "Kitty Graphics Protocol", "ANSI / TUI"]
  },
  {
    group: "Web & Data",
    items: ["JavaScript (ES Modules)", "TypeScript", "HTML5 / CSS3", "Node.js", "TradingView Widgets"]
  },
  {
    group: "Wearables & Mobile",
    items: ["Zepp OS Mini Apps", "Amazfit T-Rex 3", "Android / Kotlin", "Companion Bridge"]
  },
  {
    group: "Workflow & Tooling",
    items: ["Git & GitHub Pages", "Automated Testing", "Monolith Sync Pipelines", "macOS Automation"]
  }
];
