# WorkContext

<p align="center">
  <img src="public/images/workcontext-handoff.svg" alt="Illustration of WorkContext turning selected coding-session evidence and developer notes into a reviewed Markdown handoff." width="100%" />
</p>

WorkContext is a free, open-source project exploring a focused problem: carrying
the important state of an AI-assisted coding task between sessions and coding
agents.

The CLI release (`0.2.2`) can draft a Markdown checkpoint from a
selected Claude Code or Codex session, notes, and optional Git evidence. Review
it, save it outside the worktree, then resume manually or deliver it to a local
waiting receiver, or start a new turn in a selected Claude Code or Codex
session.

## Try the CLI

Install the published CLI with npm or Bun, or build it from `cli/` with
`npm ci` and `npm run build`.

- Run `workcontext watch --dir <project>` to select a source session. Type
  `save` when you want to draft and review a checkpoint; WorkContext does not
  detect agent shutdown automatically.
- Use `workcontext capture --dir <project> --task <name>` for a manual
  checkpoint. Git is optional. Scripts can provide named fields via
  `--json`.
- Use `workcontext list --all` to find saved work. `workcontext resume` prints
  the continuation instructions. For direct local transfer, the receiving
  agent runs `workcontext receive --name <label>` and the sender runs
  `workcontext send`.
- For native continuation, `workcontext send --agent claude` or
  `workcontext send --agent codex` starts a new turn in a selected persistent
  session after review. It does not attach to an arbitrary active terminal.
- Observation is opt-in and keeps up to 40 recent excerpts in memory. The raw
  transcript is not copied, but selected excerpts can appear in the saved
  checkpoint. A heuristic warning flags some common secret patterns but does
  not redact them. Review or redact sensitive content before saving or sending.
- See the [CLI guide](cli/README.md) for review controls, storage locations,
  installation, and release differences.

## Project status

- **Stage:** early testing; the CLI is an experimental prototype.
- **License:** MIT.
- **Current published package:** `@marowa-labs/workcontext@0.2.2`.
- **Previous published release:** `@marowa-labs/workcontext@0.2.1`.
- **Previous package name:** `@marowa-labs/workcontext-cli@0.1.0` remains available.
- **Source adapters:** selected Claude Code and Codex JSONL logs, local delivery to a waiting agent, and native resume of selected persistent sessions.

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

The installed public package is version `0.2.2`; Git is optional and new
project folders are supported.

After installing the published package, run:

```bash
workcontext capture
workcontext list
workcontext resume
workcontext --help
workcontext --version
```

The CLI also has `sessions`, `watch`, `receive`, `send`, `update`, and
`uninstall` commands. Update works for supported global npm, Bun, and Homebrew
installs; source and linked installs should be managed directly.

## Claude Code plugin (experimental)

The repository includes a small Claude Code plugin with an explicit
`/workcontext:save` skill. It drafts a checkpoint from the current session,
shows the WorkContext CLI preview, and saves only after you approve. It does
not inspect transcript files or install the CLI for you.

Install the WorkContext CLI first. The plugin is opt-in: nothing is captured
or saved unless you invoke it.

To try the checkout without installing it:

```bash
claude --plugin-dir .
```

To keep it installed, register this repository as a one-plugin marketplace and
install it:

```text
/plugin marketplace add marowa-labs/workcontext
/plugin install workcontext@workcontext
```

In either case the command appears as `/workcontext:save` while the plugin is
enabled. Review the plugin instructions and the checkpoint preview before
approving a save.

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
