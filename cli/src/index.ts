#!/usr/bin/env node

import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";
import { runWorkflow, workflowHelp } from "./workflow.js";
import {
  detectPackageManager,
  getCurrentPackageRoot,
  runPackageManager,
  type PackageManagerAction,
} from "./package-manager.js";
import { showFirstRunWelcome, showWelcome } from "./welcome.js";

const require = createRequire(import.meta.url);

const help =
  workflowHelp +
  "\nOther commands: welcome [--plain], update, upgrade, uninstall [--yes|-y], --version, --help\n";

function getPackageVersion(): string {
  const packageMetadata: unknown = require("../package.json");
  if (
    typeof packageMetadata !== "object" ||
    packageMetadata === null ||
    !("version" in packageMetadata) ||
    typeof packageMetadata.version !== "string"
  ) {
    throw new Error("The WorkContext version is missing from package.json.");
  }
  return packageMetadata.version;
}

function getInstalledPackageManager(action: PackageManagerAction) {
  const manager = detectPackageManager(getCurrentPackageRoot());
  if (!manager) {
    const instructions =
      action === "update"
        ? [
            "npm install --global @marowa-labs/workcontext@latest",
            "bun update --global --latest @marowa-labs/workcontext",
            "brew install https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb",
          ]
        : [
            "npm uninstall --global @marowa-labs/workcontext",
            "bun remove --global @marowa-labs/workcontext",
            "brew uninstall workcontext",
          ];
    throw new Error(
      `Could not identify a supported global installation. Manage this installation directly with your package manager (${instructions.join("; ")}).`,
    );
  }
  return manager;
}

async function update(args: string[]): Promise<void> {
  if (args.length > 0) {
    throw new Error("Usage: workcontext update");
  }

  const manager = getInstalledPackageManager("update");
  console.log(`Updating WorkContext via ${manager}...`);
  runPackageManager(manager, "update");
  console.log("WorkContext is up to date.");
}

async function askWelcomeChoice(): Promise<string> {
  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    return await new Promise<string>((resolve) => {
      prompt.once("close", () => resolve(""));
      prompt.question("Choose 1-3, or press Enter to exit: ", resolve);
    });
  } finally {
    prompt.close();
  }
}

async function confirmUninstall(): Promise<boolean> {
  if (!stdin.isTTY) {
    throw new Error(
      "Uninstall requires interactive confirmation. Re-run with `workcontext uninstall --yes` to confirm explicitly.",
    );
  }

  const prompt = createInterface({ input: stdin, output: stdout });
  try {
    const answer = await new Promise<string>((resolve) => {
      prompt.once("close", () => resolve(""));
      prompt.question(
        "This will uninstall WorkContext. Continue? [y/N] ",
        resolve,
      );
    });
    return /^(y|yes)$/i.test(answer.trim());
  } finally {
    prompt.close();
  }
}

async function uninstall(args: string[]): Promise<void> {
  if (
    args.length > 1 ||
    (args.length === 1 && !["--yes", "-y"].includes(args[0] ?? ""))
  ) {
    throw new Error("Usage: workcontext uninstall [--yes]");
  }

  const manager = getInstalledPackageManager("uninstall");
  const confirmed = args.length === 1 || (await confirmUninstall());
  if (!confirmed) {
    console.log("Uninstall cancelled.");
    return;
  }

  console.log(`Uninstalling WorkContext via ${manager}...`);
  runPackageManager(manager, "uninstall");
  console.log("WorkContext was uninstalled.");
}

async function main(args: string[]): Promise<void> {
  const [command, ...commandArgs] = args;

  if (!command) {
    const interactive = Boolean(stdin.isTTY && stdout.isTTY);
    await showWelcome(getPackageVersion());
    if (interactive) {
      const choice = (await askWelcomeChoice()).trim();
      if (choice === "1") {
        await runWorkflow("capture", []);
        return;
      }
      if (choice === "2") {
        await runWorkflow("resume", []);
        return;
      }
      if (choice === "3") {
        console.log(help);
        return;
      }
      if (!choice) return;
    }
    return;
  }

  if (command === "postinstall") {
    if (process.env.CI) return;
    await showWelcome(getPackageVersion(), { markShown: true, plain: true });
    return;
  }

  if (command === "welcome") {
    const plain = commandArgs.includes("--plain");
    await showWelcome(getPackageVersion(), {
      ...(plain ? { plain: true } : {}),
      markShown: false,
    });
    return;
  }

  if (command === "--help" || command === "-h" || command === "help") {
    console.log(help);
    return;
  }

  if (command === "--version" || command === "-v") {
    console.log(getPackageVersion());
    return;
  }

  if (await runWorkflow(command, commandArgs)) return;
  if (command === "update" || command === "upgrade") return update(commandArgs);
  if (command === "uninstall") return uninstall(commandArgs);
  throw new Error("Unknown command: " + command + "\n\n" + help);
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(
    "workcontext: " + (error instanceof Error ? error.message : String(error)),
  );
  process.exitCode = 1;
});
