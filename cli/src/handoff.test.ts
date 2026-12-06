import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import type { GitContext } from "./git-context.js";
import { formatHandoff, readLatestHandoff, saveHandoff } from "./handoff.js";

let testStore: string;
test.before(async () => {
  testStore = await mkdtemp(join(tmpdir(), "wc-test-store-"));
  process.env.WORKCONTEXT_HOME = testStore;
});
test.after(async () => {
  await rm(testStore, { recursive: true, force: true });
});

const gitContext: GitContext = {
  repositoryRoot: "C:\\workcontext",
  projectName: "workcontext",
  branch: "main",
  changedFiles: [" M app/page.tsx", "?? cli/src/index.ts"],
  omittedFileCount: 0,
};

test("formats a portable handoff with user notes and Git provenance", () => {
  const markdown = formatHandoff(
    {
      objective: "Finish the import preview.",
      currentState: "The layout is in progress.",
      decisions: "Keep source links attached.",
      tried: "Removing metadata made review harder.",
      validation: "npm test passed.",
      nextAction: "Test a long Markdown file.",
      openQuestions: "",
    },
    gitContext,
    new Date("2026-12-05T06:00:00.000Z"),
  );

  assert.match(markdown, /## Objective\n\nFinish the import preview\./);
  assert.match(markdown, /## Next action\n\nTest a long Markdown file\./);
  assert.match(markdown, /-  M app\/page\.tsx/);
  assert.match(markdown, /## Validation performed\n\nnpm test passed\./);
  assert.match(markdown, /Open questions\n\nNot provided\./);
  assert.match(markdown, /their contents are not\s+included in this handoff/);
  assert.match(markdown, /did not capture coding-agent conversations/);
});

test("saves timestamped handoffs without overwriting existing files", async (t) => {
  const repositoryRoot = await mkdtemp(join(tmpdir(), "workcontext-test-"));
  t.after(() => rm(repositoryRoot, { recursive: true, force: true }));
  const capturedAt = new Date("2026-12-05T06:00:00.000Z");

  const firstPath = await saveHandoff(repositoryRoot, "first\n", capturedAt);
  const secondPath = await saveHandoff(repositoryRoot, "second\n", capturedAt);

  assert.notEqual(firstPath, secondPath);
  assert.equal(firstPath.endsWith("-000.md"), true);
  assert.equal(secondPath.endsWith("-001.md"), true);
  assert.equal(await readFile(firstPath, "utf8"), "first\n");
  assert.equal(await readFile(secondPath, "utf8"), "second\n");
  assert.equal((await readLatestHandoff(repositoryRoot))?.content, "second\n");
});

test("does not overwrite an explicitly selected Markdown file", async (t) => {
  const repositoryRoot = await mkdtemp(join(tmpdir(), "workcontext-test-"));
  t.after(() => rm(repositoryRoot, { recursive: true, force: true }));
  const outputPath = join(repositoryRoot, "vault-note.md");
  await writeFile(outputPath, "existing note\n", "utf8");

  await assert.rejects(
    saveHandoff(repositoryRoot, "new handoff\n", new Date(), outputPath),
    /existing files are never overwritten/,
  );
  assert.equal(await readFile(outputPath, "utf8"), "existing note\n");
});

test("reads the newest saved handoff", async (t) => {
  const repositoryRoot = await mkdtemp(join(tmpdir(), "workcontext-test-"));
  t.after(() => rm(repositoryRoot, { recursive: true, force: true }));
  const earlier = new Date("2026-12-04T06:00:00.000Z");
  const later = new Date("2026-12-05T06:00:00.000Z");

  await saveHandoff(repositoryRoot, "earlier\n", earlier);
  await saveHandoff(repositoryRoot, "later\n", later);

  const latest = await readLatestHandoff(repositoryRoot);
  assert.equal(latest?.content, "later\n");
});

test("captures and resumes a handoff from a Git repository", async (t) => {
  const repositoryRoot = await mkdtemp(join(tmpdir(), "workcontext-cli-test-"));
  t.after(() => rm(repositoryRoot, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet"], { cwd: repositoryRoot });

  const cliEntry = join(dirname(fileURLToPath(import.meta.url)), "index.js");
  const capture = spawnSync(process.execPath, [cliEntry, "capture", "--yes"], {
    cwd: repositoryRoot,
    encoding: "utf8",
    input: [
      "Add a Markdown preview",
      "The panel is implemented",
      "Keep original source links",
      "Removing metadata hurt review",
      "npm test passed",
      "Test a long file",
      "Check code block rendering",
      "",
    ].join("\n"),
  });

  assert.equal(capture.status, 0, capture.stderr);
  const resume = spawnSync(process.execPath, [cliEntry, "resume"], {
    cwd: repositoryRoot,
    encoding: "utf8",
  });

  assert.equal(resume.status, 0, resume.stderr);
  assert.match(resume.stdout, /# WorkContext handoff/);
  assert.match(resume.stdout, /Add a Markdown preview/);
  assert.match(resume.stdout, /npm test passed/);
  assert.match(resume.stderr, /Reading handoff:/);
  assert.match(resume.stderr, /Reading handoff: handoff-/);
});

test("fails explicitly when capture input ends before required answers", async (t) => {
  const repositoryRoot = await mkdtemp(join(tmpdir(), "workcontext-cli-test-"));
  t.after(() => rm(repositoryRoot, { recursive: true, force: true }));
  execFileSync("git", ["init", "--quiet"], { cwd: repositoryRoot });

  const cliEntry = join(dirname(fileURLToPath(import.meta.url)), "index.js");
  const result = spawnSync(process.execPath, [cliEntry, "capture", "--yes"], {
    cwd: repositoryRoot,
    encoding: "utf8",
    input: "Add a Markdown preview\n",
  });

  assert.equal(result.status, 1);
  assert.match(
    result.stderr,
    /Input closed before the handoff questions were complete/,
  );
});
