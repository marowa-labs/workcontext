import assert from "node:assert/strict";
import { test } from "node:test";
import { redactPotentialSecrets, scanPotentialSecrets } from "./secret-scan.js";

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

// Obviously fake values, assembled so source scanners do not flag this file.
const fake = {
  stripe: ["sk", "live", "FAKEFAKEFAKEFAKEFAKE1234"].join("_"),
  stripeTest: ["sk", "test", "FAKEFAKEFAKEFAKEFAKE1234"].join("_"),
  urlPassword: "notarealpw",
  jwt: [
    "eyJhbGciOiJub25lIiwidHlwIjoiRkFLRSJ9",
    "eyJzdWIiOiJkZW1vLXVzZXIiLCJmYWtlIjp0cnVlfQ",
    "FAKESIGNATUREFAKESIGNATURE",
  ].join("."),
  bearer: "FAKETOKENFAKETOKENFAKETOKEN1234",
  openai: ["sk", "test", "FAKEFAKEFAKEFAKEFAKE1234"].join("-"),
  github: ["ghp", "FAKEFAKEFAKEFAKEFAKEFAKE12"].join("_"),
  aws: "AKIAFAKEFAKEFAKE1234",
  credential: "abcdefghijklmnop1234",
};

test("detects Stripe-style keys, connection URL passwords, Bearer tokens, and JWTs", () => {
  const content = [
    `STRIPE_KEY=${fake.stripe}`,
    `restricted ${fake.stripeTest}`,
    `DATABASE_URL=postgres://demo:${fake.urlPassword}@localhost:5432/app`,
    `Authorization: Bearer ${fake.bearer}`,
    `cookie jwt ${fake.jwt}`,
    `Authorization: Bearer ${fake.jwt}`,
  ].join("\n");

  assert.deepEqual(scanPotentialSecrets(content), [
    "Stripe-style key (line 1)",
    "Stripe-style key (line 2)",
    "connection URL password (line 3)",
    "Bearer token (line 4)",
    "JWT (line 5)",
    "JWT (line 6)",
  ]);
});

test("does not flag URLs without passwords or ordinary Bearer and JWT prose", () => {
  assert.deepEqual(
    scanPotentialSecrets(
      [
        "https://example.com/docs and http://localhost:3000/path",
        "ssh://git@github.com/org/repo and https://user@example.com/",
        "postgres://user:<password>@host and postgres://user:${DB_PASSWORD}@host",
        "Use Bearer authentication; a JWT is a signed token.",
        "sk_live keys start with a prefix",
      ].join("\n"),
    ),
    [],
  );
});

test("redacts every detected pattern, keeps surrounding text, and is idempotent", () => {
  const content = [
    `objective: deploy with ${fake.openai}`,
    `${fake.github} ${fake.aws} ${fake.stripe}`,
    `DATABASE_URL=postgres://demo:${fake.urlPassword}@localhost:5432/app`,
    `Authorization: Bearer ${fake.bearer}`,
    `Authorization: Bearer ${fake.jwt}`,
    `bare ${fake.jwt}`,
    `api_key: ${fake.credential}`,
    "-----BEGIN OPENSSH PRIVATE KEY-----",
    "FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE",
    "-----END OPENSSH PRIVATE KEY-----",
    "next: run npm test",
  ].join("\n");
  const redacted = redactPotentialSecrets(content);

  for (const value of [
    ...Object.values(fake).filter((value) => value !== fake.stripeTest),
    "FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE",
  ])
    assert.ok(!redacted.includes(value), `leaked ${value}`);
  assert.deepEqual(scanPotentialSecrets(redacted), []);
  assert.equal(redactPotentialSecrets(redacted), redacted);
  assert.match(redacted, /^objective: deploy with /);
  assert.match(redacted, /postgres:\/\/demo:\[redacted connection URL password\]@localhost:5432\/app/);
  assert.match(redacted, /Authorization: Bearer \[redacted /);
  assert.match(redacted, /api_key: \S*\[redacted credential assignment\]/);
  assert.match(redacted, /next: run npm test$/);
  assert.equal(
    redactPotentialSecrets("Nothing sensitive here."),
    "Nothing sensitive here.",
  );
});

test("scans a long dotted run like a.a.a… quickly", () => {
  const content = "a.".repeat(40 * 1024);
  assert.equal(content.length, 80 * 1024);
  const start = performance.now();
  const findings = scanPotentialSecrets(content);
  const elapsed = performance.now() - start;
  assert.deepEqual(findings, []);
  assert.ok(
    elapsed < 200,
    `scan of ${content.length} bytes took ${elapsed.toFixed(1)} ms`,
  );
  assert.match(
    redactPotentialSecrets(
      `postgres://demo:${fake.urlPassword}@localhost:5432/app`,
    ),
    /postgres:\/\/demo:\[redacted connection URL password\]@localhost:5432\/app/,
  );
});
