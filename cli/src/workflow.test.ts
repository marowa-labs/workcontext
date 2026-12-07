import assert from "node:assert/strict";
import { execFileSync, spawn, spawnSync } from "node:child_process";
import { once } from "node:events";
import {
  appendFile,
  mkdir,
  mkdtemp,
  readdir,
  readFile,
  rename,
  rm,
  symlink,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { test, type TestContext } from "node:test";
import { Observation } from "./observation.js";
import { metadata } from "./handoff.js";
import { dataDirectory, projectKey } from "./storage.js";
import { readGitContext } from "./git-context.js";
import { sessionBelongsToProject } from "./sessions.js";

const cli = fileURLToPath(new URL("./index.js", import.meta.url));
const sample = {
  objective: "Fix JWT expiration checks",
  currentState: "verifyToken in auth.ts is complete",
  files: "auth.test.ts: expiration mock blocked",
  nextAction: "Repair the expiration mock and run npm test",
  decisions: "Use jose for Edge compatibility",
  validation: "npm test\nexpected expiration check to fail",
};

async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "wc-flow-"));
  const root = join(dir, "project with spaces");
  const store = join(dir, "user data");
  await mkdir(root);
  t.after(() => rm(dir, { recursive: true, force: true }));
  const env = {
    ...process.env,
    WORKCONTEXT_HOME: store,
    CODEX_HOME: join(dir, "codex"),
    CLAUDE_CONFIG_DIR: join(dir, "claude"),
  };
  function run(args: string[], input = "", cwd = root) {
    return spawnSync(process.execPath, [cli, ...args], {
      cwd,
      env,
      input,
      encoding: "utf8",
      timeout: 20000,
    });
  }
  function ok(args: string[], input = "", cwd = root) {
    const result = run(args, input, cwd);
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  }
  function capture(task = "auth", extra: string[] = []) {
    return ok(
      ["capture", "--json", "-", "--yes", "--task", task, ...extra],
      JSON.stringify(sample),
    );
  }
  return { dir, root, store, env, run, ok, capture };
}

test("native Claude selection only accepts a transcript for the selected project", async (t) => {
  const f = await fixture(t);
  const path = join(f.dir, "claude-session.jsonl");
  await writeFile(path, JSON.stringify({ cwd: f.root }) + "\n");
  assert.equal(await sessionBelongsToProject(path, f.root), true);
  assert.equal(
    await sessionBelongsToProject(path, join(f.dir, "other-project")),
    false,
  );
  await writeFile(path, JSON.stringify({ sessionId: "no-project" }) + "\n");
  assert.equal(await sessionBelongsToProject(path, f.root), false);
  f.capture();
  await writeFile(path, JSON.stringify({ type: "session_meta", payload: { cwd: f.root, id: "f47ac10b-58cc-4372-a567-0e02b2c3d479" } }));
  const wrongProvider = f.run(["send", "--agent", "claude", "--session", path, "--yes"]);
  assert.equal(wrongProvider.status, 1);
  assert.match(wrongProvider.stderr, /Claude session ID/);
});

test("project paths resolve consistently through directory symlinks", async (t) => {
  const f = await fixture(t);
  const alias = join(f.dir, "project-alias");
  await symlink(f.root, alias, process.platform === "win32" ? "junction" : "dir");
  const path = join(f.dir, "aliased-session.jsonl");
  await writeFile(path, JSON.stringify({ cwd: alias }) + "\n");

  assert.equal(await sessionBelongsToProject(path, f.root), true);
  assert.equal(projectKey(alias), projectKey(f.root));
});

test("capture warns about probable secrets without printing their values in the warning", async (t) => {
  const f = await fixture(t);
  const result = f.run(
    ["capture", "--json", "-", "--yes"],
    JSON.stringify({
      ...sample,
      tried: "api_key: abcdefghijklmnop1234",
    }),
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stderr, /Possible secret patterns detected \(values hidden\)/);
  assert.match(result.stderr, /credential assignment \(line \d+\)/);
  assert.doesNotMatch(result.stderr, /abcdefghijklmnop1234/);
});

