import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export type PackageManager = "npm" | "bun" | "brew";
export type PackageManagerAction = "update" | "uninstall";

interface PackageManagerCommand {
  executable: string;
  args: string[];
}

interface InstallLocations {
  npmGlobalRoot?: string;
  bunGlobalRoot?: string;
}

const packageName = "@marowa-labs/workcontext";
const homebrewFormulaUrl =
  "https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb";

const commands: Record<
  PackageManager,
  Record<PackageManagerAction, PackageManagerCommand>
> = {
  npm: {
    update: {
      executable: "npm",
      args: ["install", "--global", `${packageName}@latest`],
    },
    uninstall: {
      executable: "npm",
      args: ["uninstall", "--global", packageName],
    },
  },
  bun: {
    update: {
      executable: "bun",
      args: ["update", "--global", "--latest", packageName],
    },
    uninstall: {
      executable: "bun",
      args: ["remove", "--global", packageName],
    },
  },
  brew: {
    update: {
      executable: "brew",
      args: ["reinstall", homebrewFormulaUrl],
    },
    uninstall: {
      executable: "brew",
      args: ["uninstall", "workcontext"],
    },
  },
};

function isPathWithin(candidate: string, root: string): boolean {
  const relativePath = relative(resolve(root), resolve(candidate));
  return (
    relativePath === "" ||
    (relativePath !== ".." &&
      !relativePath.startsWith(`..${sep}`) &&
      !isAbsolute(relativePath))
  );
}

function isHomebrewInstall(packageRoot: string): boolean {
  const pathParts = resolve(packageRoot).toLowerCase().split(/[\\/]+/);
  return pathParts.some(
    (part, index) => part === "cellar" && pathParts[index + 1] === "workcontext",
  );
}

function isInstalledPackagePath(packageRoot: string): boolean {
  return resolve(packageRoot)
    .replace(/\\/g, "/")
    .toLowerCase()
    .includes("/node_modules/@marowa-labs/workcontext");
}

export function detectPackageManagerFromPaths(
  packageRoot: string,
  locations: InstallLocations,
): PackageManager | null {
  if (isHomebrewInstall(packageRoot)) {
    return "brew";
  }
  if (
    locations.bunGlobalRoot &&
    isPathWithin(packageRoot, locations.bunGlobalRoot)
  ) {
    return "bun";
  }
  if (
    locations.npmGlobalRoot &&
    isPathWithin(packageRoot, locations.npmGlobalRoot)
  ) {
    return "npm";
  }
  return null;
}

export function getCurrentPackageRoot(): string {
  return realpathSync(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
}

function getNpmGlobalRoot(): string | undefined {
  const args = ["root", "--global"];
  const result =
    process.platform === "win32"
      ? spawnSync(
          process.env.ComSpec ?? "cmd.exe",
          ["/d", "/s", "/c", "npm", ...args],
          {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
          },
        )
      : spawnSync("npm", args, {
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
        });

  if (result.error || result.status !== 0) {
    return undefined;
  }

  return result.stdout.trim() || undefined;
}

export function detectPackageManager(packageRoot: string): PackageManager | null {
  const installedRoot = realpathSync(packageRoot);
  if (isHomebrewInstall(installedRoot)) {
    return "brew";
  }
  if (!isInstalledPackagePath(installedRoot)) {
    return null;
  }

  const bunInstallRoot = process.env.BUN_INSTALL || join(homedir(), ".bun");
  const bunGlobalRoot = join(
    bunInstallRoot,
    "install",
    "global",
    "node_modules",
  );
  const bunManager = detectPackageManagerFromPaths(installedRoot, {
    bunGlobalRoot,
  });
  if (bunManager) {
    return bunManager;
  }

  const npmGlobalRoot = getNpmGlobalRoot();
  return npmGlobalRoot
    ? detectPackageManagerFromPaths(installedRoot, { npmGlobalRoot })
    : null;
}

export function getPackageManagerCommand(
  manager: PackageManager,
  action: PackageManagerAction,
): PackageManagerCommand {
  return commands[manager][action];
}

export function runPackageManager(
  manager: PackageManager,
  action: PackageManagerAction,
): void {
  const command = getPackageManagerCommand(manager, action);
  const result =
    process.platform === "win32" && command.executable === "npm"
      ? spawnSync(
          process.env.ComSpec ?? "cmd.exe",
          ["/d", "/s", "/c", command.executable, ...command.args],
          { stdio: "inherit" },
        )
      : spawnSync(command.executable, command.args, { stdio: "inherit" });

  if (result.error) {
    throw new Error(`Could not start ${command.executable}: ${result.error.message}`);
  }
  if (result.status !== 0) {
    const outcome =
      result.status === null
        ? `signal ${result.signal ?? "unknown"}`
        : `exit code ${result.status}`;
    throw new Error(
      `${command.executable} ${command.args.join(" ")} failed with ${outcome}.`,
    );
  }
}
