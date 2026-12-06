# Security Policy

WorkContext is an early-stage project with a website and an experimental,
local CLI. It is not a hosted context service. The published CLI is `0.2.1`,
with optional session observation, reviewed delivery, and native resume for
selected persistent sessions.

## Supported versions

We accept reports about the current `main` branch and the published CLI
packages, `@marowa-labs/workcontext@0.2.1`, `@marowa-labs/workcontext@0.2.0`,
`@marowa-labs/workcontext@0.1.0`, and the earlier
`@marowa-labs/workcontext-cli@0.1.0`, on a best-effort basis. The current
`0.2.1` release is covered on a best-effort basis; we cannot promise a response
or fix timeline.

## Reporting a vulnerability

GitHub private vulnerability reporting is not currently enabled for this
repository. Until it is available, open an issue at the
[issue tracker](https://github.com/marowa-labs/workcontext/issues) with only a
request for a private reporting channel. Do not include vulnerability details,
proof of concept, affected users, or sensitive information in that issue. A
maintainer can follow up privately.

Once private reporting is available, use the **Report a vulnerability** option
on the repository's Security page instead of opening an issue with technical
details. See GitHub's guide to
[private vulnerability reporting](https://docs.github.com/en/code-security/how-tos/report-and-fix-vulnerabilities/configure-vulnerability-reporting/configure-for-a-repository).

We will review reports as capacity allows. We cannot promise a response or fix
timeline.

## Current data and security boundaries

- In the source workflow, session observation is opt-in and reads one selected
  Claude Code or Codex JSONL log. WorkContext keeps up to 40 recent excerpts
  in memory; it does not copy the full transcript. Selected excerpts can be
  included in a checkpoint after the developer reviews and saves it.
- The source workflow can inspect local Git metadata and, when requested, a
  bounded diff for one tracked path. Git is optional; a new project can be
  captured without initializing a repository.
- Checkpoints and recoverable drafts are plain text stored in per-user
  directories by default. An explicitly requested Markdown export can be
  written elsewhere. The CLI does not overwrite existing checkpoint files.
- The local `send`/`receive` workflow communicates only with an authenticated
  receiver on the same machine over loopback. WorkContext itself does not send
  checkpoint or transcript data to an AI service or hosted WorkContext
  service. Native `send --agent` invokes the installed Claude Code CLI or Codex
  App Server to resume a selected session; that agent may send the checkpoint
  to its configured model service and use its normal tools and permissions.
  Install and package-update commands use their package manager and may access
  its configured registries.
- Transcripts, diffs, notes, and paths may contain sensitive information.
  The source CLI has a heuristic scan that warns about some common secret
  patterns. It never redacts on its own; choosing `redact` at review masks
  matches in every section, but the patterns are incomplete. Review content
  before saving, sending, or sharing it; checkpoint files are not encrypted.

These details describe the current implementation, not a guarantee about
future versions.

## Secure use and contribution

- Never commit API keys, passwords, tokens, or other secrets.
- Review checkpoint, draft, and export files before sharing or committing
  them; they are not encrypted.
- Keep dependencies current and report suspected vulnerabilities privately
  using the process above.
- Preserve opt-in observation, data minimization, explicit review, and local
  delivery boundaries. Do not add analytics, hosted data transfer, or broader
  session/repository access without an explicit product decision and clear
  user consent.

## License

This project is licensed under the [MIT License](LICENSE).
