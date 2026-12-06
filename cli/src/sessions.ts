import { open, readdir, realpath } from "node:fs/promises";
import { homedir } from "node:os";
import { basename, join, relative, isAbsolute } from "node:path";
import { sessionEvents } from "./observation.js";
import { scanPotentialSecrets } from "./secret-scan.js";

interface Session {
  path: string;
  agent: string;
  time: number;
  preview: string;
  current: boolean;
}

async function describeSession(path: string, agent: string): Promise<Session> {
  const file = await open(path, "r");
  try {
    const { size, mtimeMs } = await file.stat();
    const window = 128 * 1024;
    let preview = "";
    let id: string | undefined;
    const offsets = size > window ? [0, Math.max(window, size - window)] : [0];
    for (const start of offsets) {
      const bytes = Buffer.alloc(Math.min(window, size - start));
      const { bytesRead } = await file.read(bytes, 0, bytes.length, start);
      const lines = bytes.toString("utf8", 0, bytesRead).split("\n");
      for (const line of lines) {
        let event;
        try {
          event = JSON.parse(line);
        } catch {
          continue;
        }
        if (!event || typeof event !== "object") continue;
        if (agent === "Codex" && event.type === "session_meta")
          id = event.payload?.id;
        if (agent === "Claude Code" && event.message?.role === event.type)
          id ??= event.sessionId;
        for (const item of sessionEvents(line)) {
          if (
            item.kind !== "User" ||
            /^\s*(?:<|# AGENTS\.md|(?:continue|yes|ok(?:ay)?)[.!\s]*$)/i.test(
              item.text,
            )
          )
            continue;
          const resumed = item.text.startsWith(
            "Continue this coding task from the reviewed WorkContext checkpoint.",
          );
          const task = resumed
            ? /^## Objective\s*\n+([^\n]+)/m.exec(item.text)?.[1]
            : item.text;
          if (!task) continue;
          const title = task.replace(/[\s\p{C}]+/gu, " ").trim();
          preview = scanPotentialSecrets(title).length
            ? "(sensitive preview hidden)"
            : title.slice(0, 100);
        }
      }
    }
    const activeId =
      agent === "Codex"
        ? process.env.CODEX_THREAD_ID
        : process.env.CLAUDE_CODE_SESSION_ID;
    return {
      path,
      agent,
      time: mtimeMs,
      preview,
      current: Boolean(activeId && activeId === id),
    };
  } finally {
    await file.close();
  }
}

async function entries(dir: string) {
  return readdir(dir, { withFileTypes: true }).catch((error) => {
    if (error.code === "ENOENT" || error.code === "EACCES") return [];
    throw error;
  });
}

// Read only the cwd field near the beginning of the session header for discovery.
async function sameProject(path: string, root: string) {
  const file = await open(path, "r");
  try {
    const buffer = Buffer.alloc(8192);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    const header = buffer.toString("utf8", 0, bytesRead);
    const match = /"cwd"\s*:\s*("(?:[^"\\]|\\.)*")/.exec(header);
    if (!match?.[1]) return false;
    const cwd = JSON.parse(match[1]);
    if (typeof cwd !== "string" || !isAbsolute(cwd)) return false;
    let canonicalRoot: string;
    let canonicalCwd: string;
    try {
      [canonicalRoot, canonicalCwd] = await Promise.all([
        realpath(root),
        realpath(cwd),
      ]);
    } catch (error) {
      const code = (error as NodeJS.ErrnoException).code;
      if (code === "ENOENT" || code === "ENOTDIR") return false;
      throw error;
    }
    const subpath = relative(canonicalRoot, canonicalCwd);
    return (
      !isAbsolute(subpath) &&
      subpath !== ".." &&
      !subpath.startsWith("../") &&
      !subpath.startsWith("..\\")
    );
  } finally {
    await file.close();
  }
}

export async function sessionBelongsToProject(path: string, root: string) {
  return sameProject(path, root);
}

export async function projectSessions(root: string) {
  const results: Session[] = [];
  async function collect(dir: string, agent: string) {
    for (const entry of await entries(dir)) {
      if (!entry.isFile() || !entry.name.endsWith(".jsonl")) continue;
      const path = join(dir, entry.name);
      try {
        if (await sameProject(path, root))
          results.push(await describeSession(path, agent));
      } catch (err) {
        if (
          !["ENOENT", "EACCES", "EPERM"].includes(
            (err as NodeJS.ErrnoException).code || "",
          )
        )
          throw err;
      }
    }
  }
  const claude = process.env.CLAUDE_CONFIG_DIR || join(homedir(), ".claude");
  const claudeDir = join(
    claude,
    "projects",
    root.replace(/[^a-zA-Z0-9]/g, "-"),
  );
  await collect(claudeDir, "Claude Code");
  const sessions = join(
    process.env.CODEX_HOME || join(homedir(), ".codex"),
    "sessions",
  );
  const today = new Date();
  for (let day = 0; day < 7; day++) {
    const date = new Date(today);
    date.setUTCDate(date.getUTCDate() - day);
    await collect(
      join(sessions, ...date.toISOString().slice(0, 10).split("-")),
      "Codex",
    );
  }
  return results.sort((a, b) => b.time - a.time);
}

export function sessionLabel(session: Session) {
  return [
    session.current ? session.agent + " [current session]" : session.agent,
    new Date(session.time).toISOString(),
    session.preview || "(task preview unavailable)",
    basename(session.path),
  ].join("  ");
}
