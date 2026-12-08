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

const dollarPassword = ["", "ecr3t-FAKE"].join("$");
const atPassword = ["p", "ss", "word"].join("@");

test("masks URL passwords that start with $ or contain @, and skips placeholders", () => {
  const dollar = `postgres://user:${dollarPassword}@host/db`;
  const embedded = `postgres://user:${atPassword}@host/db`;
  const both = `postgres://user:${dollarPassword}@mid@host/db`;

  assert.deepEqual(scanPotentialSecrets([dollar, embedded, both].join("\n")), [
    "connection URL password (line 1)",
    "connection URL password (line 2)",
    "connection URL password (line 3)",
  ]);

  const redacted = redactPotentialSecrets([dollar, embedded, both].join("\n"));
  for (const value of [dollarPassword, atPassword, "ss@word", "$ecr3t"])
    assert.ok(!redacted.includes(value), `leaked ${value}`);
  assert.match(
    redacted,
    /postgres:\/\/user:\[redacted connection URL password\]@host\/db/,
  );
  assert.match(
    redacted,
    /postgres:\/\/user:\[redacted connection URL password\]@host\/db\npostgres:\/\/user:\[redacted connection URL password\]@host\/db$/,
  );
  assert.equal(redacted.split("@host/db").length - 1, 3);

  assert.deepEqual(
    scanPotentialSecrets(
      "postgres://user:<password>@host\npostgres://user:${DB_PASSWORD}@host\nssh://git@github.com/org/repo",
    ),
    [],
  );
});

test("masks JSON credential fields and *_SECRET= environment names", () => {
  const jsonPassword = ["hunter", "2fake"].join("");
  const content = [
    `{"password": "${jsonPassword}", "token": "faketoken"}`,
    `{"passwd": "s3cret1", "api_key": "${fake.credential}", "secret": "s3cret2"}`,
    `CLIENT_SECRET=${fake.credential}`,
    `AWS_SECRET_ACCESS_KEY=${fake.credential}`,
    `SECRET_KEY="${fake.credential}"`,
  ].join("\n");

  assert.deepEqual(scanPotentialSecrets(content), [
    "JSON credential (line 1)",
    "JSON credential (line 2)",
    "environment secret (line 3)",
    "environment secret (line 4)",
    "environment secret (line 5)",
  ]);

  const redacted = redactPotentialSecrets(content);
  for (const value of [jsonPassword, "faketoken", "s3cret1", "s3cret2", fake.credential])
    assert.ok(!redacted.includes(value), `leaked ${value}`);
  assert.match(redacted, /"password": "\[redacted JSON password\]"/);
  assert.match(redacted, /"token": "\[redacted JSON token\]"/);
  assert.match(redacted, /CLIENT_SECRET=\[redacted environment secret\]/);
  assert.match(redacted, /AWS_SECRET_ACCESS_KEY=\[redacted environment secret\]/);
  assert.deepEqual(
    scanPotentialSecrets('{"name": "token", "hint": "password field is optional"}'),
    [],
  );
});

