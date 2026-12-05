import type { Dirent } from "node:fs";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, dirname, extname, isAbsolute, join, resolve } from "node:path";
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

  return `# WorkContext handoff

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
- Branch: \`${git.branch}\`
- Captured at: ${capturedAt.toISOString()}
- Changed paths:
${changedFiles}

## Capture notes

- The notes above were entered by the developer.
- The repository snapshot contains Git branch and changed-path status from Git.
- Git may inspect working files to compute status; their contents are not
  included in this handoff.
- WorkContext did not capture coding-agent conversations.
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
  const destination = outputPath
    ? resolve(outputPath)
    : join(
        repositoryRoot,
        ".workcontext",
        "handoffs",
        `handoff-${timestampForFilename(capturedAt)}.md`,
      );

  if (extname(destination).toLowerCase() !== ".md") {
    throw new Error("Handoff output must use the .md extension.");
  }

  await mkdir(dirname(destination), { recursive: true });

  if (outputPath) {
    await writeFileWithoutOverwrite(destination, content);
    return destination;
  }

  const filename = basename(destination, ".md");
  for (let suffix = 0; ; suffix += 1) {
    const candidate = join(
      dirname(destination),
      `${filename}-${String(suffix).padStart(3, "0")}.md`,
    );
    try {
      await writeFile(candidate, content, { encoding: "utf8", flag: "wx" });
      return candidate;
    } catch (error) {
      if (isAlreadyExistsError(error)) {
        continue;
      }
      throw error;
    }
  }
}

async function writeFileWithoutOverwrite(
  destination: string,
  content: string,
): Promise<void> {
  try {
    await writeFile(destination, content, { encoding: "utf8", flag: "wx" });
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

export async function listHandoffs(repositoryRoot: string): Promise<string[]> {
  const handoffDirectory = join(repositoryRoot, ".workcontext", "handoffs");
  let entries: Dirent[];

  try {
    entries = await readdir(handoffDirectory, { withFileTypes: true });
  } catch (error) {
    if (isMissingPathError(error)) {
      return [];
    }
    throw error;
  }

  return entries
    .filter(
      (entry) => entry.isFile() && /^handoff-.*\.md$/i.test(entry.name),
    )
    .map((entry) => entry.name)
    .sort((left, right) => right.localeCompare(left))
    .map((entry) => join(handoffDirectory, entry));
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