test("fresh folder, explicit project, review, tasks, exports, and legacy lookup", async (t) => {
  const f = await fixture(t);
  const runFromOutside = ["capture", "--dir", f.root, "--json", "-"];
  const weak = f.run(
    [...runFromOutside, "--yes"],
    JSON.stringify({ ...sample, nextAction: "continue" }),
    f.dir,
  );
  assert.notEqual(weak.status, 0);
  assert.match(weak.stderr, /specific nextAction/);
  assert.match(
    f.ok([...runFromOutside, "--preview"], JSON.stringify(sample), f.dir),
    /No local Git snapshot/,
  );
  assert.notEqual(
    f.run(runFromOutside, JSON.stringify(sample), f.dir).status,
    0,
  );
  assert.deepEqual(await readdir(f.root), []);
  await assert.rejects(readdir(f.store), { code: "ENOENT" });
  const exported = join(f.dir, "custom note.md");
  f.capture("auth", ["--output", exported]);
  const first = metadata(f.ok(["resume", "--task", "auth"]))!;
  f.capture();
  assert.equal(metadata(f.ok(["resume"]))?.parent, first.id);
  f.capture("docs");
  assert.match(f.run(["resume"]).stderr, /Multiple tasks/);
  assert.ok(f.ok(["list", "--all"], "", f.dir).includes(first.id));
  assert.match(f.ok(["resume", first.id], "", f.dir), /Workspace differs/);
  assert.match(f.ok(["resume", first.id]), /Use jose/);
  assert.deepEqual(await readdir(f.root), []);
  assert.match(f.ok(["resume", exported], "", f.dir), /Workspace differs/);
  const legacy = join(f.root, ".workcontext", "handoffs");
  await mkdir(legacy, { recursive: true });
  await writeFile(
    join(legacy, "handoff-legacy.md"),
    "# WorkContext handoff\n- Captured at: 2020-01-01T00:00:00Z\nlegacy marker",
  );
  assert.match(f.ok(["list"]), /handoff-legacy/);
});

test("staged columns, prior handoffs, noisy status, branch and diff drift", async (t) => {
  const f = await fixture(t);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: f.root });
  git("init", "--quiet", "-b", "main");
  await writeFile(join(f.root, "auth.ts"), "const a = 1;\n");
  git("add", "auth.ts");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "--quiet",
    "-m",
    "fixture",
  );
  await writeFile(join(f.root, "auth.ts"), "const a = 2;\n");
  const old = join(f.root, ".workcontext", "handoffs");
  await mkdir(old, { recursive: true });
  await writeFile(join(old, "handoff-old.md"), "Old checkpoint");
  assert.deepEqual(readGitContext(f.root).changedFiles, [" M auth.ts"]);
  f.capture("auth", ["--diff", "auth.ts"]);
  const latest = f.ok(["resume"]);
  assert.match(latest, /\+const a = 2/);
  assert.doesNotMatch(latest, /Workspace differs/);
  await writeFile(join(f.root, "auth.ts"), "const a = 3;\n");
  const id = metadata(latest)!.id;
  assert.match(f.ok(["resume", id]), /Workspace differs/);
  git("add", "auth.ts");
  assert.deepEqual(readGitContext(f.root).changedFiles, ["M  auth.ts"]);
  git("switch", "-q", "-c", "another");
  assert.match(f.run(["resume"]).stderr, /No matching/);
  assert.match(f.ok(["resume", id]), /Workspace differs/);
  for (let i = 0; i < 32; i++) await writeFile(join(f.root, "extra-" + i), "");
  const snapshot = readGitContext(f.root);
  assert.equal(snapshot.changedFiles.length, 30);
  assert.equal(snapshot.omittedFileCount, 3);
});

const claude = (role: string, text: string) =>
  JSON.stringify({
    type: role,
    message: { role, content: [{ type: "text", text }] },
  }) + "\n";