test("already-redacted placeholders do not trigger any detector", () => {
  const jsonPassword = ["hunter", "2fake"].join("");
  const original = [
    `{"password": "${jsonPassword}", "token": "faketoken"}`,
    `{"api_key": "${fake.credential}"}`,
    `CLIENT_SECRET=${fake.credential}`,
    `postgres://demo:${fake.urlPassword}@localhost:5432/app`,
    `Authorization: Bearer ${fake.bearer}`,
    fake.github,
  ].join("\n");
  const redacted = redactPotentialSecrets(original);
  assert.deepEqual(scanPotentialSecrets(redacted), []);
  assert.equal(redactPotentialSecrets(redacted), redacted);
  for (const value of [jsonPassword, "faketoken", fake.credential, fake.urlPassword, fake.bearer, fake.github]) {
    assert.ok(!redacted.includes(value), `leaked ${value}`);
  }

  const placeholders = [
    "[redacted private key]",
    "[redacted GitHub token]",
    "[redacted Slack token]",
    "[redacted AWS access key]",
    "[redacted OpenAI-style key]",
    "[redacted Stripe-style key]",
    "postgres://demo:[redacted connection URL password]@localhost/db",
    "Authorization: Bearer [redacted Bearer token]",
    "[redacted JWT]",
    `"password": "[redacted JSON password]"`,
    `"api_key": "[redacted JSON api_key]"`,
    `"access_token": "[redacted JSON access_token]"`,
    `"secret": "[redacted JSON secret]"`,
    `"token": "[redacted JSON token]"`,
    `"passwd": "[redacted JSON passwd]"`,
    "CLIENT_SECRET=[redacted environment secret]",
    "api_key: [redacted credential assignment]",
  ].join("\n");
  assert.deepEqual(scanPotentialSecrets(placeholders), []);
  assert.equal(redactPotentialSecrets(placeholders), placeholders);

  // A real credential beside a placeholder, and a value that only contains
  // the word "redacted", are still detected.
  assert.deepEqual(
    scanPotentialSecrets(
      [
        `"password": "[redacted JSON password]"`,
        `{"token": "${jsonPassword}"}`,
        `{"secret": "notredactedsecret"}`,
      ].join("\n"),
    ),
    ["JSON credential (line 2)", "JSON credential (line 3)"],
  );
  const maskedBeside = redactPotentialSecrets(
    [
      `"password": "[redacted JSON password]"`,
      `{"token": "${jsonPassword}"}`,
    ].join("\n"),
  );
  assert.match(maskedBeside, /"password": "\[redacted JSON password\]"/);
  assert.match(maskedBeside, /"token": "\[redacted JSON token\]"/);
  assert.ok(!maskedBeside.includes(jsonPassword));
  assert.deepEqual(scanPotentialSecrets(maskedBeside), []);
});

test("masks a final PEM body line shorter than 16 characters", () => {
  const shortLine = "abcd+/=";
  const block = [
    "-----BEGIN OPENSSH PRIVATE KEY-----",
    "FAKEFAKEFAKEFAKEFAKEFAKEFAKEFAKE",
    shortLine,
    "-----END OPENSSH PRIVATE KEY-----",
  ].join("\n");
  assert.deepEqual(scanPotentialSecrets(block), ["private key (line 1)"]);
  const redacted = redactPotentialSecrets(block);
  assert.equal(redacted, "[redacted private key]");
  assert.ok(!redacted.includes(shortLine));
  assert.ok(!redacted.includes("BEGIN"));
  assert.ok(!redacted.includes("END"));
});

function assertScanAndRedactFast(content: string, label: string, limit = 200) {
  const start = performance.now();
  const findings = scanPotentialSecrets(content);
  const redacted = redactPotentialSecrets(content);
  const elapsed = performance.now() - start;
  assert.ok(
    elapsed < limit,
    `${label}: ${content.length} bytes took ${elapsed.toFixed(1)} ms`,
  );
  return { findings, redacted, elapsed };
}

test("scans long pathological inputs quickly, including a@a@a… runs", () => {
  const dotted = "a.".repeat(40 * 1024);
  const atRun = "a@".repeat(40 * 1024);
  const urlAt = "https://user:" + "a@".repeat(40 * 1024) + "host/db";
  const envRun = "A_".repeat(40 * 1024);
  const quotes = '"'.repeat(80 * 1024);

  assert.equal(dotted.length, 80 * 1024);
  assert.equal(atRun.length, 80 * 1024);

  assert.deepEqual(assertScanAndRedactFast(dotted, "a.a.a…").findings, []);
  assert.deepEqual(assertScanAndRedactFast(atRun, "a@a@a…").findings, []);
  assert.deepEqual(assertScanAndRedactFast(envRun, "A_A_A…").findings, []);
  assert.deepEqual(assertScanAndRedactFast(quotes, "quotes").findings, []);

  const url = assertScanAndRedactFast(urlAt, "https://user:a@a@a…");
  assert.deepEqual(url.findings, ["connection URL password (line 1)"]);
  assert.ok(!url.redacted.includes("a@a@"));
  assert.match(
    url.redacted,
    /^https:\/\/user:\[redacted connection URL password\]@host\/db$/,
  );
  assert.match(
    redactPotentialSecrets(
      `postgres://demo:${fake.urlPassword}@localhost:5432/app`,
    ),
    /postgres:\/\/demo:\[redacted connection URL password\]@localhost:5432\/app/,
  );
});
