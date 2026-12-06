import { open } from "node:fs/promises";
import type { FileHandle } from "node:fs/promises";

type Event = { kind: "User" | "Agent" | "Tool" | "Result"; text: string };

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

export function sessionEvents(line: string): Event[] {
  let input;
  try {
    input = record(JSON.parse(line));
  } catch {
    return [];
  }
  // Use public conversation and tool fields only. Ignore reasoning and system messages.
  const message = record(
    input.type === "response_item" || input.type === "event_msg"
      ? input.payload
      : input.message,
  );
  const events: Event[] = [];
  function add(kind: Event["kind"], text: unknown) {
    if (typeof text !== "string" || !text.trim()) return;
    const clean = text.replace(/[\x00-\x08\x0b-\x1f\x7f-\x9f]/g, " ").trim();
    events.push({
      kind,
      text:
        clean.length > 900
          ? clean.slice(0, 450) + " […] " + clean.slice(-440)
          : clean,
    });
  }
  const role = message.role || input.type;
  if (role === "user" || role === "assistant") {
    const kind = role === "user" ? "User" : "Agent";
    if (typeof message.content === "string") add(kind, message.content);
    for (const block of Array.isArray(message.content)
      ? message.content.map(record)
      : []) {
      if (["text", "input_text", "output_text"].includes(String(block.type)))
        add(kind, block.text);
      if (block.type === "tool_use") {
        const args = record(block.input);
        add(
          "Tool",
          [block.name, args.file_path || args.command]
            .filter(Boolean)
            .join(" "),
        );
      }
      if (block.type === "tool_result") {
        if (Array.isArray(block.content)) {
          for (const item of block.content.map(record))
            if (item.type === "text") add("Result", item.text);
        } else add("Result", block.content);
      }
    }
  }
  if (message.type === "function_call") {
    let args = {};
    try {
      args = record(JSON.parse(String(message.arguments)));
    } catch {
      /* Name alone is still evidence. */
    }
    add(
      "Tool",
      [message.name, record(args).cmd || record(args).path]
        .filter(Boolean)
        .join(" "),
    );
  }
  if (message.type === "user_message") add("User", message.message);
  if (message.type === "agent_message") add("Agent", message.message);
  if (message.type === "exec_command_end") {
    if (Array.isArray(message.command)) add("Tool", message.command.join(" "));
    add("Result", message.aggregated_output || message.formatted_output);
  }
  if (message.type === "function_call_output") add("Result", message.output);
  if (message.type === "custom_tool_call")
    add("Tool", [message.name, message.input].join(" "));
  return events;
}

function isObjective(event: Event) {
  return (
    event.kind === "User" &&
    !/^(?:continue|keep going|yes|ok(?:ay)?)[.! ]*$/i.test(event.text) &&
    !/^<(?:environment_context|system-reminder)>|^# AGENTS\.md instructions for /i.test(
      event.text,
    )
  );
}

// A pinned file handle prevents switching to a different session if the pathname is replaced.
export class Observation {
  private offset = 0;
  private pending = Buffer.alloc(0);
  private skipPartial = false;
  private events: Event[] = [];
  private objective = "";
  private constructor(private file: FileHandle) {}

  static async start(path: string) {
    const file = await open(path, "r");
    const observer = new Observation(file);
    try {
      if (!(await file.stat()).isFile())
        throw new Error("Choose one regular session JSONL file.");
      await observer.refresh();
      return observer;
    } catch (error) {
      await file.close();
      throw error;
    }
  }

  async clear() {
    this.events = [];
    this.objective = "";
    this.pending = Buffer.alloc(0);
    this.offset = (await this.file.stat()).size;
    this.skipPartial = false;
    if (this.offset) {
      const last = Buffer.alloc(1);
      await this.file.read(last, 0, 1, this.offset - 1);
      this.skipPartial = last[0] !== 10;
    }
  }

  async resume() {
    const retained = this.events;
    const objective = this.objective;
    await this.clear();
    this.objective = objective;
    this.events = retained;
  }

