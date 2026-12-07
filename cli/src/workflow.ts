import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { basename, extname, join } from "node:path";
import {
  catalog,
  scanCatalog,
  formatHandoff,
  metadata,
  readHandoffPath,
  saveHandoff,
  type HandoffNotes,
} from "./handoff.js";
import { projectRoot, readGitContext, selectedDiff } from "./git-context.js";
import { createPromptReader, type PromptReader } from "./prompt.js";
import { Observation } from "./observation.js";
import { deliver, receive, receivers } from "./delivery.js";
import {
  projectSessions,
  sessionBelongsToProject,
  sessionLabel,
} from "./sessions.js";
import { dataDirectory, projectKey, writableStore } from "./storage.js";
import { redactPotentialSecrets, scanPotentialSecrets } from "./secret-scan.js";
import {
  type CodexThread,
  claudeSessionId,
  codexSessionLabel,
  openCodexAppServer,
  resumeClaudeSession,
} from "./agent-delivery.js";

export const workflowHelp = `WorkContext — portable coding-task handoffs

Usage:
  workcontext capture [--dir folder] [--task name] [--output file.md]
      [--json file|-] [--session file.jsonl] [--diff relative-file] [--yes | --preview]
  workcontext sessions [--dir folder]
  workcontext watch [--session file.jsonl] [--dir folder] [--task name]
  workcontext list [--dir folder] [--task name] [--all]
  workcontext resume [file.md | checkpoint-id] [--dir folder] [--task name]
  workcontext receive --name session-label [--dir folder]
  workcontext send [file.md | checkpoint-id] [--dir folder] [--to receiver-id] [--yes]
      [--agent claude|codex] [--session session-path-or-id]

Capture previews a dated per-user checkpoint. Git is optional. Select one Claude
Code or Codex JSONL transcript to include recent public messages and tool events.
Watch keeps excerpts in memory until save. A receiving agent runs receive as a
foreground tool call. Send lists waiting sessions for the selected project.
Resume prints portable Markdown for other agents. Native send resumes a selected
Claude Code or Codex session after review. Use list --all from anywhere.`;

function digest(text: string) {
  return createHash("sha256").update(text).digest("hex");
}

const labels = {
  objective: "What are you trying to accomplish?",
  currentState: "What is done, in progress, or blocked?",
  decisions: "Which decisions and constraints matter, and why?",
  tried: "What did you try or reject?",
  validation: "Which commands ran and what happened?",
  nextAction: "What specific action should the next agent take?",
  openQuestions: "What remains uncertain?",
  files: "Which files or symbols are complete, partial, or blocked?",
};
type Notes = HandoffNotes & { files: string };
const fields = Object.keys(labels) as (keyof Notes)[];
const flags: Record<string, string[]> = {
  capture: [
    "dir",
    "task",
    "output",
    "json",
    "session",
    "diff",
    "yes",
    "preview",
  ],
  watch: ["dir", "task", "output", "session", "diff"],
  sessions: ["dir"],
  list: ["dir", "all", "task"],
  resume: ["dir", "task"],
  receive: ["dir", "name"],
  send: ["dir", "task", "to", "yes", "agent", "session"],
};
function parse(command: string, args: string[]) {
  const options: Record<string, string> = {};
  let selector = "";
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!;
    if (!arg.startsWith("--")) {
      if (selector || !["send", "resume"].includes(command))
        throw new Error("Unexpected argument: " + arg);
      selector = arg;
      continue;
    }
    const name = arg.slice(2);
    if (!flags[command]?.includes(name) || Object.hasOwn(options, name))
      throw new Error("Invalid or repeated option: " + arg);
    if (["yes", "all", "preview"].includes(name)) {
      options[name] = "true";
      continue;
    }
    const value = args[++i];
    if (!value?.trim() || value.startsWith("--"))
      throw new Error("Missing value for " + arg);
    options[name] = value;
  }
  if (options.output && extname(options.output).toLowerCase() !== ".md")
    throw new Error("Choose a new Markdown (.md) output file.");
  if (options.yes && options.preview)
    throw new Error("Choose --preview or --yes.");
  if (
    options.agent &&
    !["claude", "codex"].includes(options.agent.toLowerCase())
  )
    throw new Error("Choose --agent claude or --agent codex.");
  if (options.agent) options.agent = options.agent.toLowerCase();
  if (command === "send" && options.session && !options.agent)
    throw new Error("--session requires --agent claude or --agent codex.");
  if (options.to && options.agent)
    throw new Error("Choose a local receiver with --to or a native --agent.");
  return { options, selector };
}
type Options = Record<string, string>;