test("session excerpts survive source-agent exit, retain split lines, exclude reasoning and paused work", async (t) => {
  const f = await fixture(t);
  const path = join(f.dir, "session.jsonl");
  await writeFile(
    path,
    claude("user", sample.objective) +
      claude(
        "assistant",
        "Completed verifyToken in auth.ts. Next: repair auth.test.ts and run npm test.",
      ),
  );
  const observer = await Observation.start(path);
  try {
    const partial = Buffer.from(claude("assistant", "Evidence café"));
    await appendFile(path, partial.subarray(0, partial.length - 4));
    await observer.refresh();
    assert.doesNotMatch(observer.evidence(), /café/);
    await appendFile(path, partial.subarray(partial.length - 4));
    await observer.refresh();
    assert.match(observer.evidence(), /café/);
    await appendFile(path, claude("assistant", "Private during pause"));
    await observer.resume();
    await observer.refresh();
    assert.doesNotMatch(observer.evidence(), /Private/);
    await observer.clear();
    await appendFile(
      path,
      JSON.stringify({
        type: "response_item",
        payload: { type: "reasoning", text: "hidden" },
      }) + "\n",
    );
    await observer.refresh();
    assert.equal(observer.evidence(), "");
  } finally {
    await observer.close();
  }
  await writeFile(
    path,
    claude("user", sample.objective) +
      claude(
        "assistant",
        "Completed verifyToken in auth.ts. Next: repair auth.test.ts and run npm test.",
      ),
  );
  const result = f.ok(["watch", "--session", path], "save\nsave\nstop\n");
  assert.match(result, /Saved handoff/);
  assert.match(f.ok(["resume"]), /Next: repair auth.test.ts/);
  assert.deepEqual(await readdir(f.root), []);
});

test("discover project-specific Codex sessions and retain tool outcomes on a clean tree", async (t) => {
  const f = await fixture(t);
  const date = new Date().toISOString().slice(0, 10).split("-");
  const folder = join(f.env.CODEX_HOME, "sessions", ...date);
  await mkdir(folder, { recursive: true });
  const header = (cwd: string) =>
    JSON.stringify({ type: "session_meta", payload: { cwd, id:"test-thread" } }) + "\n";
  const event = (payload: object) =>
    JSON.stringify({ type: "response_item", payload }) + "\n";
  const path = join(folder, "mine.jsonl");
  await writeFile(
    path,
    header(f.root) +
      event({
        type: "message",
        role: "user",
        content: [
          { type: "input_text", text: "Diagnose the expiration failure" },
        ],
      }) +
      event({
        type: "function_call",
        name: "exec_command",
        arguments: JSON.stringify({ cmd: "npm test" }),
      }) +
      event({
        type: "function_call_output",
        output: "auth.test.ts: expiration check failed",
      }) +
      event({
        type: "message",
        role: "assistant",
        content: [
          {
            type: "output_text",
            text: "Next: inspect verifyToken in auth.ts.",
          },
        ],
      }),
  );
  await writeFile(join(folder, "other.jsonl"), header(f.dir));
  Object.assign(f.env,{CODEX_THREAD_ID:"test-thread"});
  assert.match(f.ok(["sessions"]), /Codex \[current session\].*Diagnose the expiration failure.*mine\.jsonl/);
  Object.assign(f.env,{CODEX_THREAD_ID:"different-thread"});
  assert.doesNotMatch(f.ok(["sessions"]), /\[current session\]/);
  assert.doesNotMatch(f.ok(["sessions"]), /other\.jsonl/);
  const sensitive = join(folder,"sensitive.jsonl");
  await writeFile(sensitive, header(f.root) + event({type:"message",role:"user",content:[{type:"input_text",text:"api_key: abcdefghijklmnop1234"}]}));
  const labels = f.ok(["sessions"]);
  assert.match(labels, /sensitive preview hidden/);
  assert.doesNotMatch(labels, /abcdefghijklmnop1234/);
  const preview = f.ok(["capture", "--session", path, "--preview"]);
  for (const detail of [
    "Diagnose the expiration failure",
    "npm test",
    "auth.test.ts: expiration check failed",
    "inspect verifyToken",
  ])
    assert.ok(preview.includes(detail));
  await assert.rejects(readdir(f.store), { code: "ENOENT" });
});

