import { execFileSync } from "node:child_process";
import { basename } from "node:path";

export interface GitContext {
  repositoryRoot: string;
  projectName: string;
  branch: string;
  changedFiles: string[];
  omittedFileCount: number;
}

const changedFileLimit = 30;

function runGit(args: string[], cwd: string): string {
  try {
    return execFileSync("git", args, {
      cwd,
      encoding: "utf8",
      maxBuffer: 1024 * 1024,
      stdio: ["ignore", "pipe", "pipe"],
    }).trim();
  } catch (error) {
    const detail =
      typeof error === "object" &&
      error !== null &&
      "stderr" in error &&
      error.stderr
        ? String(error.stderr).trim()
        : error instanceof Error
          ? error.message
          : String(error);
    throw new Error(`Git command failed (${args.join(" ")}): ${detail}`, {
      cause: error,
    });
  }
}

export function readGitContext(cwd: string): GitContext {
  const repositoryRoot = runGit(["rev-parse", "--show-toplevel"], cwd);
  const branch = runGit(["branch", "--show-current"], repositoryRoot);
  const status = runGit(
    ["status", "--short", "--untracked-files=all"],
    repositoryRoot,
  );
  const allChangedFiles = status
    ? status.split(/\r?\n/).filter((line) => line.length > 0)
    : [];

  return {
    repositoryRoot,
    projectName: basename(repositoryRoot),
    branch: branch || "detached HEAD",
    changedFiles: allChangedFiles.slice(0, changedFileLimit),
    omittedFileCount: Math.max(0, allChangedFiles.length - changedFileLimit),
  };
}