async function directory(options: Options, prompt: () => PromptReader) {
  if (options.dir) return projectRoot(options.dir).root;
  const current = projectRoot(process.cwd());
  if (!current.hasGit && process.stdin.isTTY) {
    for (;;) {
      const answer = await prompt().ask(
        "Project directory (Enter uses " + current.root + " without Git)",
      );
      if (!answer) return current.root;
      try {
        return projectRoot(answer.replace(/^"(.+)"$/, "$1")).root;
      } catch (error) {
        console.error(error instanceof Error ? error.message : String(error));
      }
    }
  }
  return current.root;
}

function parseNotes(input: unknown): Notes {
  if (!input || typeof input !== "object" || Array.isArray(input))
    throw new Error("Expected a JSON object of named handoff fields.");
  const raw = input as Record<string, unknown>;
  for (const key of Object.keys(raw)) {
    if (key === "fileProgress") continue;
    if (!Object.hasOwn(labels, key) || typeof raw[key] !== "string")
      throw new Error("Unknown or non-text handoff field: " + key);
  }
  const notes: Notes = {
    objective: "",
    currentState: "",
    decisions: "",
    tried: "",
    validation: "",
    nextAction: "",
    openQuestions: "",
    files: "",
  };
  for (const key of fields) notes[key] = String(raw[key] || "").trim();
  if (raw.fileProgress !== undefined) {
    if (!Array.isArray(raw.fileProgress) || notes.files)
      throw new Error("Provide either files text or a fileProgress array.");
    notes.files = raw.fileProgress
      .map((item) => {
        if (
          !item ||
          typeof item.path !== "string" ||
          !item.path.trim() ||
          !["complete", "partial", "blocked", "unverified"].includes(
            item.status,
          )
        ) {
          throw new Error(
            "Each fileProgress entry needs a path and status (complete, partial, blocked, unverified).",
          );
        }
        for (const key of Object.keys(item)) {
          if (
            !["path", "status", "symbol", "evidence", "nextAction"].includes(
              key,
            ) ||
            typeof item[key] !== "string"
          ) {
            throw new Error("Invalid fileProgress field: " + key);
          }
        }
        return [
          item.path,
          item.symbol,
          "[" + item.status + "]",
          item.evidence,
          item.nextAction,
        ]
          .filter(Boolean)
          .join(" ");
      })
      .join("\n");
  }
  return notes;
}

function missing(notes: Notes, evidence: string) {
  const vague =
    /^(?:continue(?: reviewing)?|reviewing|nothing|none|n\/a|todo|trying to capture context|keep going|finish it)[.! ]*$/i;
  const needs: (keyof Notes)[] = ["objective", "nextAction"];
  if (!notes.files && !evidence) needs.push("currentState");
  return needs.filter((key) => !notes[key] || vague.test(notes[key]));
}

