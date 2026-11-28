/* GENERATED_META_START */
export const APP_META = {
  "name": "11100010.github.io",
  "version": "1.2.0",
  "repository": "https://github.com/11100010/11100010.github.io",
  "releases": [
    {
      "version": "1.2.0",
      "date": "2026-11-28",
      "sections": [
        {
          "heading": "Changed",
          "items": [
            "**10 Structurally Distinct Website Designs**: Replaced CSS-only color skins with 10 completely different page architectures, layouts, and interactive paradigms (`terminal`, `newspaper`, `os_desktop`, `bento`, `ide`, `slides`, `kanban`, `cyberhud`, `timeline`, `zine`), randomly served on every visit.",
            "`terminal` — Full-screen interactive Zsh workstation & project drawer",
            "`newspaper` — Multi-column print broadsheet front page (*The 11100010 Chronicle*)",
            "`os_desktop` — Windowed 1995 desktop OS with desktop icons, taskbar, Start menu, and switchable windows",
            "`bento` — Sticky sidebar + 12-column asymmetric SaaS bento dashboard",
            "`ide` — 3-pane VS Code-style workbench with file explorer, line-numbered code viewer, and terminal panel",
            "`slides` — Full-viewport interactive presentation slide deck (`←`/`→` and dot navigation)",
            "`kanban` — 4-column horizontal Kanban project board with live search & shell drawer",
            "`cyberhud` — 3-column tactical HUD cockpit with system vitals, live target schematic, and roster",
            "`timeline` — Swiss split-pane index with sticky live reader",
            "`zine` — Neo-brutalist poster wall with chunky stamps and floating bottom command dock"
          ]
        },
        {
          "heading": "Added",
          "items": [
            "Dedicated layout engine (`src/designs.js`) and updated monolith bundler (`scripts/sync.mjs`) to keep `11100010.github.io_monolith.html` in full parity."
          ]
        }
      ]
    },
    {
      "version": "1.1.0",
      "date": "2026-11-28",
      "sections": [
        {
          "heading": "Added",
          "items": [
            "**10 Randomly Served UIs Engine**: Every fresh visit randomly selected one of 10 UI styles, avoiding repeating the previous style across refreshes.",
            "**UI Switcher & Shuffle Controls**: Added live UI selector, `Shuffle UI` button, `?ui=<id>` query parameter support, and the `ui` terminal command."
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
            "Initial release of the interactive terminal & hacker-aesthetic personal website for `https://11100010.github.io`."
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
    name: "Zsh Workstation",
    tagline: "Full-screen interactive command shell & compact project drawer",
    chromeTitle: "zsh — 11100010.github.io"
  },
  {
    id: "newspaper",
    number: 2,
    name: "Print Broadsheet",
    tagline: "Multi-column daily chronicle front page with dispatches & briefs",
    chromeTitle: "TELEGRAPH WIRE // DISPATCH"
  },
  {
    id: "os_desktop",
    number: 3,
    name: "Desktop OS 95",
    tagline: "Windowed desktop with icons, Start menu, taskbar & multi-windows",
    chromeTitle: "C:\\11100010\\COMMAND.COM"
  },
  {
    id: "bento",
    number: 4,
    name: "Bento Studio",
    tagline: "Sticky left sidebar + 12-column asymmetric SaaS bento dashboard",
    chromeTitle: "bento.console"
  },
  {
    id: "ide",
    number: 5,
    name: "Code Workbench",
    tagline: "3-pane IDE with file explorer tree, line-numbered code & bottom shell",
    chromeTitle: "TERMINAL — zsh"
  },
  {
    id: "slides",
    number: 6,
    name: "Slide Deck",
    tagline: "Full-viewport interactive presentation deck with step navigation",
    chromeTitle: "SLIDE SHELL"
  },
  {
    id: "kanban",
    number: 7,
    name: "Kanban Board",
    tagline: "4-column horizontal project board with live search & shell drawer",
    chromeTitle: "BOARD SHELL"
  },
  {
    id: "cyberhud",
    number: 8,
    name: "Tactical HUD",
    tagline: "3-column cockpit with system gauges, live schematic & target roster",
    chromeTitle: "UPLINK://11100010.HUD"
  },
  {
    id: "timeline",
    number: 9,
    name: "Swiss Split Reader",
    tagline: "Numbered 01–12 architectural index paired with sticky detail reader",
    chromeTitle: "INDEX SHELL"
  },
  {
    id: "zine",
    number: 10,
    name: "Brutalist Poster",
    tagline: "Oversized poster typography, ink stamps & floating command dock",
    chromeTitle: "ZINE_DOCK"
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
