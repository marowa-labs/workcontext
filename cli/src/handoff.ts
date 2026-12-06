import { createHash, randomUUID } from "node:crypto";
import { projectStore, projectKey, writableStore } from "./storage.js";
import {
  link,
  mkdir,
  readFile,
  readdir,
  rename,
  stat,
  unlink,
  writeFile,
} from "node:fs/promises";
import {
  basename,
  dirname,
  extname,
  isAbsolute,
  join,
  resolve,
} from "node:path";
import type { GitContext } from "./git-context.js";

export interface HandoffNotes {
  objective: string;
  currentState: string;
  decisions: string;
  tried: string;
  validation: string;
  nextAction: string;
  openQuestions: string;
}

export function formatHandoff(
  notes: HandoffNotes,
  git: GitContext,
  capturedAt: Date,
  details?: {
    suggested?: string[];
    statusHash?: string;
    diff?: { path: string; hash: string };
    task: string;
    id: string;
    parent: string;
    evidence: string;
    files: string;
  },
): string {
  const changedFiles =
    git.changedFiles.length > 0
      ? [
          ...git.changedFiles.map((file) => `- ${file}`),
          ...(git.omittedFileCount > 0
            ? [`- …and ${git.omittedFileCount} more path(s)`]
            : []),
        ].join("\n")
      : "No changed files reported by Git.";

  const header = details
    ? "# WorkContext handoff\n\nWorkContext-Metadata: " +
      JSON.stringify({
        schema: 1,
        id: details.id,
        parent: details.parent,
        task: details.task,
        project: git.projectName,
        statusHash: details.statusHash,
        diff: details.diff,
        worktree: projectKey(git.repositoryRoot),
        branch: git.branch,
        revision: git.revision || "",
        capturedAt: capturedAt.toISOString(),
      })
    : "# WorkContext handoff";
  return `${header}

> Review this checkpoint before sharing it with another coding agent.

## Objective

${notes.objective}

## Current state

${notes.currentState || "Not provided."}

## Decisions and constraints

${notes.decisions || "Not provided."}

## Tried or rejected

${notes.tried || "Not provided."}

## Validation performed

${notes.validation || "Not provided."}

## Next action

${notes.nextAction}

## Open questions

${notes.openQuestions || "Not provided."}

## Repository snapshot

- Project: \`${git.projectName}\`
- Branch: \`${git.branch || "unavailable"}\`
- Captured at: ${capturedAt.toISOString()}
- Changed paths:
${git.unavailable || changedFiles}

${details ? `## File progress\n\n${details.files || "Unspecified."}\n\n## Selected session evidence\n\n${details.evidence || "No session evidence selected."}\n\n## Continuation\n\nCheck the project, branch and base revision (${git.revision || "unavailable"}). Inspect the named files and local edits. If work is missing, identify what must be transferred. Verify the recorded failure before taking the next action.\n\n` : ""}## Capture notes

- The task notes are supplied or approved by the person or tool creating this checkpoint.
${details?.suggested?.length ? "- Drafted from observed excerpts (confirm against the code): " + details.suggested.join(", ") + ".\n" : ""}
- The repository snapshot contains Git branch and changed-path status from Git.
${details ? "- The Git status list contains path metadata. Any selected diff and session excerpts appear separately." : "- Git may inspect working files to compute status; their contents are not\n  included in this handoff."}
${details?.evidence ? "- Selected session evidence contains excerpts. Verify claims against the workspace." : "- WorkContext did not capture coding-agent conversations."}
- No tests or commands are claimed as run unless noted above by the developer.
`;
}

function timestampForFilename(date: Date): string {
  return date.toISOString().replaceAll(":", "-").replaceAll(".", "-");
}

export async function saveHandoff(
  repositoryRoot: string,
  content: string,
  capturedAt: Date,
  outputPath?: string,
): Promise<string> {
  const store = writableStore(repositoryRoot);
  const destination = outputPath
    ? resolve(outputPath)
    : join(store, `handoff-${timestampForFilename(capturedAt)}.md`);

  if (extname(destination).toLowerCase() !== ".md") {
    throw new Error("Handoff output must use the .md extension.");
  }

  await mkdir(dirname(destination), { recursive: true, mode: 0o700 });

  if (outputPath) {
    await writeFileWithoutOverwrite(destination, content);
    const pointer =
      createHash("sha256").update(destination).digest("hex") + ".export";
    try {
      await mkdir(store, { recursive: true, mode: 0o700 });
      const temporary = join(store, randomUUID() + ".tmp");
      try {
        await writeFile(temporary, JSON.stringify(destination), {
          flag: "wx",
          mode: 0o600,
        });
        await rename(temporary, join(store, pointer));
      } finally {
        await unlink(temporary).catch((error) => {
          if (!isMissingPathError(error)) throw error;
        });
      }
    } catch {
      throw new Error(
        "Export saved at " +
          destination +
          ", but registration failed. Resume it by explicit path.",
      );
    }
    return destination;
  }

  const filename = basename(destination, ".md");
  for (let suffix = 0; ; suffix += 1) {
    const candidate = join(
      dirname(destination),
      `${filename}-${String(suffix).padStart(3, "0")}.md`,
    );
    try {
      await publishMarkdown(candidate, content);
      return candidate;
    } catch (error) {
      if (isAlreadyExistsError(error)) {
        continue;
      }
      throw error;
    }
  }
}

// A reader sees the complete approved note or no note, including for simultaneous saves.
async function publishMarkdown(destination: string, content: string) {
  const temporary = join(dirname(destination), randomUUID() + ".tmp");
  await writeFile(temporary, content, { flag: "wx", mode: 0o600 });
  try {
    await link(temporary, destination);
  } catch (error) {
    if (
      !["ENOTSUP", "EPERM", "EOPNOTSUPP", "ENOSYS"].includes(
        (error as NodeJS.ErrnoException).code || "",
      )
    )
      throw error;
    // Some removable and network filesystems cannot create hard links.
    await writeFile(destination, content, { flag: "wx", mode: 0o600 });
  } finally {
    await unlink(temporary);
  }
}

async function writeFileWithoutOverwrite(
  destination: string,
  content: string,
): Promise<void> {
  try {
    await publishMarkdown(destination, content);
  } catch (error) {
    if (isAlreadyExistsError(error)) {
      throw new Error(
        `A file already exists at ${destination}. Choose a different --output path; existing files are never overwritten.`,
        { cause: error },
      );
    }
    throw error;
  }
}

function isAlreadyExistsError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "EEXIST"
  );
}

export interface Metadata {
  schema: number;
  statusHash?: string;
  diff?: { path: string; hash: string };
  worktree?: string;
  id: string;
  parent: string;
  task: string;
  project: string;
  branch: string;
  revision: string;
  capturedAt: string;
}

export function metadata(content: string): Metadata | undefined {
  const header =
    /^# WorkContext handoff\r?\n\r?\nWorkContext-Metadata: ([^\r\n]+)/.exec(
      content,
    );
  if (!header?.[1]) return;
  try {
    const value = JSON.parse(header[1]);
    if (
      value?.schema === 1 &&
      [
        "id",
        "parent",
        "task",
        "project",
        "branch",
        "revision",
        "capturedAt",
      ].every((key) => typeof value[key] === "string") &&
      Number.isFinite(Date.parse(value.capturedAt))
    ) {
      if (
        value.diff &&
        (typeof value.diff.path !== "string" ||
          typeof value.diff.hash !== "string")
      )
        return;
      return value;
    }
  } catch {
    /* Legacy Markdown has no machine-readable header. */
  }
}

export async function catalog(root: string) {
  return scanCatalog(
    [projectStore(root), join(root, ".workcontext", "handoffs")],
    projectStore(root),
  );
}

export async function scanCatalog(directories: string[], store: string) {
  const records = new Map<
    string,
    { path: string; time: number; meta: Metadata | undefined; branch: string }
  >();
  for (const dir of directories) {
    const entries = await readdir(dir, { withFileTypes: true }).catch(
      (error) => {
        if (isMissingPathError(error)) return [];
        throw error;
      },
    );
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      let path = join(dir, entry.name);
      try {
        if (dir === store && entry.name.endsWith(".export")) {
          const target: unknown = JSON.parse(await readFile(path, "utf8"));
          if (typeof target !== "string" || !isAbsolute(target)) continue;
          path = target;
        } else if (
          !entry.name.endsWith(".md") ||
          (dir !== store && !/^handoff-.*\.md$/i.test(entry.name))
        )
          continue;
        const content = await readFile(path, "utf8");
        const meta = metadata(content);
        if (
          !meta &&
          !/^handoff-.*\.md$/i.test(entry.name) &&
          !content.startsWith("# WorkContext handoff")
        )
          continue;
        const generated =
          /^handoff-(\d{4}-\d\d-\d\dT\d\d)-(\d\d)-(\d\d)-(\d{3})Z-\d+\.md$/.exec(
            entry.name,
          );
        const stamp =
          meta?.capturedAt ||
          /^- Captured at: (.+)$/m.exec(content)?.[1] ||
          (generated &&
            generated[1] +
              ":" +
              generated[2] +
              ":" +
              generated[3] +
              "." +
              generated[4] +
              "Z");
        const time =
          stamp && Number.isFinite(Date.parse(stamp))
            ? Date.parse(stamp)
            : (await stat(path)).mtimeMs;
        records.set(path, {
          path,
          time,
          meta,
          branch:
            meta?.branch ?? /^- Branch: `([^`]+)`/m.exec(content)?.[1] ?? "",
        });
      } catch (error) {
        if (!isMissingPathError(error)) throw error;
      }
    }
  }
  return [...records.values()].sort(
    (a, b) => b.time - a.time || b.path.localeCompare(a.path),
  );
}

export async function listHandoffs(root: string): Promise<string[]> {
  return (await catalog(root)).map((record) => record.path);
}

export async function readLatestHandoff(
  repositoryRoot: string,
): Promise<{ path: string; content: string } | null> {
  const [path] = await listHandoffs(repositoryRoot);
  if (!path) {
    return null;
  }
  return { path, content: await readFile(path, "utf8") };
}

export async function readHandoffPath(
  cwd: string,
  path: string,
): Promise<{ path: string; content: string }> {
  const resolvedPath = isAbsolute(path) ? path : resolve(cwd, path);
  return { path: resolvedPath, content: await readFile(resolvedPath, "utf8") };
}

function isMissingPathError(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === "ENOENT"
  );
}