  async refresh() {
    const size = (await this.file.stat()).size;
    if (size < this.offset) {
      this.events = [];
      this.objective = "";
      this.offset = 0;
      this.pending = Buffer.alloc(0);
      this.skipPartial = false;
    }
    if (size - this.offset > 1024 * 1024) {
      this.offset = size - 1024 * 1024;
      this.pending = Buffer.alloc(0);
      this.skipPartial = true;
    }
    const chunk = Buffer.alloc(size - this.offset);
    const { bytesRead } = await this.file.read(
      chunk,
      0,
      chunk.length,
      this.offset,
    );
    this.offset += bytesRead;
    const bytes = Buffer.concat([this.pending, chunk.subarray(0, bytesRead)]);
    let start = 0;
    for (
      let end = bytes.indexOf(10);
      end !== -1;
      end = bytes.indexOf(10, start)
    ) {
      if (!this.skipPartial) {
        for (const event of sessionEvents(bytes.toString("utf8", start, end))) {
          if (isObjective(event)) this.objective = event.text;
          this.events.push(event);
        }
      }
      this.events = this.events.slice(-40);
      this.skipPartial = false;
      start = end + 1;
    }
    this.pending = bytes.subarray(start);
    if (this.pending.length > 1024 * 1024) {
      this.pending = Buffer.alloc(0);
      this.skipPartial = true;
    }
  }

  private recent() {
    const tail = this.skipPartial
      ? []
      : sessionEvents(this.pending.toString("utf8"));
    return [...this.events, ...tail].slice(-40);
  }

  evidence() {
    return this.recent()
      .map((event) => event.kind + ": " + event.text)
      .join("\n");
  }

  suggestions() {
    const recent = this.recent();
    const last = (kind: Event["kind"]) =>
      [...recent].reverse().find((event) => event.kind === kind)?.text || "";
    const statements = recent
      .filter((event) => event.kind === "Agent")
      .flatMap((event) => event.text.split(/\n|(?<=[.!?])\s+/));
    const matching = (pattern: RegExp) =>
      statements
        .filter((line) => pattern.test(line))
        .slice(-2)
        .join("\n");
    const end = recent.at(-1);
    const errorLine =
      end?.kind === "Result" &&
      end.text
        .split("\n")
        .find(
          (line) =>
            /\b(?:failed|failure|error|FAIL|AssertionError)\b/i.test(line) &&
            !/\b0 (?:failed|failures|errors)\b/i.test(line),
        );
    let inferredNext = "";
    if (errorLine) {
      inferredNext =
        "Inspect the recorded failure and reproduce it in the current workspace: " +
        errorLine;
    } else if (end?.kind === "Tool") {
      inferredNext =
        "Verify the outcome of the last tool call before repeating it: " +
        end.text;
    }
    const edited = recent
      .filter((event) => event.kind === "Tool")
      .flatMap((event) => {
        const claude = /^(?:Edit|Write|MultiEdit) (.+)$/m.exec(event.text);
        if (claude?.[1]) return [claude[1]];
        return Array.from(
          event.text.matchAll(/^\*\*\* (?:Update|Add|Delete) File: (.+)$/gm),
          (match) => match[1]!,
        );
      });
    const touched = [...new Set(edited)]
      .map((path) => path + " — edit requested; verify current contents.")
      .join("\n");
    return {
      objective:
        [...recent].reverse().find(isObjective)?.text || this.objective,
      currentState:
        last("Agent") ||
        (end
          ? "Last observed " + end.kind.toLowerCase() + ": " + end.text
          : ""),
      decisions: matching(/\b(because|chose|decided|constraint)\b/i),
      tried: matching(/\b(rejected|ruled out|tried)\b/i),
      nextAction:
        inferredNext ||
        matching(
          /\b(next step|next action|next[:,]|still need to|remaining step)\b|^next[:,]/i,
        ),
      files: [
        matching(
          /\b(blocked|in progress|partial|finished|completed)\b.*[.][a-z]+|[.][a-z]+.*\b(blocked|partial|finished|completed)\b/i,
        ),
        touched,
      ]
        .filter(Boolean)
        .join("\n"),
      validation: last("Result")
        ? "Observed tool output (verify its relationship to the task): " +
          last("Result")
        : "",
    };
  }

  close() {
    this.events = [];
    this.objective = "";
    this.pending = Buffer.alloc(0);
    return this.file.close();
  }
}
