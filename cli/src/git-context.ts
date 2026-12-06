import { spawnSync } from "node:child_process";
import { realpathSync, statSync } from "node:fs";
import { basename, resolve } from "node:path";

export interface GitContext {
  repositoryRoot: string;
  projectName: string;
  branch: string;
  revision?: string;
  unavailable?: string;
  changedFiles: string[];
  omittedFileCount: number;
}

function git(cwd: string, args: string[]) {
  return spawnSync("git", ["--no-optional-locks", ...args], {
    cwd,
    encoding: "utf8",
    maxBuffer: 4 * 1024 * 1024,
    timeout: 10000,
    windowsHide: true,
    env: { ...process.env, LC_ALL: "C", GIT_TERMINAL_PROMPT: "0" },
  });
}

export function projectRoot(directory: string): {
  root: string;
  hasGit: boolean;
} {
  let selected: string;
  try {
    selected = realpathSync(resolve(directory));
  } catch {
    throw new Error(
      "Cannot open project directory " +
        directory +
        ". Choose an existing, readable folder.",
    );
  }
  if (!statSync(selected).isDirectory())
    throw new Error("Choose a project directory.");
  const result = git(selected, ["rev-parse", "--show-toplevel"]);
  if (result.status === 0)
    return { root: realpathSync(result.stdout.trimEnd()), hasGit: true };
  if (result.error && (result.error as NodeJS.ErrnoException).code !== "ENOENT")
    throw result.error;
  if (!result.error && !result.stderr.includes("not a git repository")) {
    throw new Error(
      "Cannot inspect the selected Git repository: " + result.stderr.trim(),
    );
  }
  return { root: selected, hasGit: false };
}

export function selectedDiff(root: string, file: string): string {
  const result = git(root, [
    "--literal-pathspecs",
    "diff",
    "--no-color",
    "--no-ext-diff",
    "--no-textconv",
    "-U1",
    "HEAD",
    "--",
    file,
  ]);
  if (result.status !== 0)
    return "No diff against HEAD available for this selection.";
  const text = result.stdout.trimEnd();
  if (!text) return "No tracked diff against HEAD for " + file;
  return text.length > 6000 ? text.slice(0, 6000) + "\n[diff truncated]" : text;
}

export function readGitContext(directory: string): GitContext {
  const { root, hasGit } = projectRoot(directory);
  const snapshot: GitContext = {
    repositoryRoot: root,
    projectName: basename(root),
    branch: "",
    changedFiles: [],
    omittedFileCount: 0,
  };
  if (!hasGit)
    return { ...snapshot, unavailable: "No local Git snapshot available." };
  snapshot.branch =
    git(root, ["symbolic-ref", "--quiet", "--short", "HEAD"]).stdout?.trim() ||
    "detached HEAD";
  snapshot.revision =
    git(root, ["rev-parse", "--verify", "HEAD"]).stdout?.trim() || "unborn";
  const status = git(root, [
    "-c",
    "status.renames=false",
    "status",
    "--porcelain=v1",
    "-z",
    "--untracked-files=normal",
    "--",
    ".",
    ":(exclude).workcontext",
    ":(exclude).workcontext/**",
  ]);
  if (status.status !== 0)
    return {
      ...snapshot,
      unavailable: "Git status unavailable or exceeded the time/output limit.",
    };
  const entries = status.stdout.split("\0").filter(Boolean);
  snapshot.changedFiles = entries
    .slice(0, 30)
    .map(
      (entry) =>
        entry.slice(0, 3) +
        entry
          .slice(3)
          .replace(
            /[\x00-\x1f\x7f]/g,
            (char) => "\\u" + char.charCodeAt(0).toString(16).padStart(4, "0"),
          ),
    );
  snapshot.omittedFileCount = Math.max(
    0,
    entries.length - snapshot.changedFiles.length,
  );
  return snapshot;
}
