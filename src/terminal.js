export const COMMANDS = [
  {
    name: "/help",
    aliases: ["/?", "/man"],
    usage: "/help [command]",
    description: "Show all chat commands or usage for one command.",
    examples: ["/help", "/help /connect"]
  },
  {
    name: "/connect",
    aliases: ["/login", "/key"],
    usage: "/connect <key> [handle]",
    description: "Connect to your private 1-on-1 thread using an invite key.",
    examples: ["/connect KEY-ABCD-1234 alice"]
  },
  {
    name: "/relay",
    aliases: ["/server", "/api"],
    usage: "/relay <url>",
    description: "Set the backend relay server URL.",
    examples: ["/relay http://127.0.0.1:8787", "/relay https://example.trycloudflare.com"]
  },
  {
    name: "/sync",
    aliases: ["/refresh", "/pull"],
    usage: "/sync",
    description: "Fetch the latest messages from the relay server.",
    examples: ["/sync"]
  },
  {
    name: "/admin",
    aliases: ["/inbox"],
    usage: "/admin <secret>",
    description: "Authenticate as owner (11100010) to open the Admin Inbox.",
    examples: ["/admin your-admin-secret"]
  },
  {
    name: "/newkey",
    aliases: ["/mint"],
    usage: "/newkey <label>",
    description: "(Admin) Create a new 1-on-1 invite key.",
    examples: ["/newkey Alice"]
  },
  {
    name: "/revoke",
    aliases: ["/ban"],
    usage: "/revoke <keyId>",
    description: "(Admin) Revoke or reactivate an invite key.",
    examples: ["/revoke k_1234abcd"]
  },
  {
    name: "/theme",
    aliases: ["/mode"],
    usage: "/theme [dark|light|toggle]",
    description: "Switch between Dark phosphor and Light terminal themes.",
    examples: ["/theme light", "/theme dark", "/theme toggle"]
  },
  {
    name: "/scanlines",
    aliases: ["/crt"],
    usage: "/scanlines [on|off|toggle]",
    description: "Toggle the subtle CRT scanline overlay.",
    examples: ["/scanlines off", "/scanlines on"]
  },
  {
    name: "/changelog",
    aliases: ["/version", "/whatsnew"],
    usage: "/changelog",
    description: "Open the What's New / Changelog dialog.",
    examples: ["/changelog"]
  },
  {
    name: "/export",
    aliases: ["/backup"],
    usage: "/export",
    description: "Download non-secret client preferences as JSON.",
    examples: ["/export"]
  },
  {
    name: "/clear",
    aliases: ["/cls"],
    usage: "/clear",
    description: "Clear the local system log view.",
    examples: ["/clear"]
  }
];

export function findCommandSpec(token) {
  const key = String(token || "").trim().toLowerCase();
  return COMMANDS.find((c) => c.name === key || c.aliases.includes(key)) || null;
}

export function getCompletions(rawInput) {
  const trimmed = rawInput.trimStart();
  if (!trimmed.startsWith("/")) return [];
  const parts = trimmed.split(/\s+/);
  const trailingSpace = /\s$/.test(rawInput);

  if (parts.length === 1 && !trailingSpace) {
    const prefix = parts[0].toLowerCase();
    return COMMANDS.map((c) => c.name).filter((n) => n.startsWith(prefix));
  }

  const spec = findCommandSpec(parts[0]);
  if (!spec) return [];
  const argPrefix = trailingSpace ? "" : parts[parts.length - 1].toLowerCase();

  if (spec.name === "/help") {
    return COMMANDS.map((c) => c.name).filter((n) => n.startsWith(argPrefix));
  }
  if (spec.name === "/theme") {
    return ["dark", "light", "toggle"].filter((m) => m.startsWith(argPrefix));
  }
  if (spec.name === "/scanlines") {
    return ["on", "off", "toggle"].filter((m) => m.startsWith(argPrefix));
  }
  return [];
}

function line(text, tone = "normal") {
  return { text, tone };
}

