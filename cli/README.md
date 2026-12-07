# WorkContext CLI

Use a reviewed checkpoint to continue a coding task in another agent. These commands describe the published CLI version `0.2.2`. Use `workcontext --version` to check which CLI you are running.

## Ask your coding agent

Use the source build in the same working folder. Paste either prompt directly into the agent.

**Before the first agent stops**

> Save this task before you stop. Use WorkContext to draft a named checkpoint with the files you edited, what is still unfinished, the last test result, and the next concrete step. Show me the draft for review, then save it after I approve and give me its ID.

**In the new agent after an unexpected stop**

> The previous agent stopped without saving. Recover its work with WorkContext in this project. Show me the candidate sessions and their task previews if the choice is unclear. Use the selected transcript to draft a checkpoint, verify its claims against the files, and tell me the first concrete next step.

If the checkpoint was already saved, give the new agent its ID and ask it to resume that checkpoint.

## Continue an interrupted task

1. In the project, run `workcontext watch` and choose the source session. The picker looks for Claude Code project logs and the last seven days of Codex session directories. To use an older session, a custom location, or an exported transcript, pass `--session /path/to/session.jsonl`. You can also run `capture --session file.jsonl` after the source agent exits if its transcript still exists.
2. Enter `save` when the agent stops. WorkContext drafts fields from recent public messages and tool events. It quotes evidence and prompts for missing actionable detail. Review the objective, file progress, blocker, and next step. Choose `edit` to replace a field or `redact` to remove paths, the selected diff, or evidence lines. Check suggested fields too, since they can quote the same evidence.
3. Type `save` at the review prompt to write the checkpoint. During observation, `pause` skips new events until `resume`, `clear` forgets the current window, and `stop` exits. WorkContext keeps up to 40 excerpts in memory, starting from the last MiB of the selected transcript. Closing the observer discards the buffer. The source agent controls its own transcript retention. Unsaved editor buffers and events absent from the selected log are unavailable.
4. In the target session, ask the agent to run **`workcontext receive --name auth-review` as a foreground shell tool call** in the same project and wait for its output. In another terminal, run `workcontext send`, choose that receiver's ID, review the destination and content, then type `send`. The checkpoint arrives as the result of the waiting tool call. A receipt confirms local delivery, not model comprehension. If the agent cannot wait, has already hit its limit, or lives on another machine, use `workcontext resume` and paste the output or export a file.

Discovery and observation are opt-in. `workcontext sessions --dir folder` lists recent matching logs. The first-run welcome checks installed command names. Local receiver delivery uses an authenticated loopback connection within one OS user environment. WorkContext does not request agent credentials; native resumption uses the authentication and permissions already configured in the selected agent.

## Resume a selected Claude Code or Codex session

The source build can send a reviewed checkpoint as a new turn in a selected persistent agent session:

```sh
workcontext send --agent claude
workcontext send --agent codex
```

In an interactive terminal, WorkContext lists matching Claude sessions or Codex CLI threads for the selected project. To select explicitly, pass a Claude transcript path or Codex thread ID:

```sh
workcontext send --agent claude --session /path/to/session.jsonl
workcontext send --agent codex --session thread-id
```

WorkContext displays the checkpoint and destination before requiring the exact confirmation `send`. `--yes` skips that WorkContext confirmation for automation; it does not grant permissions to the agent. Codex command and file-change approvals still require interactive confirmation, and unsupported or additional-permission requests are declined in this version. Claude Code uses its installed CLI and existing configuration.

This resumes a selected persistent conversation and starts a new agent turn; it does not attach to or take control of an arbitrary already-running terminal or foreground agent process. The selected session must belong to the chosen project. After delivery, Claude Code or Codex may use its normal model service, credentials, tools, network access, and permissions. Review the content before sending and check the agent's own approval prompts. A Windows acceptance check verified the reply in a live Codex thread. A second check used the installed Claude Code client and a local test provider to verify that the resumed turn included both the prior conversation and the reviewed checkpoint. Hosted Claude continuation and native macOS execution remain unverified.

