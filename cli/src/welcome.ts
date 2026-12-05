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
): string {
  const agentLines = agents.length
    ? agents.map((agent) => `  - ${agent.name} (${agent.command})`)
    : ["  No supported agent commands found on PATH."];

  return [
    "+-----------------------------------------------+",
    `|  [W] WORKCONTEXT  v${version}`,
    "|  Carry the work. Not the re-brief.",
    "+-----------------------------------------------+",
    "",
    "Coding-agent CLIs found on PATH:",
    ...agentLines,
    "",
    "This checks command availability only. It does not connect to agents,",
    "inspect their accounts or settings, or read their conversations.",
    "",
    "Run `workcontext --help` to see the available commands.",
    "",
  ].join("\n");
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

  const agents = options.agents ?? detectCodingAgents();
  const content = formatWelcome(version, agents);
  if (options.write) {
    options.write(content);
  } else {
    stdout.write(content);
  }

  await mkdir(dirname(statePath), { recursive: true });
  try {
    await writeFile(statePath, "", { flag: "wx", mode: 0o600 });
  } catch (error) {
    if (!isErrorCode(error, "EEXIST")) {
      throw error;
    }
  }

  return true;
}