export function parseSlashCommand(rawInput, { appMeta, state }) {
  const input = String(rawInput || "").trim();
  if (!input.startsWith("/")) {
    return { isCommand: false, text: input };
  }

  const tokens = input.split(/\s+/);
  const cmdToken = tokens[0];
  const args = tokens.slice(1);
  const spec = findCommandSpec(cmdToken);

  if (!spec) {
    return {
      isCommand: true,
      lines: [
        line(`Unknown command: ${cmdToken}`, "error"),
        line("Type /help to see available commands.", "muted")
      ],
      effects: []
    };
  }

  switch (spec.name) {
    case "/help": {
      if (args[0]) {
        const targetName = args[0].startsWith("/") ? args[0] : `/${args[0]}`;
        const target = findCommandSpec(targetName);
        if (!target) {
          return {
            isCommand: true,
            lines: [line(`/help: unknown command "${args[0]}"`, "error")],
            effects: []
          };
        }
        return {
          isCommand: true,
          lines: [
            line(`${target.name} — ${target.description}`, "accent"),
            line(`Usage   : ${target.usage}`),
            line(`Aliases : ${target.aliases.join(", ") || "none"}`, "muted"),
            line(`Examples: ${target.examples.join("  |  ")}`, "muted")
          ],
          effects: []
        };
      }

      const out = [line(`Hacker Chat Shell v${appMeta.version} — Commands:`, "accent")];
      for (const cmd of COMMANDS) {
        out.push(line(`  ${cmd.usage.padEnd(28, " ")} ${cmd.description}`));
      }
      out.push(line("Anything without a leading '/' sends a message to the active 1-on-1 thread.", "muted"));
      return { isCommand: true, lines: out, effects: [] };
    }

    case "/connect": {
      if (!args[0]) {
        return {
          isCommand: true,
          lines: [line("Usage: /connect <key> [handle]", "error")],
          effects: []
        };
      }
      return {
        isCommand: true,
        lines: [],
        effects: [{ type: "connect", key: args[0], handle: args[1] || null }]
      };
    }

    case "/relay": {
      if (!args[0]) {
        return {
          isCommand: true,
          lines: [line(`Current relay: ${state.relayUrl}`, "accent")],
          effects: []
        };
      }
      return {
        isCommand: true,
        lines: [line(`Relay URL set to ${args[0]}`, "accent")],
        effects: [{ type: "relay", url: args[0] }]
      };
    }

    case "/sync":
      return { isCommand: true, lines: [], effects: [{ type: "sync" }] };

    case "/admin": {
      if (!args[0]) {
        return {
          isCommand: true,
          lines: [line("Usage: /admin <secret>", "error")],
          effects: []
        };
      }
      return {
        isCommand: true,
        lines: [],
        effects: [{ type: "admin", secret: args[0] }]
      };
    }

    case "/newkey": {
      const label = args.join(" ").trim() || "Guest";
      return {
        isCommand: true,
        lines: [],
        effects: [{ type: "newkey", label }]
      };
    }

    case "/revoke": {
      if (!args[0]) {
        return {
          isCommand: true,
          lines: [line("Usage: /revoke <keyId>", "error")],
          effects: []
        };
      }
      return {
        isCommand: true,
        lines: [],
        effects: [{ type: "revoke", keyId: args[0] }]
      };
    }

    case "/theme": {
      const arg = (args[0] || "toggle").toLowerCase();
      if (!["dark", "light", "toggle"].includes(arg)) {
        return {
          isCommand: true,
          lines: [line("Usage: /theme [dark|light|toggle]", "error")],
          effects: []
        };
      }
      const next = arg === "toggle" ? (state.theme === "dark" ? "light" : "dark") : arg;
      return {
        isCommand: true,
        lines: [line(`Theme set to ${next}.`, "accent")],
        effects: [{ type: "theme", value: next }]
      };
    }

    case "/scanlines": {
      const arg = (args[0] || "toggle").toLowerCase();
      if (!["on", "off", "toggle"].includes(arg)) {
        return {
          isCommand: true,
          lines: [line("Usage: /scanlines [on|off|toggle]", "error")],
          effects: []
        };
      }
      const next = arg === "toggle" ? (state.scanlines === "on" ? "off" : "on") : arg;
      return {
        isCommand: true,
        lines: [line(`CRT scanlines ${next}.`, "accent")],
        effects: [{ type: "scanlines", value: next }]
      };
    }

    case "/changelog":
      return {
        isCommand: true,
        lines: [line(`${appMeta.name} v${appMeta.version}`, "accent")],
        effects: [{ type: "openModal", target: "changelog" }]
      };

    case "/export":
      return {
        isCommand: true,
        lines: [line("Exporting non-secret client preferences...", "accent")],
        effects: [{ type: "exportConfig" }]
      };

    case "/clear":
      return {
        isCommand: true,
        lines: [],
        effects: [{ type: "clear" }]
      };

    default:
      return { isCommand: true, lines: [], effects: [] };
  }
}

export function validateConfig(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    throw new Error("Configuration must be a JSON object.");
  }
  const theme = raw.theme === "light" ? "light" : "dark";
  const scanlines = raw.scanlines === "off" ? "off" : "on";
  const relayUrl = typeof raw.relayUrl === "string" && raw.relayUrl.trim()
    ? raw.relayUrl.trim().replace(/\/+$/, "")
    : null;
  const handle = typeof raw.handle === "string" ? raw.handle.trim().slice(0, 32) : "";
  return { theme, scanlines, relayUrl, handle };
}
