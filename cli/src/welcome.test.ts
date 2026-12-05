import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmod, mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { formatWelcome } from "./welcome.js";

const cliEntry = join(dirname(fileURLToPath(import.meta.url)), "index.js");

test("formats a truthful welcome with and without detected agents", () => {
  const detected = formatWelcome("0.1.0", [
    { name: "Claude Code", command: "claude" },
  ]);
  assert.match(detected, /WORKCONTEXT\s+v0\.1\.0/);
  assert.match(detected, /Claude Code \(claude\)/);
  assert.match(detected, /does not connect to agents/);
  assert.match(detected, /or read their conversations/);

  const noneFound = formatWelcome("0.1.0", []);
  assert.match(noneFound, /No supported agent commands found on PATH/);
});

test("shows the welcome only on the first no-argument launch", async (t) => {
  const stateRoot = await mkdtemp(join(tmpdir(), "workcontext-welcome-"));
  const binDirectory = join(stateRoot, "bin");
  await mkdir(binDirectory, { recursive: true });
  t.after(() => rm(stateRoot, { recursive: true, force: true }));

  const fakeClaudePath = join(
    binDirectory,
    process.platform === "win32" ? "claude.CMD" : "claude",
  );
  await writeFile(fakeClaudePath, "");
  if (process.platform !== "win32") {
    await chmod(fakeClaudePath, 0o755);
  }

  const env = { ...process.env };
  env.PATH = [binDirectory, process.env.PATH ?? ""].join(delimiter);
  if (process.platform === "win32") {
    env.APPDATA = stateRoot;
    env.PATHEXT = ".CMD;.EXE;.BAT;.COM";
  } else {
    env.XDG_CONFIG_HOME = stateRoot;
  }

  const firstRun = spawnSync(process.execPath, [cliEntry], {
    encoding: "utf8",
    env,
  });
  assert.equal(firstRun.status, 0, firstRun.stderr);
  assert.match(firstRun.stdout, /WORKCONTEXT\s+v/);
  assert.match(firstRun.stdout, /Claude Code \(claude\)/);
  assert.match(firstRun.stdout, /Usage:/);

  const secondRun = spawnSync(process.execPath, [cliEntry], {
    encoding: "utf8",
    env,
  });
  assert.equal(secondRun.status, 0, secondRun.stderr);
  assert.doesNotMatch(secondRun.stdout, /WORKCONTEXT\s+v/);
  assert.match(secondRun.stdout, /Usage:/);
});