## Capture without a transcript

Run `workcontext capture --dir "/path/to/project" --task auth`. From an interactive shell outside Git, the CLI asks which directory to use. New projects work before Git initialization. A local Git repo contributes its branch, revision, and changed-path status. Do not infer completion from Git status alone. Add `--diff src/auth.ts` to include a bounded, reviewable excerpt of the tracked changes against HEAD for that path.

Agents and scripts can supply named JSON fields, including multiline text. Save the following as `notes.json` outside the project if you prefer:

```json
{
  "objective": "Fix expiration checks in the refresh flow",
  "currentState": "verifyToken is implemented. The expired-token assertion fails.",
  "files": "auth.ts: verifyToken complete pending validation. auth.test.ts: expiration mock blocked.",
  "decisions": "Use jose for Edge runtime compatibility.",
  "tried": "Changing the cookie lifetime did not fix token validation.",
  "validation": "npm test\nExpired token was accepted.",
  "nextAction": "Inspect the expiration mock in auth.test.ts and rerun npm test.",
  "openQuestions": "Does the same failure occur at the exact expiry boundary?"
}
```

```sh
workcontext capture --dir . --task auth --json notes.json --preview
workcontext capture --dir . --task auth --json notes.json --yes
workcontext list --task auth
workcontext resume --task auth
```

`--json -` reads one JSON object from stdin. Interactive review supports corrections before persistence. Scripts must explicitly authorize writes with `--yes`. A later capture takes a fresh snapshot. Seven positional lines are supported for older callers with `--yes`; use named JSON for multiline answers.

During interactive capture, enter `/draft` at a question, or choose `draft` during review, to see the current named fields. Typing `save draft` explicitly persists those fields as a private JSON draft. Resume with the printed `capture --json` command. Pausing observation and keeping a draft are independent. The draft contains only the fields shown. A saved draft stays available until you delete that file.

For structured per-file state, replace the `files` string with a `fileProgress` array. Each entry needs a `path` and a `status` of `complete`, `partial`, `blocked`, or `unverified`. Optional fields are `symbol`, `evidence`, and `nextAction`. Example:

```json
{"path":"auth.test.ts","symbol":"expiredToken","status":"blocked","evidence":"expiration test fails","nextAction":"Fix the time mock"}
```

## Storage, history, and portability

