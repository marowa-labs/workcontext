import { accessSync, constants, statSync } from "node:fs";
import { join } from "node:path";

export interface CodingAgent {
  name: string;
  command: string;
}

interface DetectionOptions {
  pathValue?: string;
  platform?: NodeJS.Platform;
  pathExtensions?: string;
}

const knownAgents: CodingAgent[] = [
  { name: "Claude Code", command: "claude" },
  { name: "OpenAI Codex", command: "codex" },
  { name: "OpenCode", command: "opencode" },
  { name: "Gemini CLI", command: "gemini" },
  { name: "Aider", command: "aider" },
];

function isExpectedPathError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    ["EACCES", "ENOENT", "ENOTDIR", "EPERM"].includes(String(error.code))
  );
}

function isCommandAvailable(
  directory: string,
  command: string,
  platform: NodeJS.Platform,
  pathExtensions: string[],
): boolean {
  const candidates =
    platform === "win32"
      ? [command, ...pathExtensions.map((extension) => `${command}${extension}`)]
      : [command];

  for (const candidate of candidates) {
    const candidatePath = join(directory, candidate);
    try {
      if (!statSync(candidatePath).isFile()) {
        continue;
      }
      if (platform === "win32") {
        return true;
      }
      accessSync(candidatePath, constants.X_OK);
      return true;
    } catch (error) {
      if (!isExpectedPathError(error)) {
        throw error;
      }
    }
  }

  return false;
}

export function detectCodingAgents(
  options: DetectionOptions = {},
): CodingAgent[] {
  const platform = options.platform ?? process.platform;
  const pathValue = options.pathValue ?? process.env.PATH ?? "";
  const pathSeparator = platform === "win32" ? ";" : ":";
  const pathEntries = pathValue.split(pathSeparator).filter(Boolean);
  const pathExtensions = (
    options.pathExtensions ??
    process.env.PATHEXT ??
    ".COM;.EXE;.BAT;.CMD"
  )
    .split(";")
    .filter(Boolean);

  return knownAgents.filter((agent) =>
    pathEntries.some((directory) =>
      isCommandAvailable(
        directory,
        agent.command,
        platform,
        pathExtensions,
      ),
    ),
  );
}