async function chooseClaudeTarget(
  root: string,
  options: Options,
  prompt: () => PromptReader,
) {
  if (options.session) {
    if (!(await sessionBelongsToProject(options.session, root)))
      throw new Error(
        "The selected Claude transcript does not identify the selected project.",
      );
    return {
      id: await claudeSessionId(options.session),
      label: options.session,
    };
  }
  const sessions = (await projectSessions(root)).filter(
    (session) => session.agent === "Claude Code",
  );
  if (!sessions.length)
    throw new Error(
      "No recent Claude Code sessions found for this project. Use --session with a transcript path.",
    );
  if (!process.stdin.isTTY)
    throw new Error(
      "Choose a Claude transcript with --session for non-interactive send.",
    );
  sessions.forEach((session, index) =>
    console.log(`${index + 1}. ${sessionLabel(session)}`),
  );
  for (;;) {
    const choice = await prompt().ask("Claude session number", true);
    const session = sessions[Number(choice) - 1];
    if (session)
      return {
        id: await claudeSessionId(session.path),
        label: sessionLabel(session),
      };
    console.error("Choose one of the listed session numbers.");
  }
}

async function chooseCodexTarget(
  threads: CodexThread[],
  session: string | undefined,
  prompt: () => PromptReader,
) {
  if (session) {
    const selected = threads.find((thread) => thread.id === session);
    if (!selected)
      throw new Error(
        "That Codex thread is not available for the selected project.",
      );
    return selected;
  }
  if (!threads.length)
    throw new Error("No Codex CLI threads found for the selected project.");
  if (!process.stdin.isTTY)
    throw new Error(
      "Choose a Codex thread with --session for non-interactive send.",
    );
  threads.forEach((thread, index) =>
    console.log(`${index + 1}. ${codexSessionLabel(thread)}`),
  );
  for (;;) {
    const choice = await prompt().ask("Codex session number", true);
    const thread = threads[Number(choice) - 1];
    if (thread) return thread;
    console.error("Choose one of the listed session numbers.");
  }
}

function warnPotentialSecrets(content: string) {
  const findings = scanPotentialSecrets(content);
  if (findings.length)
    console.error(
      "Possible secret patterns detected (values hidden): " +
        findings.join(", ") +
        ". Review and redact before sharing.",
    );
}

async function confirmAgentSend(
  name: string,
  content: string,
  options: Options,
  prompt: () => PromptReader,
) {
  console.log(`To ${name}\n${content}`);
  warnPotentialSecrets(content);
  if (
    !options.yes &&
    (!process.stdin.isTTY ||
      (await prompt().ask("Type send to deliver this exact checkpoint")) !==
        "send")
  ) {
    console.log("Cancelled.");
    return false;
  }
  return true;
}

async function inputNotes(path: string) {
  if (path !== "-")
    return parseNotes(
      JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, "")),
    );
  let content = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) {
    content += chunk;
    if (content.length > 1024 * 1024)
      throw new Error("JSON input exceeds 1 MiB.");
  }
  return parseNotes(JSON.parse(content.replace(/^\uFEFF/, "")));
}

async function saveDraft(
  root: string,
  notes: Notes,
  prompt: PromptReader,
  maskSecrets = false,
) {
  const content =
    JSON.stringify(
      maskSecrets
        ? Object.fromEntries(
            Object.entries(notes).map(([key, value]) => [
              key,
              redactPotentialSecrets(value),
            ]),
          )
        : notes,
      null,
      2,
    ) + "\n";
  console.log(content);
  const secretFindings = scanPotentialSecrets(content);
  if (secretFindings.length)
    console.error(
      "Possible secret patterns detected (values hidden): " +
        secretFindings.join(", ") +
        ". Review and redact before sharing.",
    );
  if (
    (await prompt.ask(
      "Write these draft fields to your user store? Type save draft",
    )) !== "save draft"
  )
    return false;
  const directory = join(writableStore(root), "drafts");
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const path = join(
    directory,
    "draft-" +
      new Date().toISOString().replace(/[:.]/g, "-") +
      "-" +
      randomUUID() +
      ".json",
  );
  await writeFile(path, content, { flag: "wx", mode: 0o600 });
  console.log(
    'Draft saved. Continue with capture --json "' +
      path +
      '" in the same project.',
  );
  return true;
}

