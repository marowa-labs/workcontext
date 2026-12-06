const detectors: Array<[string, RegExp]> = [
  ["private key", /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g],
  ["GitHub token", /\b(?:gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g],
  ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/g],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["OpenAI-style key", /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/g],
  [
    "credential assignment",
    /\b(?:api[_-]?key|access[_-]?token|secret|password)\b\s*[:=]\s*["'`]?([A-Za-z0-9+/_=-]{12,})/gi,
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
