import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";

export function dataDirectory(
  platform = process.platform,
  home = homedir(),
  env = process.env,
): string {
  if (env.WORKCONTEXT_HOME) {
    if (!isAbsolute(env.WORKCONTEXT_HOME))
      throw new Error("WORKCONTEXT_HOME must be an absolute directory.");
    return env.WORKCONTEXT_HOME;
  }
  if (platform === "win32") return join(home, ".workcontext");
  if (platform === "darwin")
    return join(home, "Library", "Application Support", "WorkContext");
  const xdg = env.XDG_DATA_HOME;
  return join(
    xdg && isAbsolute(xdg) ? xdg : join(home, ".local", "share"),
    "workcontext",
  );
}

export function projectKey(root: string): string {
  const resolved = resolve(root);
  let canonical: string;
  try {
    canonical = realpathSync(resolved);
  } catch (error) {
    const code = (error as NodeJS.ErrnoException).code;
    if (code !== "ENOENT" && code !== "ENOTDIR") throw error;
    canonical = resolved;
  }
  const identity =
    process.platform === "win32" ? canonical.toLowerCase() : canonical;
  const hash = createHash("sha256").update(identity).digest("hex").slice(0, 16);
  return (
    (basename(canonical).replace(/[^\w.-]/g, "_") || "project") + "-" + hash
  );
}

export function projectStore(root: string): string {
  return join(dataDirectory(), "handoffs", projectKey(root));
}

export function writableStore(root: string): string {
  const store = projectStore(root);
  const fromRoot = relative(root, store);
  if (
    !isAbsolute(fromRoot) &&
    fromRoot !== ".." &&
    !fromRoot.startsWith(".." + sep)
  ) {
    throw new Error(
      "The checkpoint store is inside this project. Set WORKCONTEXT_HOME to a per-user directory outside the project.",
    );
  }
  return store;
}