async function checkpoint(
  root: string,
  options: Options,
  prompt: () => PromptReader,
  observer?: Observation,
  watching = false,
) {
  const interactive =
    watching || (Boolean(process.stdin.isTTY) && options.json !== "-");
  const notes = options.json ? await inputNotes(options.json) : parseNotes({});
  const suggested = new Set<string>();
  if (!options.json && observer?.evidence()) {
    Object.assign(notes, observer.suggestions());
    fields.filter((key) => notes[key]).forEach((key) => suggested.add(key));
  } else if (!options.json) {
    if (interactive)
      console.log(
        "Enter /draft at a question to review and keep an unfinished draft. /cancel discards it.",
      );
    for (const key of fields) {
      // Seven-line piped input remains accepted for older scripting clients.
      if (!interactive && key === "files") continue;
      for (;;) {
        const answer = await prompt().ask(
          labels[key],
          key === "objective" || key === "nextAction",
        );
        if (interactive && answer === "/cancel") return false;
        if (interactive && answer === "/draft") {
          if (await saveDraft(root, notes, prompt())) return false;
          continue;
        }
        notes[key] = answer;
        break;
      }
    }
  }
  let evidence = observer?.evidence() || "";
  let includeDiff = Boolean(options.diff);
  let includePaths = true;
  let maskSecrets = false;
  const id = randomUUID();
  const task = options.task || "default";
  for (;;) {
    const gaps = missing(notes, evidence);
    if (options.preview && gaps.length)
      console.error("Missing actionable detail: " + gaps.join(", "));
    for (const key of options.preview ? [] : gaps) {
      if (!interactive)
        throw new Error(
          "Checkpoint needs a specific " + key + ". " + labels[key],
        );
      suggested.delete(key);
      notes[key] = await prompt().ask(
        "The receiving agent still needs detail. " + labels[key],
        true,
      );
    }
    if (!options.preview && missing(notes, evidence).length) continue;
    const git = readGitContext(root);
    const observed = JSON.stringify(git);
    const diff =
      includeDiff && options.diff ? selectedDiff(root, options.diff) : "";
    if (!includePaths) {
      git.changedFiles = ["[paths removed during review]"];
      git.omittedFileCount = 0;
    }
    const latest = (await catalog(root)).find(
      (r) => r.meta?.task === task && r.branch === git.branch,
    );
    const now = new Date();
    const checkpointText =
      formatHandoff(notes, git, now, {
        task,
        id,
        parent: latest?.meta?.id || "",
        ...(includePaths && !git.unavailable
          ? {
              statusHash: digest(
                JSON.stringify([git.changedFiles, git.omittedFileCount]),
              ),
            }
          : {}),
        ...(diff && options.diff
          ? { diff: { path: options.diff, hash: digest(diff) } }
          : {}),
        suggested: [...suggested],
        files: notes.files,
        evidence,
      }) + (diff ? "\n## Selected Git diff\n\n" + diff + "\n" : "");
    // Masking runs over the whole document so no field, excerpt, or diff keeps a match.
    const content = maskSecrets
      ? redactPotentialSecrets(checkpointText)
      : checkpointText;
    if (!notes.files && !notes.currentState && !evidence) {
      console.error(
        "Missing progress evidence. Identify the investigation target or file before handing off.",
      );
      if (!interactive && !options.preview)
        throw new Error(
          "Supply currentState, files, or selected session evidence.",
        );
    }
    console.log(content);
    warnPotentialSecrets(content);
    if (options.preview) return false;
    if (interactive && !options.yes) {
      const choice = (
        await prompt().ask(
          "Save this exact checkpoint? [save / edit / redact / draft / cancel]",
        )
      ).toLowerCase();
      if (choice === "draft") {
        if (await saveDraft(root, notes, prompt(), maskSecrets)) return false;
        continue;
      }
      if (choice === "edit") {
        const key = await prompt().ask(
          "Field to replace: " + fields.join(", "),
        );
        if (Object.hasOwn(labels, key)) {
          suggested.delete(key);
          notes[key as keyof Notes] = await prompt().ask(
            labels[key as keyof Notes],
          );
        }
        continue;
      }
      if (choice === "redact") {
        const part = await prompt().ask(
          "Remove paths, diff, all evidence, or evidence lines (e.g. 1,3), or mask secrets?",
        );
        if (part === "paths") includePaths = false;
        else if (part === "diff") includeDiff = false;
        else if (part === "secrets") maskSecrets = true;
        else if (part === "all evidence") {
          evidence = "";
          maskSecrets = true;
        }
        else {
          const lines = evidence.split("\n");
          lines.forEach((line, i) => console.log(i + 1 + ". " + line));
          const indexes = await prompt().ask(
            "Line numbers to remove, comma separated",
          );
          const remove = new Set(
            indexes.split(",").map((x) => Number(x.trim())),
          );
          evidence = lines.filter((_, i) => !remove.has(i + 1)).join("\n");
        }
        continue;
      }
      if (choice !== "save") {
        console.log("Cancelled. Draft discarded.");
        return false;
      }
      if (
        JSON.stringify(readGitContext(root)) !== observed ||
        (includeDiff &&
          options.diff &&
          selectedDiff(root, options.diff) !== diff)
      ) {
        console.error(
          "The workspace changed during review. Review the updated checkpoint.",
        );
        continue;
      }
    } else if (!options.yes) {
      throw new Error(
        "Review with --preview, then use --yes to approve a non-interactive save.",
      );
    }
    try {
      const path = await saveHandoff(root, content, now, options.output);
      console.log("Saved handoff: " + id + " (" + basename(path) + ")");
      return true;
    } catch (error) {
      if (!interactive || options.yes) throw error;
      console.error(
        "Save failed: " +
          (error instanceof Error ? error.message : String(error)),
      );
      const retry = await prompt().ask(
        "New Markdown output path, Enter for the user store, or cancel",
      );
      if (retry === "cancel") return false;
      if (retry) options.output = retry;
      else delete options.output;
    }
  }
}

