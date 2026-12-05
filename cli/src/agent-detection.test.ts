import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { detectCodingAgents } from "./agent-detection.js";

test("detects known agent command files on Windows PATH without running them", async (t) => {
  const binDirectory = await mkdtemp(join(tmpdir(), "workcontext-agents-"));
  t.after(() => rm(binDirectory, { recursive: true, force: true }));
  await writeFile(join(binDirectory, "claude.CMD"), "@echo off");
  await writeFile(join(binDirectory, "codex.CMD"), "@echo off");

  const agents = detectCodingAgents({
    pathValue: `${binDirectory};${join(binDirectory, "missing")}`,
    platform: "win32",
    pathExtensions: ".CMD",
  });

  assert.deepEqual(agents, [
    { name: "Claude Code", command: "claude" },
    { name: "OpenAI Codex", command: "codex" },
  ]);
});

test("returns no detections when the PATH has no supported agent commands", () => {
  assert.deepEqual(
    detectCodingAgents({ pathValue: "", platform: "win32" }),
    [],
  );
});
