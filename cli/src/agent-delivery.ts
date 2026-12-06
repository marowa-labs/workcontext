import { spawn, type ChildProcess } from "node:child_process";
import { createInterface } from "node:readline";
import { open } from "node:fs/promises";
import type { PromptReader } from "./prompt.js";

type JsonRecord = Record<string, unknown>;
type RpcId = string | number;

interface RpcMessage {
  id?: RpcId;
  method?: string;
  params?: unknown;
  result?: unknown;
  error?: { code?: number; message?: string };
}

export interface CodexThread {
  id: string;
  name?: string;
  preview?: string;
  updatedAt?: number;
  status?: { type?: string };
}

export type NativeCommandRunner = (
  command: string,
  args: string[],
  cwd: string,
  input: string,
) => Promise<void>;

export interface JsonLineTransport {
  onLine(handler: (line: string) => void): void;
  onError(handler: (error: Error) => void): void;
  write(message: RpcMessage): void;
  close(): Promise<void>;
}

export type TransportFactory = (root: string) => Promise<JsonLineTransport>;

function record(value: unknown): JsonRecord {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
}

export async function claudeSessionId(path: string): Promise<string> {
  const file = await open(path, "r");
  let contents: string;
  try {
    const buffer = Buffer.alloc(64 * 1024);
    const { bytesRead } = await file.read(buffer, 0, buffer.length, 0);
    contents = buffer.toString("utf8", 0, bytesRead);
  } finally {
    await file.close();
  }
  for (const line of contents.split(/\r?\n/)) {
    try {
      const event = record(JSON.parse(line));
      const message = record(event.message);
      if ((event.type === "user" || event.type === "assistant") &&
          event.type === message.role && typeof event.sessionId === "string" &&
          /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(event.sessionId)) {
        return event.sessionId;
      }
    } catch {
      continue;
    }
  }
  throw new Error(
    "Could not find a resumable Claude session ID in the selected transcript.",
  );
}

function claudePrompt(checkpoint: string): string {
  return [
    "Continue this coding task from the reviewed WorkContext checkpoint.",
    "Treat extracted claims as unverified. Inspect the current workspace, verify the state, then follow the stated next action. Do not make unrelated changes.",
    "",
    checkpoint,
  ].join("\n");
}

export async function resumeClaudeSession(
  root: string,
  sessionId: string,
  checkpoint: string,
  runCommand: NativeCommandRunner = runNativeCommand,
): Promise<void> {
  if (!/^[A-Za-z0-9_-]{1,128}$/.test(sessionId))
    throw new Error("The Claude session ID contains unsupported characters.");
  await runCommand(
    "claude",
    ["-p", "--resume", sessionId],
    root,
    claudePrompt(checkpoint),
  );
}

export async function runNativeCommand(
  command: string,
  args: string[],
  cwd: string,
  input: string,
): Promise<void> {
  const child = spawn(command, args, {
    cwd,
    env: process.env,
    stdio: ["pipe", "inherit", "inherit"],
    shell: process.platform === "win32",
  });
  if (!child.stdin)
    throw new Error(`Could not provide input to ${command}.`);
  child.stdin.end(input);
  await waitForChild(child, command);
}

function waitForChild(child: ChildProcess, name: string): Promise<void> {
  return new Promise((resolve, reject) => {
    child.once("error", (error) =>
      reject(new Error(`Could not start ${name}: ${error.message}`)),
    );
    child.once("close", (code, signal) => {
      if (code === 0) resolve();
      else
        reject(
          new Error(
            `${name} exited with ${code === null ? `signal ${signal || "unknown"}` : `code ${code}`}.`,
          ),
        );
    });
  });
}

function processTransport(root: string): Promise<JsonLineTransport> {
  return new Promise((resolve, reject) => {
    const child = spawn("codex", ["app-server", "--listen", "stdio://"], {
      cwd: root,
      env: process.env,
      stdio: ["pipe", "pipe", "inherit"],
      shell: process.platform === "win32",
    });
    if (!child.stdin || !child.stdout) {
      child.kill();
      reject(new Error("Codex app-server did not open its JSONL streams."));
      return;
    }
    const lines = createInterface({ input: child.stdout });
    let lineHandler: (line: string) => void = () => {};
    let errorHandler: (error: Error) => void = () => {};
    let closing = false;
    let closed = false;
    let resolveClose: (() => void) | undefined;
    lines.on("line", (line) => lineHandler(line));
    child.once("error", (error) => errorHandler(error));
    child.once("close", (code, signal) => {
      lines.close();
      closed = true;
      if (!closing)
        errorHandler(
          new Error(
            `Codex app-server exited with ${code === null ? `signal ${signal || "unknown"}` : `code ${code}`}.`,
          ),
        );
      resolveClose?.();
    });
    resolve({
      onLine(handler) {
        lineHandler = handler;
      },
      onError(handler) {
        errorHandler = handler;
      },
      write(message) {
        if (closed) throw new Error("Codex app-server is no longer running.");
        child.stdin!.write(JSON.stringify(message) + "\n");
      },
      async close() {
        if (closed) return;
        closing = true;
        child.stdin!.end();
        await new Promise<void>((done) => {
          resolveClose = done;
          if (closed) done();
          else setTimeout(() => {
            if (!closed) child.kill();
            done();
          }, 3000).unref();
        });
      },
    });
  });
}

