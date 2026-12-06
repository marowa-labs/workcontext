import assert from "node:assert/strict";
import { test } from "node:test";
import { scanPotentialSecrets } from "./secret-scan.js";

test("reports probable secret types and line numbers without returning values", () => {
  const syntheticSlackToken = ["xoxb", "1234567890", "abcdefghijklmnop"].join(
    "-",
  );
  const syntheticCredential = ["abcdefghijklmnop", "1234"].join("");
  const content = [
    "normal prose",
    `token = ${syntheticSlackToken}`,
    "-----BEGIN OPENSSH PRIVATE KEY-----",
    `api_key: ${syntheticCredential}`,
  ].join("\n");
  const findings = scanPotentialSecrets(content);

  assert.deepEqual(findings, [
    "Slack token (line 2)",
    "private key (line 3)",
    "credential assignment (line 4)",
  ]);
  assert.ok(
    findings.every((finding) => !finding.includes(syntheticSlackToken)),
  );
  assert.ok(
    findings.every((finding) => !finding.includes(syntheticCredential)),
  );
});

test("does not flag ordinary task text", () => {
  assert.deepEqual(
    scanPotentialSecrets(
      "Use the API key from the configured environment.\npassword field is optional.",
    ),
    [],
  );
});
