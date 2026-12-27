# WorkContext

When Claude Code or Codex stops, the next session starts without the goal, the
decisions, or the attempts that already failed. WorkContext writes a local
Markdown checkpoint that you review yourself. There is no model call. The next
session can continue from the recorded state instead of repeating dead ends.

**Zero-LLM. Local-first. Human-reviewed.** Checkpoints stay on your machine
until you choose to resume, paste, or send them.

## See it in 30 seconds

The published CLI can draft this checkpoint from named notes:

```bash
npx --yes @marowa-labs/workcontext --version
npx --yes @marowa-labs/workcontext capture --dir . --task refresh-auth --json demo/refresh-auth.json --preview
```

Record the same flow as a terminal GIF with [VHS](https://github.com/charmbracelet/vhs):

```bash
vhs demo/workcontext.tape
```

The tape writes `demo/workcontext.gif`. It uses only the published CLI commands
above, plus `capture --yes` and `resume`.

## What a checkpoint looks like

This excerpt is from a real `workcontext capture` run. The CLI writes the full
Markdown file, including Git snapshot metadata when a repository is present:

```markdown
# WorkContext handoff

## Objective

Reject expired refresh tokens in the auth flow.

## Current state

verifyToken exists. The expired-token assertion in auth.test.ts still fails.

## Decisions and constraints

Keep jose for Edge runtime compatibility. Do not change the public session cookie API.

## Tried or rejected

Increasing the cookie lifetime did not fix validation. Expired tokens were still accepted.

## Validation performed

npm test
Expired token was accepted.

## Next action

Add the expiry comparison in verifyToken and rerun the expired-token test.
```

Goal, decision, failed attempt, and next step stay in one file the next agent
can read.

## Try the CLI

Requires Node.js 20.9 or later. Git is optional.

One command, no global install:

```bash
npx --yes @marowa-labs/workcontext --help
```

Install globally with npm, Bun, or Homebrew:

```bash
npm install --global @marowa-labs/workcontext
bun add --global @marowa-labs/workcontext
brew install https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb
```

On macOS or Linux you can also use the shell installer:

```bash
curl -fsSL https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.sh | sh
```

Then, in a project:

```bash
workcontext capture --dir . --task refresh-auth
workcontext list --all
workcontext resume --task refresh-auth
```

`npx @marowa-labs/workcontext` runs the published package. The `bin` entry is
`workcontext` → `dist/index.js`.

## Continue a Claude Code or Codex session

- `workcontext watch --dir <project>` lets you select a Claude Code or Codex
  session log. Type `save` when you want to draft and review a checkpoint.
  WorkContext does not detect agent shutdown automatically.
- `workcontext capture --dir <project> --session <file.jsonl>` drafts once from
  a selected transcript. Manual notes and `--json` also work. Git is optional.
- `workcontext resume` prints the saved Markdown. For local transfer, the
  receiving agent runs `workcontext receive --name <label>` and the sender runs
  `workcontext send`.
- `workcontext send --agent claude` or `workcontext send --agent codex` starts
  a new turn in a selected persistent session after review. It does not attach
  to an arbitrary active terminal.

Observation is opt-in and keeps up to 40 recent excerpts in memory. The raw
transcript is not copied, but selected excerpts can appear in the saved
checkpoint.

See the [CLI guide](cli/README.md) for review controls, storage locations, and
source-checkout steps. The website docs are at
[workcontext.me/docs](https://www.workcontext.me/docs).

## Claude Code plugin

The repository includes a Claude Code plugin with an explicit
`/workcontext:save` skill. It drafts a checkpoint from the current session,
shows the WorkContext CLI preview, and saves only after you approve. It does
not inspect transcript files or install the CLI for you.

Install the WorkContext CLI first. Nothing is captured or saved unless you
invoke the skill.

To try the checkout without installing the plugin:

```bash
claude --plugin-dir .
```

To keep it installed:

```text
/plugin marketplace add marowa-labs/workcontext
/plugin install workcontext@workcontext
```

The command appears as `/workcontext:save` while the plugin is enabled. Review
the plugin instructions and the checkpoint preview before approving a save.

## Notes and limits

- **Published package:** `@marowa-labs/workcontext@0.2.2`. Confirm with
  `workcontext --version`.
- **Previous package name:** `@marowa-labs/workcontext-cli@0.1.0` remains
  available for older instructions. Use `@marowa-labs/workcontext` for current
  installs.
- **Review before sharing.** Session suggestions are heuristic. Check file
  progress, test results, and the next action yourself.
- **Secrets.** A heuristic scan flags some common secret patterns. Detection is
  incomplete. Review every checkpoint before saving or sending. Checkpoint
  files are not encrypted. During interactive review, `redact` can remove
  paths, a selected diff, or evidence lines. The current source CLI can also
  mask some detected secret patterns; the published `0.2.2` package warns and
  does not mask values.
- **Delivery limits.** Local `send`/`receive` needs a waiting receiver in the
  same project and OS user environment. Native resume starts a new turn in a
  selected persistent Claude Code or Codex session. Neither path moves
  uncommitted source edits by itself.
- **License:** MIT.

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

Feedback on the handoff format, documentation, accessibility, and tests with
real coding workflows is welcome. Read the [contribution guide](CONTRIBUTING.md)
before opening a pull request and follow the [Code of Conduct](CODE_OF_CONDUCT.md).
For vulnerability reports, see [SECURITY.md](SECURITY.md).

## License

WorkContext is available under the [MIT License](LICENSE).
