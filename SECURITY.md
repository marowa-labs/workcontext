# Security Policy

WorkContext is an early-stage project with a website and an experimental,
local-only CLI. It is not a hosted context service. The CLI currently asks the
developer for notes, reads Git branch and changed-path status, and writes a
plain-text Markdown handoff.

## Supported versions

We accept reports about the current `main` branch and the published CLI
packages, `@marowa-labs/workcontext@0.1.0` and the earlier
`@marowa-labs/workcontext-cli@0.1.0`, on a best-effort basis. This project does
not offer a production security SLA.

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

- `workcontext capture` asks the developer to enter checkpoint notes and runs
  Git commands to find the repository, branch, and changed paths.
- Git may inspect working files to calculate status. The handoff includes Git
  metadata and user-entered notes, not source-file contents.
- Handoffs are plain Markdown saved under `.workcontext/handoffs/` or at a
  path selected with `--output`. The CLI does not overwrite existing files.
- The CLI does not read coding-agent conversations, call an AI service, or send
  runtime data over the network.
- Notes and changed paths can still reveal sensitive information. Review the
  output before sharing or committing it, and do not enter credentials or
  secrets.

These details describe the current CLI prototype, not a guarantee about future
features.

## Secure use and contribution

- Never commit API keys, passwords, tokens, or other secrets.
- Review handoff files before sharing or committing them; they are not
  encrypted.
- Keep dependencies current and report suspected vulnerabilities privately
  using the process above.
- Do not add data collection, session capture, or network transmission without
  an explicit product decision and clear user consent.

## License

This project is licensed under the [MIT License](LICENSE).