| System | Default checkpoint directory |
| --- | --- |
| Windows | `%USERPROFILE%\.workcontext\handoffs\` |
| Linux and WSL | `$XDG_DATA_HOME/workcontext/handoffs/` or `~/.local/share/workcontext/handoffs/` |
| macOS, including Homebrew | `~/Library/Application Support/WorkContext/handoffs/` |

An absolute `WORKCONTEXT_HOME` overrides the application data location. The Windows and WSL stores are independent. Within a store, a directory key identifies the project's canonical local path. Dated Markdown files contain a versioned metadata record with checkpoint ID, task, parent, capture time, and available Git identity. Capture never overwrites an existing Markdown file.
Each project has its own subdirectory below the listed handoffs directory.

- `list --all` locates centrally registered handoffs from any directory. `list --dir folder` also finds legacy checkpoints still in that project's `.workcontext/handoffs/`.
- `resume` selects by capture time in the current branch. Use `--task name` when several tasks exist, an explicit checkpoint ID for older work, or `resume "/path/to/note.md"` for a transferred file.
- `capture --output "/path/to/note.md"` writes to that explicit destination. A local pointer keeps the export discoverable while it remains at that path.
- Resume compares the observed workspace with the checkpoint and prints a warning on detectable drift. The recipient must still inspect the named files, confirm uncommitted changes are available, and rerun the recorded check. Markdown alone cannot move missing source edits.
- `receive --dir folder --name label` waits once. A shell-capable agent can call it directly. For automation, use `send --dir folder --to receiver-id --yes`. WorkContext only delivers to a receiver that proves it is still listening. Closing or cancelling a receiver ends its availability.

## Install

All install methods require Node.js 20.9 or later. The shell and PowerShell
installers use npm. Git is optional; projects without a Git repository are
supported.

The current published package is `@marowa-labs/workcontext@0.2.2`. Install it
with npm or Bun:

```bash
npm install --global @marowa-labs/workcontext
bun add --global @marowa-labs/workcontext
```

The earlier `@marowa-labs/workcontext-cli@0.1.0` package remains published for
users following older instructions. npm package names cannot be renamed in
place; the two names are separate packages.

The POSIX shell installer and Homebrew formula target the current package:

| Package manager | Install command |
| --- | --- |
| Shell installer (macOS/Linux) | <code>curl -fsSL https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.sh &#124; sh</code> |
| Homebrew (macOS/Linux) | `brew install https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb` |

Windows users with Node.js 20.9 or later and Git can run:

```powershell
powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.ps1 | iex"
```

The shell and PowerShell installers use npm; the PowerShell installer does not
change the execution policy permanently. Bun installs the same Node-based CLI, so Node.js 20.9 or later is still
required. Git is optional for capture.

## Update and uninstall

The CLI can update or uninstall itself when it can identify a supported global
installation:

```bash
workcontext update
workcontext upgrade
workcontext uninstall
```

`update` and `upgrade` are aliases. WorkContext uses the detected package
manager: npm, Bun, or Homebrew. For Homebrew, it re-runs the formula URL used
by the project, including for direct-URL installs. Uninstall asks for
confirmation. Use `workcontext uninstall --yes` (or `-y`) only when you want
to confirm non-interactively. Source checkouts, linked installs, and custom
package manager locations must be managed directly with that package manager.

These commands and the first-run welcome are included in version `0.2.2`.

**Install-time welcome.** When you install globally (`npm install --global
@marowa-labs/workcontext`, Bun, Homebrew, or the shell installer), the
`postinstall` script prints the welcome screen immediately so you see the
version, detected agent CLIs, and the quick-start menu without running a
separate command. In CI or non-interactive environments the welcome is
suppressed automatically.

**First-run welcome.** If you ever run the CLI without arguments and the
welcome has not been shown yet (e.g., after a source checkout or linked
install), it prints automatically. It shows the installed version and the
coding-agent command names found on `PATH` (it does not connect to them).
Replay the screen any time with `workcontext welcome`, or use
`workcontext welcome --plain` for a version without the logo.

## Try it from a source checkout

For source testing or to use the current working-tree version, build and link
the CLI locally:

```bash
git clone https://github.com/marowa-labs/workcontext.git
cd workcontext/cli
npm ci
npm test
npm link
```

To use the source workflow from any project directory, pass its path. Git is
optional:

```bash
workcontext capture --dir "/path/to/project"
workcontext list --dir "/path/to/project"
workcontext resume --dir "/path/to/project"
```

`resume` writes the Markdown handoff to stdout and its status message to stderr,
so you can redirect or pipe the content if you want. To use a handoff stored
elsewhere, such as in an Obsidian vault, pass its path:

```bash
workcontext capture --output ../notes/my-handoff.md
workcontext resume ../notes/my-handoff.md
```

The output path must not already exist. WorkContext will not overwrite a file.

If you do not want to link the command globally, build it in the CLI checkout:

```bash
npm run build
```

Then, from your project repository, run the built entry point:

```bash
node /path/to/workcontext/cli/dist/index.js capture
```

## Publishing

Maintainers can publish the package publicly from `cli/` after logging in to npm:

```bash
npm publish --access public
```

npm requires account-level two-factor authentication or an eligible
granular access token for package publishing. Prefer interactive 2FA; never
paste credentials or tokens into source control or chat. The `prepublishOnly`
script runs the CLI build and tests before publishing. After each release,
update the Homebrew formula's version, tarball URL, and SHA-256 checksum.
