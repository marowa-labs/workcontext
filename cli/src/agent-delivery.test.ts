import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import {
  CodexAppServer,
  claudeSessionId,
  type JsonLineTransport,
} from "./agent-delivery.js";
import { resumeClaudeSession } from "./agent-delivery.js";
import type { PromptReader } from "./prompt.js";

type Outgoing = Parameters<JsonLineTransport["write"]>[0];

class FakeTransport implements JsonLineTransport {
  private lineHandler: (line: string) => void = () => {};
  private errorHandler: (error: Error) => void = () => {};
  readonly writes: Outgoing[] = [];

  constructor(private readonly turnStatus = "completed") {}

  onLine(handler: (line: string) => void) {
    this.lineHandler = handler;
  }

  onError(handler: (error: Error) => void) {
    this.errorHandler = handler;
  }

  write(message: Outgoing) {
    this.writes.push(message);
    if (typeof message.id !== "number" || !message.method) return;
    let result: unknown = {};
    if (message.method === "thread/list") {
      result = {
        data: [
          {
            id: "thread-1",
            name: "JWT expiration",
            preview: "Fix token expiry",
            updatedAt: 1765000000,
            status: { type: "notLoaded" },
          },
        ],
        nextCursor: null,
      };
    }
    if (message.method === "turn/start") {
      queueMicrotask(() =>
        this.lineHandler(
          JSON.stringify({
            id: "approval-1",
            method: "item/commandExecution/requestApproval",
            params: {
              itemId: "command-1",
              command: "npm test",
              cwd: "C:\\project",
              reason: "Run the requested validation",
            },
          }),
        ),
      );
      queueMicrotask(() =>
        this.lineHandler(
          JSON.stringify({
            id: message.id,
            result: { turn: { id: "turn-1", status: "inProgress" } },
          }),
        ),
      );
      queueMicrotask(() =>
        this.lineHandler(
          JSON.stringify({
            method: "turn/completed",
            params: {
              threadId: "thread-1",
              turn: { id: "turn-1", status: this.turnStatus },
            },
          }),
        ),
      );
      return;
    }
    queueMicrotask(() =>
      this.lineHandler(JSON.stringify({ id: message.id, result })),
    );
  }

  async close() {}

  serverNotification(message: object) {
    this.lineHandler(JSON.stringify(message));
  }
}

const prompt: PromptReader = {
  ask: async () => "n",
  close: () => {},
};

test("resolves Claude IDs and passes only the reviewed checkpoint to native resume", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "wc-claude-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, "session.jsonl");
  await writeFile(
    path,
    JSON.stringify({
      type: "user",
      message: {role:"user",content:"Fix token expiry"},
      sessionId: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    }) + "\n",
  );
  assert.equal(
    await claudeSessionId(path),
    "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  );
  let invocation:
    | { command: string; args: string[]; cwd: string; input: string }
    | undefined;
  await resumeClaudeSession(
    dir,
    "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    "# approved checkpoint",
    async (command, args, cwd, input) => {
      invocation = { command, args, cwd, input };
    },
  );
  assert.equal(invocation?.command, "claude");
  assert.deepEqual(invocation?.args, [
    "-p",
    "--resume",
    "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  ]);
  assert.equal(invocation?.cwd, dir);
  assert.match(invocation?.input || "", /# approved checkpoint/);
  assert.match(invocation?.input || "", /Treat extracted claims as unverified/);
  await writeFile(path, JSON.stringify({type:"session_meta",payload:{cwd:dir,id:"f47ac10b-58cc-4372-a567-0e02b2c3d479"}}));
  await assert.rejects(claudeSessionId(path), /Claude session ID/);
});

test("Codex resumes only a selected project thread and waits for turn completion", async () => {
  const transport = new FakeTransport();
  const client = await CodexAppServer.connect(
    "C:\\project",
    prompt,
    async () => transport,
  );
  try {
    const threads = await client.threads("C:\\project");
    assert.equal(threads[0]?.id, "thread-1");
    assert.equal(threads[0]?.name, "JWT expiration");
    await client.resumeAndSend("thread-1", "reviewed checkpoint");
    const requestMethods = transport.writes
      .filter((message) => message.method)
      .map((message) => message.method);
    assert.deepEqual(requestMethods, [
      "initialize",
      "initialized",
      "thread/list",
      "thread/resume",
      "turn/start",
    ]);
    const start = transport.writes.find(
      (message) => message.method === "turn/start",
    );
    assert.deepEqual(start?.params, {
      threadId: "thread-1",
      input: [{ type: "text", text: "reviewed checkpoint" }],
    });
    const approval = transport.writes.find(
      (message) => message.id === "approval-1",
    );
    assert.deepEqual(approval?.result, { decision: "decline" });
  } finally {
    await client.close();
  }
});

test("Codex reports failed turns rather than treating them as successful delivery", async () => {
  const transport = new FakeTransport("failed");
  const client = await CodexAppServer.connect(
    "C:\\project",
    prompt,
    async () => transport,
  );
  try {
    await assert.rejects(
      client.resumeAndSend("thread-1", "checkpoint"),
      /Codex turn ended with status failed/,
    );
  } finally {
    await client.close();
  }
});
