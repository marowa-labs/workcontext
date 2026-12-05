#!/usr/bin/env node

import { createRequire } from "node:module";
import { createInterface } from "node:readline";
import { stdin, stdout } from "node:process";
import { extname } from "node:path";
import { readGitContext } from "./git-context.js";
import {
  detectPackageManager,
  getCurrentPackageRoot,
  runPackageManager,
  type PackageManagerAction,
} from "./package-manager.js";
import {
  formatHandoff,
  listHandoffs,
  readHandoffPath,
  readLatestHandoff,
  saveHandoff,
  type HandoffNotes,
} from "./handoff.js";
import { showFirstRunWelcome } from "./welcome.js";

const require = createRequire(import.meta.url);

const help = `WorkContext — portable coding-task handoffs

Usage:
  workcontext
  workcontext capture [--output <path.md>]
  workcontext list
  workcontext resume [path.md]
  workcontext update
  workcontext upgrade
  workcontext uninstall [--yes|-y]
  workcontext help
  workcontext --help
  workcontext -h
  workcontext --version
  workcontext -v

Commands:
  (no command) Show the one-time welcome on first launch, then show this help.
  capture   Create a human-reviewed Markdown handoff in the current Git repo.
  list      List handoffs saved in the current Git repo.
  resume    Print the latest handoff, or a handoff at the given path.
  update    Update WorkContext with the package manager used to install it.
  upgrade   Alias for update.
  uninstall Remove WorkContext after interactive confirmation.

Capture records Git branch and changed-path status. Git may inspect working
files to compute status; WorkContext does not include their contents in a
handoff. It does not capture agent conversations or send data anywhere. Resume
prints Markdown to stdout so you can review it or paste it into another agent.
Use --yes (or -y) with uninstall to skip confirmation in scripts.
`;

function parseOutputPath(args: string[]): string | undefined {
  let outputPath: string | undefined;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument !== "--output") {
      throw new Error(`Unknown capture option: ${argument}`);
    }
    if (outputPath) {
      throw new Error("Use --output only once.");
    }
    const value = args[index + 1];
    if (!value || value.startsWith("--")) {
      throw new Error("--output requires a Markdown file path.");
    }
    if (extname(value).toLowerCase() !== ".md") {
      throw new Error("Handoff output must use the .md extension.");
    }
    outputPath = value;
    index += 1;
  }

  return outputPath;
}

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

interface PromptReader {
  ask(label: string, required?: boolean): Promise<string>;
  close(): void;
}

function createPromptReader(): PromptReader {
  const prompt = createInterface({ input: stdin, output: stdout, crlfDelay: Infinity });
  const bufferedLines: string[] = [];
  const waitingReaders: Array<{
    resolve: (line: string) => void;
    reject: (error: Error) => void;
  }> = [];
  let isClosed = false;

  prompt.on("line", (line) => {
    const waitingReader = waitingReaders.shift();
    if (waitingReader) {
      waitingReader.resolve(line);
    } else {
      bufferedLines.push(line);
    }
  });
  prompt.on("close", () => {
    isClosed = true;
    for (const waitingReader of waitingReaders.splice(0)) {
      waitingReader.reject(
        new Error("Input closed before the handoff questions were complete."),
      );
    }
  });

  return {
    async ask(label, required = false) {
      for (;;) {
        stdout.write(`${label}${required ? " (required)" : " (optional)"}\n> `);
        const answer = await new Promise<string>((resolve, reject) => {
          const bufferedLine = bufferedLines.shift();
          if (bufferedLine !== undefined) {
            resolve(bufferedLine);
          } else if (isClosed) {
            reject(
              new Error("Input closed before the handoff questions were complete."),
            );
          } else {
            waitingReaders.push({ resolve, reject });
          }
        });
        const trimmedAnswer = answer.trim();
        if (trimmedAnswer || !required) {
          return trimmedAnswer;
        }
        console.error("Please provide a short answer, or press Ctrl+C to cancel.");
      }
    },
    close() {
      prompt.close();
    },
  };
}

async function capture(args: string[]): Promise<void> {
  const outputPath = parseOutputPath(args);
  const git = readGitContext(process.cwd());
  const prompt = createPromptReader();
  let notes: HandoffNotes;

  try {
    console.log(`\nProject: ${git.projectName} · Branch: ${git.branch}`);
    console.log("Enter a concise checkpoint. Optional answers can be left blank.\n");
    notes = {
      objective: await prompt.ask("What are you trying to accomplish?", true),
      currentState: await prompt.ask("What is done or in progress?"),
      decisions: await prompt.ask(
        "What decisions or constraints should carry forward?",
      ),
      tried: await prompt.ask("What have you tried, or ruled out?"),
      validation: await prompt.ask("What did you run, and what was the result?"),
      nextAction: await prompt.ask("What is the next concrete action?", true),
      openQuestions: await prompt.ask("What remains uncertain?"),
    };
  } finally {
    prompt.close();
  }

  const capturedAt = new Date();
  const content = formatHandoff(notes, git, capturedAt);
  const destination = await saveHandoff(
    git.repositoryRoot,
    content,
    capturedAt,
    outputPath,
  );

  console.log(`\nSaved handoff: ${destination}`);
  console.log("Review the file before sharing it with another agent.");
}

async function list(repositoryRoot: string): Promise<void> {
  const handoffs = await listHandoffs(repositoryRoot);
  if (handoffs.length === 0) {
    console.log("No handoffs found. Run `workcontext capture` to create one.");
    return;
  }

  console.log("Handoffs (newest first):");
  for (const [index, path] of handoffs.entries()) {
    console.log(`${index === 0 ? "* " : "  "}${path}`);
  }
}

async function resume(cwd: string, repositoryRoot: string, args: string[]): Promise<void> {
  if (args.length > 1) {
    throw new Error("Usage: workcontext resume [path.md]");
  }

  const handoff = args[0]
    ? await readHandoffPath(cwd, args[0])
    : await readLatestHandoff(repositoryRoot);

  if (!handoff) {
    throw new Error("No handoffs found. Run `workcontext capture` first.");
  }

  process.stderr.write(`Reading handoff: ${handoff.path}\n`);
  process.stdout.write(handoff.content);
  if (!handoff.content.endsWith("\n")) {
    process.stdout.write("\n");
  }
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
    await showFirstRunWelcome(getPackageVersion());
    console.log(help);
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

  if (command === "capture") {
    await capture(commandArgs);
    return;
  }
  if (command === "list") {
    if (commandArgs.length > 0) {
      throw new Error("Usage: workcontext list");
    }
    await list(readGitContext(process.cwd()).repositoryRoot);
    return;
  }
  if (command === "resume") {
    if (commandArgs.length > 1) {
      throw new Error("Usage: workcontext resume [path.md]");
    }
    if (commandArgs.length === 1) {
      await resume(process.cwd(), process.cwd(), commandArgs);
      return;
    }
    await resume(
      process.cwd(),
      readGitContext(process.cwd()).repositoryRoot,
      commandArgs,
    );
    return;
  }
  if (command === "update" || command === "upgrade") {
    await update(commandArgs);
    return;
  }
  if (command === "uninstall") {
    await uninstall(commandArgs);
    return;
  }

  throw new Error(`Unknown command: ${command}\n\n${help}`);
}

main(process.argv.slice(2)).catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`workcontext: ${message}`);
  process.exitCode = 1;
});