test(
  "reviewed delivery reaches the selected live receiver once",
  { timeout: 30000 },
  async (t) => {
    const f = await fixture(t);
    f.capture();
    const receiver = spawn(
      process.execPath,
      [cli, "receive", "--name", "second agent"],
      { cwd: f.root, env: f.env, stdio: ["ignore", "pipe", "pipe"] },
    );
    t.after(() => {
      if (receiver.exitCode === null) receiver.kill();
    });
    const completed = once(receiver, "close");
    let received = "";
    receiver.stdout.on("data", (chunk) => {
      received += chunk;
    });
    const [ready] = await once(receiver.stderr, "data");
    const id = /\(([a-f\d-]{36})\)/.exec(String(ready))?.[1];
    assert.ok(id, String(ready));
    assert.match(f.ok(["send", "--to", id]), /Cancelled/);
    assert.match(f.ok(["send", "--to", id, "--yes"]), /Acknowledged/);
    assert.deepEqual(await completed, [0, null]);
    assert.equal(received, f.ok(["resume"]));
    assert.match(
      f.run(["send", "--to", id, "--yes"]).stderr,
      /No waiting session/,
    );
  },
);

test("renamed checkpoints sort by capture time and storage keys distinguish same-named projects", async (t) => {
  const f = await fixture(t);
  f.capture();
  const folder = join(f.store, "handoffs", projectKey(f.root));
  const [first] = await readdir(folder);
  await rename(join(folder, first!), join(folder, "zzz-renamed.md"));
  f.capture();
  assert.ok(metadata(f.ok(["resume"]))?.parent);
  assert.notEqual(
    projectKey(join(f.dir, "a", "test")),
    projectKey(join(f.dir, "b", "test")),
  );
  assert.equal(dataDirectory("win32", f.dir, {}), join(f.dir, ".workcontext"));
  assert.equal(
    dataDirectory("linux", f.dir, {}),
    join(f.dir, ".local", "share", "workcontext"),
  );
  assert.equal(
    dataDirectory("linux", f.dir, { XDG_DATA_HOME: f.store }),
    join(f.store, "workcontext"),
  );
  assert.equal(
    dataDirectory("darwin", f.dir, {}),
    join(f.dir, "Library", "Application Support", "WorkContext"),
  );
});

test("structured file progress survives review and rejects ambiguous input", async (t) => {
  const f = await fixture(t);
  const input = {
    ...sample,
    files: undefined,
    fileProgress: [
      {
        path: "auth.ts",
        symbol: "verifyToken",
        status: "complete",
        evidence: "Implementation exists",
      },
      {
        path: "auth.test.ts",
        status: "blocked",
        nextAction: "Correct the expiry mock",
      },
    ],
  };
  const output = f.ok(
    ["capture", "--json", "-", "--preview"],
    JSON.stringify(input),
  );
  assert.match(output, /auth\.ts verifyToken \[complete\]/);
  assert.match(output, /auth\.test\.ts \[blocked\] Correct the expiry mock/);
  input.fileProgress[0]!.status = "guess";
  assert.match(
    f.run(["capture", "--json", "-", "--yes"], JSON.stringify(input)).stderr,
    /fileProgress/,
  );
  await assert.rejects(readdir(f.store), { code: "ENOENT" });
});

test("watch preview can redact, cancel, or clear without writing", async (t) => {
  const f = await fixture(t);
  const transcript = join(f.dir, "source.jsonl");
  const content =
    claude("user", "Investigate expiration in auth.ts") +
    claude("assistant", "Selected private diagnostic") +
    claude("assistant", "Next: inspect verifyToken in auth.ts.");
  await writeFile(transcript, content);
  const args = ["watch", "--session", transcript];
  f.ok(args, "save\ncancel\nclear\nstop\n");
  await assert.rejects(readdir(f.store), { code: "ENOENT" });
  f.ok(args, "save\nredact\nall evidence\nsave\nstop\n");
  const saved = f.ok(["resume"]);
  assert.doesNotMatch(saved, /Selected private diagnostic/);
  assert.match(saved, /inspect verifyToken/);
});