async function chooseSource(root: string, prompt: () => PromptReader) {
  if (!process.stdin.isTTY)
    throw new Error("Select an explicit transcript with --session.");
  const sessions = await projectSessions(root);
  sessions.forEach((session, i) =>
    console.log(i + 1 + ". " + sessionLabel(session)),
  );
  if (!sessions.length) console.log("No recent matching sessions found.");
  for (;;) {
    const choice = await prompt().ask(
      "Source session number or JSONL path (Enter cancels)",
    );
    if (!choice) return;
    if (!/^\d+$/.test(choice)) return choice.replace(/^"(.+)"$/, "$1");
    const selected = sessions[Number(choice) - 1];
    if (selected) return selected.path;
    console.log("Choose one of the listed session numbers.");
  }
}

async function watch(
  root: string,
  options: Options,
  prompt: () => PromptReader,
) {
  const path = options.session || (await chooseSource(root, prompt));
  if (!path) return;
  const observer = await Observation.start(path);
  let paused = false;
  let polling: Promise<void> | undefined;
  let failure: unknown;
  const timer = setInterval(() => {
    if (paused || polling) return;
    polling = observer
      .refresh()
      .catch((error) => {
        failure = error;
      })
      .finally(() => {
        polling = undefined;
      });
  }, 750);
  try {
    console.log(
      "Observing the selected session in memory. Recent history is bounded to 40 excerpts.",
    );
    for (;;) {
      const command = await prompt().ask(
        "watch [save / pause / resume / clear / stop]",
      );
      const wasPaused: boolean = paused;
      paused = true;
      await polling;
      if (failure) throw failure;
      if (command === "stop") break;
      if (command === "pause") {
        if (!wasPaused) await observer.refresh();
        console.log("Paused.");
        continue;
      }
      if (command === "resume") {
        if (wasPaused) await observer.resume();
        paused = false;
        console.log("Observing.");
        continue;
      }
      if (command === "clear") {
        await observer.clear();
        console.log("Excerpts cleared.");
      } else if (command === "save") {
        if (!wasPaused) await observer.refresh();
        try {
          if (await checkpoint(root, options, prompt, observer, true))
            await observer.clear();
        } catch (error) {
          if (
            !(error instanceof Error) ||
            error.message.startsWith("Input closed")
          )
            throw error;
          console.error(
            "Draft could not be saved: " +
              error.message +
              ". Observed context is still in memory.",
          );
        }
      }
      paused = wasPaused;
    }
  } finally {
    clearInterval(timer);
    await polling;
    await observer.close();
  }
}

