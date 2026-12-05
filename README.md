# WorkContext

<p align="center">
  <img src="public/images/workcontext-handoff.svg" alt="Illustration of WorkContext turning developer-entered notes and Git metadata into a reviewable Markdown handoff to paste into another coding agent." width="100%" />
</p>

WorkContext is a free, open-source project exploring a focused problem: carrying
the important state of an AI-assisted coding task between sessions and coding
agents.

The experimental CLI creates a local, human-reviewed Markdown checkpoint from
notes you enter and Git metadata. It is a handoff tool, not a coding agent, and
does not yet integrate directly with other agents.

## What the CLI does

- `workcontext capture [--output <path.md>]` asks for the goal, current state,
  decisions, attempts, validation, next action, and open questions.
- It records the repository name, Git branch, and changed-path status, then
  saves a Markdown handoff under `.workcontext/handoffs/` by default.
- `workcontext list` lists saved handoffs; `workcontext resume [path.md]`
  prints the latest one or a Markdown file you specify.
- `workcontext update` and `workcontext upgrade` update a recognized global
  install; `workcontext uninstall` removes it after confirmation.
- `workcontext uninstall --yes` (or `-y`) confirms non-interactively.
- The first bare `workcontext` launch shows a one-time welcome and lists
  supported agent CLI commands found on `PATH`. It checks command availability
  only; it does not connect to an agent or inspect its settings or sessions.
- `workcontext`, `workcontext help`, `workcontext --help`, and `workcontext -h`
  show help; `workcontext --version` and `workcontext -v` print the CLI version.
- Existing handoff files are not overwritten.

The notes are user-entered; the Git snapshot contains branch and changed-path
metadata, not source-file contents. Git may inspect working files to calculate
status. The CLI does not capture agent conversations, call an AI service, or
send runtime data over the network. Handoff files are plain text; review them
before sharing or committing them.

## Project status

- **Stage:** early testing; the CLI is an experimental prototype.
- **License:** MIT.
- **Current published package:** `@marowa-labs/workcontext@0.1.0`.
- **Previous package name:** `@marowa-labs/workcontext-cli@0.1.0` remains available.
- **Integrations:** no native coding-agent or app integrations.

## Install and try the CLI

The current npm package is:

```bash
npm install --global @marowa-labs/workcontext
bun add --global @marowa-labs/workcontext
```

On macOS or Linux, you can also install with the shell installer:

```bash
curl -fsSL https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.sh | sh
```

The older `@marowa-labs/workcontext-cli` package remains published for users
following earlier instructions. The shell installer, Homebrew formula, and
PowerShell installer target the current package. See the
[CLI guide](cli/README.md) for prerequisites and source-checkout steps.

After installing, run these commands inside a Git repository:

```bash
workcontext capture
workcontext list
workcontext resume
workcontext --help
workcontext --version
```

For package maintenance, the source also supports `workcontext update`,
`workcontext upgrade`, and `workcontext uninstall [--yes]`. The published
`0.1.0` package does not include these commands or the first-run welcome;
they will be available in a later release.

## Run the website locally

Requirements: Node.js 20.9 or later and npm.

```bash
git clone https://github.com/marowa-labs/workcontext.git
cd workcontext
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). These commands run the
website; they do not install the WorkContext CLI.

Useful checks:

```bash
npm run lint
npm run typecheck
npm run build
npm run cli:test
```

The CLI has separate dependencies; run `npm ci` from `cli/` before its test
script if you have not installed them yet.

## Contributing

The project is open to thoughtful contributions, especially feedback on the
handoff format, documentation, accessibility, and tests with real coding
workflows. Read the [contribution guide](CONTRIBUTING.md) before opening a pull
request and follow the [Code of Conduct](CODE_OF_CONDUCT.md). For vulnerability
reports, see [SECURITY.md](SECURITY.md).

## License

WorkContext is available under the [MIT License](LICENSE).