test("redact all evidence masks secrets in every section, not only the evidence", async (t) => {
  const f = await fixture(t);
  const transcript = join(f.dir, "secrets.jsonl");
  const stripe = ["sk", "live", "FAKEFAKEFAKEFAKEFAKE1234"].join("_");
  const jwt = [
    "eyJhbGciOiJub25lIiwidHlwIjoiRkFLRSJ9",
    "eyJzdWIiOiJkZW1vLXVzZXIiLCJmYWtlIjp0cnVlfQ",
    "FAKESIGNATUREFAKESIGNATURE",
  ].join(".");
  const dbUrl = "postgres://demo:notarealpw@localhost:5432/app";
  await writeFile(
    transcript,
    claude("user", `Deploy the API. Stripe key is ${stripe}`) +
      JSON.stringify({
        type: "user",
        message: {
          role: "user",
          content: [
            {
              type: "tool_result",
              content: `DATABASE_URL=${dbUrl}\nAuthorization: Bearer ${jwt}`,
            },
          ],
        },
      }) +
      "\n" +
      claude("assistant", "Next: inspect verifyToken in auth.ts."),
  );
  const args = ["watch", "--session", transcript];
  const leaked = ["notarealpw", "FAKESIGNATURE", stripe];

  const before = f.run(args, "save\ncancel\nstop\n");
  assert.match(before.stdout, /notarealpw/);

  f.ok(args, "save\nredact\nall evidence\nsave\nstop\n");
  const saved = f.ok(["resume"]);
  for (const value of leaked) assert.ok(!saved.includes(value), value);
  assert.match(saved, /No session evidence selected/);
  assert.match(saved, /inspect verifyToken/);
  assert.match(saved, /postgres:\/\/demo:\[redacted connection URL password\]@localhost:5432\/app/);
  assert.match(saved, /\[redacted /);
});

test("redact secrets keeps evidence but masks matches everywhere, including drafts", async (t) => {
  const f = await fixture(t);
  const transcript = join(f.dir, "secrets.jsonl");
  const stripe = ["sk", "live", "FAKEFAKEFAKEFAKEFAKE1234"].join("_");
  await writeFile(
    transcript,
    claude("user", `Rotate ${stripe} in the deploy script`) +
      claude("assistant", "Next: update deploy.sh and run npm test."),
  );
  const args = ["watch", "--session", transcript];

  f.ok(args, "save\nredact\nsecrets\nsave\nstop\n");
  const saved = f.ok(["resume"]);
  assert.ok(!saved.includes(stripe));
  assert.match(saved, /User: Rotate \[redacted Stripe-style key\] in the deploy script/);

  const output = f.ok(args, "save\nredact\nsecrets\ndraft\nsave draft\nstop\n");
  const draft = /capture --json "([^"]+)"/.exec(output)?.[1];
  assert.ok(draft);
  assert.ok(!(await readFile(draft, "utf8")).includes(stripe));
});


test("edit after masking still redacts secrets in every section", async (t) => {
  const f = await fixture(t);
  const transcript = join(f.dir, "secrets.jsonl");
  const stripe = ["sk", "live", "FAKEFAKEFAKEFAKEFAKE1234"].join("_");
  await writeFile(
    transcript,
    claude("user", `Deploy the API and rotate ${stripe}`) +
      claude("assistant", "Next: update deploy.sh and run npm test."),
  );
  const args = ["watch", "--session", transcript];
  f.ok(
    args,
    [
      "save",
      "redact",
      "secrets",
      "edit",
      "objective",
      `Rotate ${stripe} in deploy.sh, then run npm test`,
      "save",
      "stop",
    ].join("\n") + "\n",
  );
  const saved = f.ok(["resume"]);
  assert.ok(!saved.includes(stripe));
  assert.match(
    saved,
    /Rotate \[redacted Stripe-style key\] in deploy.sh, then run npm test/,
  );
  assert.match(
    saved,
    /User: Deploy the API and rotate \[redacted Stripe-style key\]/,
  );
});