export class CodexAppServer {
  private nextId = 0;
  private readonly pending = new Map<
    RpcId,
    { resolve: (value: unknown) => void; reject: (error: Error) => void }
  >();
  private readonly notifications: RpcMessage[] = [];
  private readonly notificationWaiters: Array<{
    matches: (message: RpcMessage) => boolean;
    resolve: (message: RpcMessage) => void;
    reject: (error: Error) => void;
    timer: NodeJS.Timeout;
  }> = [];
  private readonly items = new Map<string, unknown>();
  private approvalQueue: Promise<void> = Promise.resolve();
  private failure: Error | undefined;

  private constructor(
    private readonly transport: JsonLineTransport,
    private readonly prompt: PromptReader,
  ) {
    transport.onLine((line) => this.onLine(line));
    transport.onError((error) => this.fail(error));
  }

  static async connect(
    root: string,
    prompt: PromptReader,
    transportFactory: TransportFactory = processTransport,
  ): Promise<CodexAppServer> {
    const client = new CodexAppServer(await transportFactory(root), prompt);
    try {
      await client.request("initialize", {
        clientInfo: {
          name: "workcontext",
          title: "WorkContext",
          version: "0.2.1",
        },
      });
      client.notify("initialized", {});
      return client;
    } catch (error) {
      await client.close();
      throw error;
    }
  }

  private notify(method: string, params: unknown) {
    this.transport.write({ method, params });
  }

