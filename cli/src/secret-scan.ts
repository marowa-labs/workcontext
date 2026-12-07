const detectors: Array<
  [label: string, pattern: RegExp, replace?: (...match: string[]) => string]
> = [
  [
    "private key",
    /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----(?:\r?\n[A-Za-z0-9+/=]{16,})*(?:\r?\n[A-Za-z0-9+/=]{1,15})?(?:\r?\n-----END (?:RSA |EC |OPENSSH )?PRIVATE KEY-----)?/g,
  ],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g],
  ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["OpenAI-style key", /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g],
  ["Stripe-style key", /\b(?:sk|rk)_(?:live|test)_[A-Za-z0-9]{10,}\b/g],
  [
    "connection URL password",
    // Bound the scheme and take the last @ before the host so passwords may
    // contain @ or start with $ without quadratic backtracking.
    /\b([a-z][a-z0-9+.-]{0,31}:\/\/[^\s:/@]+:)(?![<{[]|\$\{)([^\s/]*)(?=@[^\s/@])/gi,
    (_match, prefix) => prefix + "[redacted connection URL password]",
  ],
  [
    "Bearer token",
    /\bBearer\s+(?!eyJ[A-Za-z0-9_-]{7,}\.)[A-Za-z0-9._~+/-]{20,}=*/gi,
    () => "Bearer [redacted Bearer token]",
  ],
  [
    "JWT",
    /\beyJ[A-Za-z0-9_-]{7,}\.eyJ[A-Za-z0-9_-]{7,}\.[A-Za-z0-9_-]{8,}/g,
  ],
  [
    "JSON credential",
    /"((?:api[_-]?key|access[_-]?token|passwd|password|secret|token))"\s*:\s*"((?:\\.|[^"\\]){6,})"/gi,
    (_match, key) => `"${key}": "[redacted JSON ${key}]"`,
  ],
  [
    "environment secret",
    /\b(?:[A-Z][A-Z0-9_]{0,63})?SECRET[A-Z0-9_]{0,64}\s*=\s*["'`]?([A-Za-z0-9+/_=-]{12,})/g,
    (match, value) =>
      match.slice(0, match.length - value.length) +
      "[redacted environment secret]",
  ],
  [
    "credential assignment",
    /\b(?:api[_-]?key|access[_-]?token|secret|password)\b\s*[:=]\s*["'`]?([A-Za-z0-9+/_=-]{12,})/gi,
    (match, value) =>
      match.slice(0, match.length - value.length) +
      "[redacted credential assignment]",
  ],
];

export function scanPotentialSecrets(content: string): string[] {
  const findings = new Set<string>();
  const lines = content.split(/\r?\n/);
  for (const [label, pattern] of detectors) {
    for (let index = 0; index < lines.length; index += 1) {
      pattern.lastIndex = 0;
      if (pattern.test(lines[index]!)) findings.add(`${label} (line ${index + 1})`);
    }
  }
  return [...findings].sort((left, right) => {
    const leftLine = Number(/\(line (\d+)\)$/.exec(left)?.[1]);
    const rightLine = Number(/\(line (\d+)\)$/.exec(right)?.[1]);
    return leftLine - rightLine;
  });
}

// Masks the same patterns scanPotentialSecrets reports. Surrounding text is
// kept, so the checkpoint stays readable. Detection is heuristic and incomplete.
export function redactPotentialSecrets(content: string): string {
  let redacted = content;
  for (const [label, pattern, replace] of detectors) {
    redacted = redacted.replace(
      pattern,
      replace ?? (() => `[redacted ${label}]`),
    );
  }
  return redacted;
}