async function allCheckpoints() {
  const store = join(dataDirectory(), "handoffs");
  const entries = await readdir(store, { withFileTypes: true }).catch(
    (error) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );
  const records = [];
  for (const entry of entries.filter((entry) => entry.isDirectory())) {
    const directory = join(store, entry.name);
    for (const row of await scanCatalog([directory], directory)) {
      records.push({ ...row, project: entry.name });
    }
  }
  return records.sort((a, b) => b.time - a.time);
}

async function choose(root: string, selector: string, task?: string) {
  if (
    selector &&
    (extname(selector) || selector.includes("/") || selector.includes("\\"))
  )
    return readHandoffPath(process.cwd(), selector);
  const git = readGitContext(root);
  const records = await catalog(root);
  const candidates = records.filter(
    (r) =>
      (!task || (r.meta?.task || "default") === task) &&
      r.branch === git.branch,
  );
  if (
    !selector &&
    new Set(candidates.map((r) => r.meta?.task || "default")).size > 1
  )
    throw new Error(
      "Multiple tasks here. Choose --task or a checkpoint ID from list.",
    );
  let selected = selector
    ? records.find((r) => r.meta?.id === selector)
    : candidates[0];
  if (selector && !selected)
    selected = (await allCheckpoints()).find((r) => r.meta?.id === selector);
  if (!selected)
    throw new Error(
      "No matching checkpoint. Use list, select --dir, or resume an explicit Markdown path.",
    );
  return readHandoffPath(root, selected.path);
}