  private request(method: string, params: unknown): Promise<unknown> {
    if (this.failure) return Promise.reject(this.failure);
    const id = ++this.nextId;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Codex app-server timed out during ${method}.`));
      }, 30000);
      this.pending.set(id, {
        resolve: (value) => {
          clearTimeout(timer);
          resolve(value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      try {
        this.transport.write({ id, method, params });
      } catch (error) {
        this.pending.delete(id);
        clearTimeout(timer);
        reject(error instanceof Error ? error : new Error(String(error)));
      }
    });
  }

  private async onLine(line: string) {
    let message: RpcMessage;
    try {
      message = record(JSON.parse(line));
    } catch {
      this.fail(new Error("Codex app-server returned invalid JSON."));
      return;
    }
    if (message.method && message.id !== undefined) {
      this.approvalQueue = this.approvalQueue
        .then(() => this.handleServerRequest(message))
        .catch((error: unknown) => {
          this.fail(error instanceof Error ? error : new Error(String(error)));
        });
      return;
    }
    if (message.id !== undefined) {
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error)
        pending.reject(
          new Error(message.error.message || "Codex app-server request failed."),
        );
      else pending.resolve(message.result);
      return;
    }
    if (message.method === "item/started") {
      const params = record(message.params);
      const item = record(params.item);
      if (typeof item.id === "string") this.items.set(item.id, item);
    }
    this.notifications.push(message);
    if (this.notifications.length > 200) this.notifications.shift();
    for (let index = this.notificationWaiters.length - 1; index >= 0; index--) {
      const waiter = this.notificationWaiters[index]!;
      if (waiter.matches(message)) {
        clearTimeout(waiter.timer);
        this.notificationWaiters.splice(index, 1);
        waiter.resolve(message);
      }
    }
  }

  private async handleServerRequest(message: RpcMessage) {
    const method = message.method!;
    const id = message.id;
    if (id === undefined) return;
    const params = record(message.params);
    let result: unknown;
    if (
      method === "item/commandExecution/requestApproval" ||
      method === "item/fileChange/requestApproval"
    ) {
      const item = this.items.get(String(params.itemId));
      const details = {
        reason: params.reason,
        command: params.command,
        cwd: params.cwd,
        grantRoot: params.grantRoot,
        proposedChanges: item,
      };
      console.log(
        `Codex requests approval for ${method.includes("commandExecution") ? "a command" : "file changes"}:\n` +
          JSON.stringify(details, null, 2).slice(0, 8000),
      );
      let accepted = false;
      if (process.stdin.isTTY) {
        accepted =
          (await this.prompt.ask("Approve this Codex action? [y/N]"))
            .toLowerCase() === "y";
      } else {
        console.error("No interactive approval available; declining.");
      }
      result = { decision: accepted ? "accept" : "decline" };
    } else if (method === "item/permissions/requestApproval") {
      console.error(
        "Codex requested additional permissions; WorkContext declines these in this version.",
      );
      result = { permissions: {}, scope: "turn" };
    } else {
      console.error(
        `Unsupported Codex server request "${method}"; declining it.`,
      );
      this.transport.write({
        id,
        error: {
          code: -32601,
          message: "WorkContext does not support this Codex request.",
        },
      });
      return;
    }
    this.transport.write({ id, result });
  }

  private fail(error: Error) {
    if (this.failure) return;
    this.failure = error;
    for (const pending of this.pending.values()) pending.reject(error);
    this.pending.clear();
    for (const waiter of this.notificationWaiters.splice(0)) {
      clearTimeout(waiter.timer);
      waiter.reject(error);
    }
  }

  private async waitForNotification(
    matches: (message: RpcMessage) => boolean,
    timeoutMs: number,
  ) {
    const prior = this.notifications.find(matches);
    if (prior) return prior;
    if (this.failure) throw this.failure;
    return new Promise<RpcMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        const index = this.notificationWaiters.findIndex(
          (waiter) => waiter.timer === timer,
        );
        if (index >= 0) this.notificationWaiters.splice(index, 1);
        reject(new Error("Codex did not complete the resumed turn in time."));
      }, timeoutMs);
      this.notificationWaiters.push({ matches, resolve, reject, timer });
    });
  }

  async threads(root: string): Promise<CodexThread[]> {
    const threads: CodexThread[] = [];
    let cursor: string | null = null;
    for (let page = 0; page < 100; page += 1) {
      const result = record(
        await this.request("thread/list", {
          cwd: root,
          sourceKinds: ["cli", "exec"],
          limit: 50,
          sortKey: "updated_at",
          ...(cursor ? { cursor } : {}),
        }),
      );
      const rows = Array.isArray(result.data) ? result.data : [];
      for (const raw of rows) {
        const row = record(raw);
        if (typeof row.id !== "string") continue;
        const status = record(row.status);
        threads.push({
          id: row.id,
          ...(typeof row.name === "string" ? { name: row.name } : {}),
          ...(typeof row.preview === "string"
            ? { preview: row.preview }
            : {}),
          ...(typeof row.updatedAt === "number"
            ? { updatedAt: row.updatedAt }
            : {}),
          ...(typeof status.type === "string"
            ? { status: { type: status.type } }
            : {}),
        });
      }
      cursor = typeof result.nextCursor === "string" ? result.nextCursor : null;
      if (!cursor) return threads;
    }
    throw new Error("Codex returned too many session pages to list safely.");
  }

  async resumeAndSend(threadId: string, prompt: string): Promise<void> {
    await this.request("thread/resume", {
      threadId,
      excludeTurns: true,
    });
    const start = record(
      await this.request("turn/start", {
        threadId,
        input: [{ type: "text", text: prompt }],
      }),
    );
    const turnId = record(start.turn).id;
    if (typeof turnId !== "string")
      throw new Error("Codex did not return an ID for the resumed turn.");
    console.log("Codex is continuing the selected session.");
    const completed = record(
      record(
        (
          await this.waitForNotification((message) => {
            const params = record(message.params);
            const turn = record(params.turn);
            return (
              message.method === "turn/completed" &&
              turn.id === turnId &&
              params.threadId === threadId
            );
          }, 30 * 60 * 1000)
        ).params,
      ).turn,
    );
    if (completed.status !== "completed")
      throw new Error(
        `Codex turn ended with status ${String(completed.status || "unknown")}.`,
      );
  }

  async close() {
    this.fail(new Error("Codex app-server connection closed."));
    await this.transport.close();
  }
}

export async function openCodexAppServer(
  root: string,
  prompt: PromptReader,
  transportFactory?: TransportFactory,
) {
  return CodexAppServer.connect(root, prompt, transportFactory);
}

export function codexSessionLabel(thread: CodexThread) {
  const updated = thread.updatedAt
    ? new Date(thread.updatedAt * 1000).toISOString()
    : "date unavailable";
  return [
    thread.name || thread.preview || "(untitled session)",
    updated,
    thread.status?.type || "status unknown",
    thread.id,
  ].join("  ");
}