test("redact secrets masks a selected Git diff", async (t) => {
  const f = await fixture(t);
  const git = (...args: string[]) => execFileSync("git", args, { cwd: f.root });
  git("init", "--quiet", "-b", "main");
  await writeFile(join(f.root, "deploy.env"), "DATABASE_URL=postgres://demo:oldpwvalue12@localhost/app\n");
  git("add", "deploy.env");
  git(
    "-c",
    "user.name=Test",
    "-c",
    "user.email=test@example.invalid",
    "commit",
    "--quiet",
    "-m",
    "fixture",
  );
  const password = "notarealpw";
  await writeFile(
    join(f.root, "deploy.env"),
    `DATABASE_URL=postgres://demo:${password}@localhost/app\n`,
  );
  const transcript = join(f.dir, "session.jsonl");
  await writeFile(
    transcript,
    claude("user", "Update the deploy database URL") +
      claude("assistant", "Next: confirm deploy.env and run npm test."),
  );

  const preview = f.run(
    ["watch", "--session", transcript, "--diff", "deploy.env"],
    "save\ncancel\nstop\n",
  );
  assert.match(preview.stdout, new RegExp(password));

  f.ok(
    ["watch", "--session", transcript, "--diff", "deploy.env"],
    "save\nredact\nsecrets\nsave\nstop\n",
  );
  const saved = f.ok(["resume"]);
  assert.ok(!saved.includes(password));
  assert.match(saved, /## Selected Git diff/);
  assert.match(
    saved,
    /postgres:\/\/demo:\[redacted connection URL password\]@localhost\/app/,
  );
});

test("explicit draft recovery preserves multiline fields without saving a handoff", async (t) => {
  const f = await fixture(t);
  const path = join(f.dir, "source.jsonl");
  await writeFile(
    path,
    claude("user", sample.objective) +
      claude("assistant", "Next: repair auth.test.ts."),
  );
  const output = f.ok(
    ["watch", "--session", path],
    "save\ndraft\nsave draft\nstop\n",
  );
  const draft = /capture --json "([^"]+)"/.exec(output)?.[1];
  assert.ok(draft);
  assert.match(f.ok(["list"]), /No handoffs/);
  f.ok(["capture", "--json", draft, "--yes"]);
  assert.match(f.ok(["resume"]), /repair auth.test.ts/);
});

test(
  "workspace edits during review invalidate the preview",
  { timeout: 30000 },
  async (t) => {
    const f = await fixture(t);
    execFileSync("git", ["init", "--quiet"], { cwd: f.root });
    const path = join(f.dir, "source.jsonl");
    await writeFile(
      path,
      claude("user", sample.objective) +
        claude("assistant", "Next: repair auth.test.ts."),
    );
    const child = spawn(process.execPath, [cli, "watch", "--session", path], {
      env: f.env,
      cwd: f.root,
    });
    const done = once(child, "close");
    t.after(() => {
      if (child.exitCode === null) child.kill();
    });
    child.stdin.write("save\n");
    let output = "";
    let errors = "";
    child.stderr.on("data", (data) => {
      errors += data;
    });
    let previews = 0;
    for await (const chunk of child.stdout) {
      output += chunk;
      const count = output.split("Save this exact checkpoint?").length - 1;
      if (count > previews) {
        previews = count;
        if (count === 1) {
          await writeFile(
            join(f.root, "new-edit.ts"),
            "export const edited = true;",
          );
          child.stdin.write("save\n");
        } else child.stdin.end("save\nstop\n");
      }
    }
    assert.deepEqual(await done, [0, null]);
    assert.equal(previews, 2, output);
    assert.match(errors, /workspace changed during review/);
    assert.match(f.ok(["resume"]), /new-edit.ts/);
  },
);

test("a limit immediately after a failed tool result yields a concrete next check", async (t) => {
  const f = await fixture(t);
  const path = join(f.dir, "abrupt.jsonl");
  const message = (role: string, block: object) =>
    JSON.stringify({ type: role, message: { role, content: [block] } }) + "\n";
  await writeFile(
    path,
    claude("user", "Fix JWT expiration validation") +
      message("assistant", {
        type: "tool_use",
        name: "Edit",
        input: { file_path: "auth.ts" },
      }) +
      claude("user", "continue") +
      message("assistant", {
        type: "tool_use",
        name: "Bash",
        input: { command: "npm test" },
      }) +
      message("user", {
        type: "tool_result",
        content: "FAIL auth.test.ts: expected expired token to be rejected",
      }),
  );
  f.ok(["capture", "--session", path, "--yes"]);
  const handoff = f.ok(["resume"]);
  assert.match(handoff, /## Objective\n\nFix JWT expiration validation/);
  assert.match(
    handoff,
    /## Next action\n\nInspect the recorded failure[^\n]+auth\.test\.ts/,
  );
  assert.match(handoff, /auth\.ts — edit requested; verify current contents/);
  assert.match(handoff, /Bash npm test/);
});