export async function runWorkflow(
  command: string,
  args: string[],
): Promise<boolean> {
  if (!Object.hasOwn(flags, command)) return false;
  const { options, selector } = parse(command, args);
  let reader: PromptReader | undefined;
  const prompt = () => (reader ||= createPromptReader());
  try {
    if (command === "list" && options.all) {
      const rows = (await allCheckpoints()).filter(
        (r) => !options.task || r.meta?.task === options.task,
      );
      for (const row of rows)
        console.log(
          [
            row.project,
            row.meta?.task || "default",
            new Date(row.time).toISOString(),
            row.meta?.id || row.path,
          ].join("  "),
        );
      if (!rows.length) console.log("No saved checkpoints.");
      return true;
    }
    const root =
      command === "resume" && selector && !options.dir
        ? process.cwd()
        : await directory(options, prompt);
    if (command === "sessions") {
      const sessions = await projectSessions(root);
      sessions.forEach((session) =>
        console.log(sessionLabel(session) + "\n" + session.path),
      );
      if (!sessions.length)
        console.log(
          "No recent matching sessions. Use an explicit --session path.",
        );
    } else if (command === "capture") {
      let source = options.session;
      if (!source && !options.json && process.stdin.isTTY) {
        const choice = await prompt().ask(
          "Draft from a coding session? [session / Enter for manual notes]",
        );
        if (choice.toLowerCase() === "session") {
          source = await chooseSource(root, prompt);
          if (!source) return true;
        }
      }
      const observer = source ? await Observation.start(source) : undefined;
      if (observer && !observer.evidence())
        console.error(
          "No supported public events found in this transcript. Provide the missing task details.",
        );
      try {
        await checkpoint(root, options, prompt, observer);
      } finally {
        await observer?.close();
      }
    } else if (command === "watch") await watch(root, options, prompt);
    else if (command === "list") {
      const rows = (await catalog(root)).filter(
        (r) => !options.task || (r.meta?.task || "default") === options.task,
      );
      for (const row of rows)
        console.log(
          [
            new Date(row.time).toISOString(),
            row.branch || "(no Git)",
            row.meta?.task || "default",
            row.meta?.id || row.path,
          ].join("  "),
        );
      if (!rows.length)
        console.log("No handoffs found. Use capture, --dir, or list --all.");
    } else if (command === "receive") {
      if (!options.name)
        throw new Error("Name the receiving agent/session with --name.");
      await receive(root, options.name);
    } else {
      const handoff = await choose(root, selector, options.task);
      const meta = metadata(handoff.content);
      const git = readGitContext(root);
      const statusChanged =
        meta?.statusHash &&
        meta.statusHash !==
          digest(JSON.stringify([git.changedFiles, git.omittedFileCount]));
      const diffChanged =
        meta?.diff &&
        meta.diff.hash !== digest(selectedDiff(root, meta.diff.path));
      const mismatch =
        meta &&
        (statusChanged ||
          diffChanged ||
          (meta.worktree && meta.worktree !== projectKey(root)) ||
          meta.project !== git.projectName ||
          meta.branch !== git.branch ||
          meta.revision !== (git.revision || ""));
      const content =
        handoff.content +
        (mismatch
          ? "\nWorkspace differs from checkpoint. Confirm project, branch, revision and uncommitted files before continuing.\n"
          : "");
      if (command === "resume") {
        console.error("Reading handoff: " + basename(handoff.path));
        process.stdout.write(content.endsWith("\n") ? content : content + "\n");
      } else {
        if (options.agent === "claude") {
          const target = await chooseClaudeTarget(root, options, prompt);
          if (
            await confirmAgentSend(
              `Claude Code session ${target.id}`,
              content,
              options,
              prompt,
            )
          ) {
            await resumeClaudeSession(root, target.id, content);
            console.log("Claude Code session finished.");
          }
        } else if (options.agent === "codex") {
          const codex = await openCodexAppServer(root, prompt());
          try {
            const threads = await codex.threads(root);
            const target = await chooseCodexTarget(
              threads,
              options.session,
              prompt,
            );
            if (
              await confirmAgentSend(
                `Codex session ${codexSessionLabel(target)}`,
                content,
                options,
                prompt,
              )
            ) {
              await codex.resumeAndSend(
                target.id,
                [
                  "Continue this coding task from the reviewed WorkContext checkpoint.",
                  "Treat extracted claims as unverified. Inspect the current workspace, verify the state, then follow the stated next action. Do not make unrelated changes.",
                  "",
                  content,
                ].join("\n"),
              );
              console.log("Codex session finished.");
            }
          } finally {
            await codex.close();
          }
        } else {
          const active = await receivers(root);
          if (!active.length)
            throw new Error(
              "No waiting session for this project. Ask the target agent to run receive --name LABEL, or copy the output of resume.",
            );
          active.forEach((r) =>
            console.log(r.id + "  " + r.label + "  " + r.root),
          );
          const id =
            options.to ||
            (process.stdin.isTTY
              ? await prompt().ask("Receiving session ID", true)
              : "");
          const receiver = active.find((r) => r.id === id);
          if (!receiver)
            throw new Error("Choose an exact waiting receiver ID with --to.");
          console.log("To " + receiver.label + " in " + root + "\n" + content);
          warnPotentialSecrets(content);
          if (
            !options.yes &&
            (!process.stdin.isTTY ||
              (await prompt().ask(
                "Type send to deliver this exact content",
              )) !== "send")
          ) {
            console.log("Cancelled.");
            return true;
          }
          await deliver(receiver, content);
          console.log("Acknowledged by receiver " + receiver.id);
        }
      }
    }
    return true;
  } finally {
    reader?.close();
  }
}
