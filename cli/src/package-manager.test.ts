import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import {
  detectPackageManagerFromPaths,
  getPackageManagerCommand,
} from "./package-manager.js";

const cliEntry = join(dirname(fileURLToPath(import.meta.url)), "index.js");

test("detects npm, Bun, and Homebrew installs from their package paths", () => {
  const root = join(tmpdir(), "workcontext-manager-test");
  const npmGlobalRoot = join(root, "npm", "node_modules");
  const bunGlobalRoot = join(root, "bun", "install", "global", "node_modules");
  const packagePath = (...parts: string[]) =>
    join(...parts, "@marowa-labs", "workcontext");

  assert.equal(
    detectPackageManagerFromPaths(packagePath(npmGlobalRoot), {
      npmGlobalRoot,
      bunGlobalRoot,
    }),
    "npm",
  );
  assert.equal(
    detectPackageManagerFromPaths(packagePath(bunGlobalRoot), {
      npmGlobalRoot,
      bunGlobalRoot,
    }),
    "bun",
  );
  assert.equal(
    detectPackageManagerFromPaths(
      join(
        root,
        "Cellar",
        "workcontext",
        "0.1.0",
        "libexec",
        "lib",
        "node_modules",
        "@marowa-labs",
        "workcontext",
      ),
      { npmGlobalRoot, bunGlobalRoot },
    ),
    "brew",
  );
  assert.equal(
    detectPackageManagerFromPaths(join(root, "source", "cli"), {
      npmGlobalRoot,
      bunGlobalRoot,
    }),
    null,
  );
});

test("builds package-manager-specific update and uninstall commands", () => {
  assert.deepEqual(getPackageManagerCommand("npm", "update"), {
    executable: "npm",
    args: ["install", "--global", "@marowa-labs/workcontext@latest"],
  });
  assert.deepEqual(getPackageManagerCommand("bun", "update"), {
    executable: "bun",
    args: ["update", "--global", "--latest", "@marowa-labs/workcontext"],
  });
  assert.deepEqual(getPackageManagerCommand("brew", "update"), {
    executable: "brew",
    args: [
      "reinstall",
      "https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb",
    ],
  });
  assert.deepEqual(getPackageManagerCommand("npm", "uninstall"), {
    executable: "npm",
    args: ["uninstall", "--global", "@marowa-labs/workcontext"],
  });
  assert.deepEqual(getPackageManagerCommand("bun", "uninstall"), {
    executable: "bun",
    args: ["remove", "--global", "@marowa-labs/workcontext"],
  });
  assert.deepEqual(getPackageManagerCommand("brew", "uninstall"), {
    executable: "brew",
    args: ["uninstall", "workcontext"],
  });
});

test("update and upgrade report unsupported source installs without guessing", () => {
  for (const command of ["update", "upgrade"]) {
    const result = spawnSync(process.execPath, [cliEntry, command], {
      encoding: "utf8",
    });

    assert.equal(result.status, 1, result.stderr);
    assert.match(
      result.stderr,
      /Could not identify a supported global installation/,
    );
    assert.match(result.stderr, /npm install --global/);
  }
});

test("uninstall rejects invalid options and does not remove source installs", () => {
  const invalid = spawnSync(
    process.execPath,
    [cliEntry, "uninstall", "--unknown"],
    { encoding: "utf8" },
  );
  assert.equal(invalid.status, 1);
  assert.match(invalid.stderr, /Usage: workcontext uninstall \[--yes\]/);

  const sourceInstall = spawnSync(
    process.execPath,
    [cliEntry, "uninstall", "--yes"],
    { encoding: "utf8" },
  );
  assert.equal(sourceInstall.status, 1);
  assert.match(
    sourceInstall.stderr,
    /Could not identify a supported global installation/,
  );
});
