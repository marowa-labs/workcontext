# WorkContext CLI prototype

This is an early, local-only prototype for creating and resuming portable
coding-task handoffs. It is intended for hands-on testing, not production use.
It is a companion to coding agents, not an agent or a native integration.

## What it does

- Prompts you to enter an objective, current state, decisions, attempts,
  validation, next action, and open questions.
- Records the current Git branch and changed-path status. Git may inspect
  working files to compute status; their contents are not included in the
  handoff.
- Saves a Markdown handoff under `.workcontext/handoffs/` in the repository.
- Prints the latest handoff, or a Markdown file you specify, so you can review
  it and pass it to another coding agent.

It does **not** capture agent conversations, install hooks, start or control
coding agents, use an AI service, or send data over the network. The notes you
enter and Git metadata are stored in the output file. Review that file before
sharing or committing it. Avoid entering passwords, API keys, or other secrets;
the Markdown file is plain text.

## Command reference

| Command | Behavior |
| --- | --- |
| `workcontext` | Show a one-time welcome with agent CLI detections, then help; subsequent bare launches show help. |
| `workcontext capture [--output <path.md>]` | Create a handoff; the optional output path must be a new Markdown file. |
| `workcontext list` | List handoffs in the current Git repository. |
| `workcontext resume [path.md]` | Print the newest handoff or the specified Markdown file. |
| `workcontext update` / `workcontext upgrade` | Update through the detected package manager. |
| `workcontext uninstall` | Uninstall after interactive confirmation. |
| `workcontext uninstall --yes` / `workcontext uninstall -y` | Confirm uninstall without a prompt. |
| `workcontext help`, `workcontext --help`, `workcontext -h` | Show help. |
| `workcontext --version`, `workcontext -v` | Print the installed CLI version. |

Agent detection checks whether supported command names are available on `PATH`.
It does not run or connect to them, or inspect their settings or sessions. The
welcome state is stored in the user's configuration directory.

## Install

All install methods require Node.js 20.9 or later. The shell and PowerShell
installers use npm, and Git must be on your `PATH` to capture repository
context.

The current published package is `@marowa-labs/workcontext@0.1.0`. Install it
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
change the execution policy permanently. Bun installs the same Node-based CLI,
so Node.js 20.9 or later is still required. After installing, run
`workcontext capture`, `workcontext list`, or `workcontext resume` inside a Git
repository.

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

These commands and the first-run welcome are in the current source and will
ship in a later package release; the already-published `0.1.0` package does not
include them.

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

In another Git repository, run:

```bash
workcontext capture
workcontext list
workcontext resume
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

## Testing boundary

The prototype tests whether a short, user-authored checkpoint is useful across
sessions or tools. It does not yet test automatic session capture or native
Codex, Claude Code, OpenCode, or Obsidian integrations. Those should be added
only after testers confirm the basic handoff is useful and trustworthy.
