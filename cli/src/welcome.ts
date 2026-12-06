import { access, mkdir, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { stdout } from "node:process";
import { dirname, join } from "node:path";
import {
  detectCodingAgents,
  type CodingAgent,
} from "./agent-detection.js";

interface WelcomeOptions {
  statePath?: string;
  agents?: CodingAgent[];
  write?: (content: string) => void;
  plain?: boolean;
  color?: boolean;
  markShown?: boolean;
}

const docsUrl = "https://www.workcontext.me/docs/quickstart";

const ansi = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  cyan: "\x1b[36m",
  green: "\x1b[32m",
};

const wordmark = [
  "██╗    ██╗ ██████╗",
  "██║    ██║██╔════╝",
  "██║ █╗ ██║██║     ",
  "╚███╔███╔╝╚██████╗",
  " ╚══╝╚══╝  ╚═════╝",
];

function paint(enabled: boolean, code: string, text: string): string {
  return enabled ? code + text + ansi.reset : text;
}

function isErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === code
  );
}

function getWelcomeStatePath(): string {
  const configRoot =
    process.platform === "win32"
      ? process.env.APPDATA || join(homedir(), "AppData", "Roaming")
      : process.env.XDG_CONFIG_HOME || join(homedir(), ".config");
  return join(configRoot, "workcontext", "welcome-shown");
}

export function formatWelcome(
  version: string,
  agents: CodingAgent[],
  options: { plain?: boolean; color?: boolean } = {},
): string {
  const color = options.color ?? false;
  const plain = options.plain ?? false;
  const agentLines = agents.length
    ? agents.map(
        (agent) =>
          paint(color, ansi.green, "  * " + agent.name) +
          paint(color, ansi.dim, " (" + agent.command + ")"),
      )
    : ["  No supported agent commands found on PATH."];
  const disclaimer = [
    "This checks command availability only. It does not connect to agents,",
    "inspect their accounts or settings, or read their conversations.",
  ];

  if (plain) {
    return [
      paint(color, ansi.bold, "WORKCONTEXT  v" + version),
      paint(color, ansi.dim, "Carry the work. Not the re-brief."),
      "",
      "Coding-agent CLIs found on PATH:",
      ...agentLines,
      "",
      ...disclaimer,
      "",
      "Start here",
      "  1  Save a checkpoint    workcontext capture",
      "  2  Load a checkpoint    workcontext resume",
      "  3  All commands         workcontext --help",
      "",
      "Docs  " + docsUrl,
      "",
    ].join("\n");
  }

  const brand = [
    paint(color, ansi.bold + ansi.cyan, "WORKCONTEXT  v" + version),
    paint(color, ansi.dim, "Carry the work. Not the re-brief."),
    "",
    paint(color, ansi.dim, "Local, human-reviewed handoffs."),
    "",
  ];
  const logoLines = wordmark.map((line, index) => {
    const gap = " ".repeat(Math.max(1, 24 - (2 + line.length)));
    return (
      "  " +
      paint(color, ansi.cyan, line) +
      gap +
      (brand[index] ?? "")
    );
  });

  return [
    "",
    ...logoLines,
    "",
    paint(color, ansi.bold, "  Detected on PATH") +
      paint(color, ansi.dim, " (availability only, not connected)"),
    ...agentLines,
    "",
    ...disclaimer.map((line) => "  " + paint(color, ansi.dim, line)),
    "",
    paint(color, ansi.bold, "  Start here"),
    "    1  Save a checkpoint    " +
      paint(color, ansi.dim, "workcontext capture"),
    "    2  Load a checkpoint    " +
      paint(color, ansi.dim, "workcontext resume"),
    "    3  All commands         " +
      paint(color, ansi.dim, "workcontext --help"),
    "",
    "  Docs  " + paint(color, ansi.cyan, docsUrl),
    "",
  ].join("\n");
}

export async function showWelcome(
  version: string,
  options: WelcomeOptions = {},
): Promise<boolean> {
  const plain =
    options.plain ??
    Boolean(!stdout.isTTY || process.env.WORKCONTEXT_PLAIN === "1");
  const color =
    options.color ??
    Boolean(
      stdout.isTTY &&
        !process.env.NO_COLOR &&
        process.env.TERM !== "dumb",
    );
  const agents = options.agents ?? detectCodingAgents();
  const content = formatWelcome(version, agents, { plain, color });
  if (options.write) {
    options.write(content);
  } else {
    stdout.write(content);
  }

  if (options.markShown ?? true) {
    const statePath = options.statePath ?? getWelcomeStatePath();
    await mkdir(dirname(statePath), { recursive: true });
    try {
      await writeFile(statePath, "", { flag: "wx", mode: 0o600 });
    } catch (error) {
      if (!isErrorCode(error, "EEXIST")) {
        throw error;
      }
    }
  }

  return true;
}

export async function showFirstRunWelcome(
  version: string,
  options: WelcomeOptions = {},
): Promise<boolean> {
  const statePath = options.statePath ?? getWelcomeStatePath();
  try {
    await access(statePath);
    return false;
  } catch (error) {
    if (!isErrorCode(error, "ENOENT")) {
      throw error;
    }
  }

  return showWelcome(version, options);
}
