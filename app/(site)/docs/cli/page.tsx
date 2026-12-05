import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Command reference",
  description:
    "Reference for workcontext capture, list, and resume: options, filenames, exit behavior, and non-overwrite rules.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/cli",
  },
};

export default function CliReferencePage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">REFERENCE · 02</p>
        <h1>Command reference</h1>
        <p className="docs-lede">
          The CLI has three commands: <code>capture</code>, <code>list</code>, and{" "}
          <code>resume</code>. All commands must be run from inside a Git
          repository.
        </p>
      </header>

      <article className="prose">
        <h2 id="global-flags">Global flags</h2>
        <table>
          <thead>
            <tr>
              <th>Flag</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>--help</code>, <code>-h</code>, <code>help</code></td>
              <td>Prints usage help and exits with status 0.</td>
            </tr>
            <tr>
              <td><code>--version</code>, <code>-v</code></td>
              <td>Prints version (0.1.0) and exits with status 0.</td>
            </tr>
          </tbody>
        </table>

        <h2 id="capture">workcontext capture</h2>
        <p>
          Prompts you for checkpoint notes, reads Git status, and writes a
          timestamped Markdown file.
        </p>
        <CodeBlock label="usage" code="workcontext capture [--output <path.md>]" />
        <ul>
          <li>
            <strong>--output &lt;path.md&gt;</strong>: Optional. Writes the
            handoff to the specified path instead of the repository default. The
            file extension must be <code>.md</code>.
          </li>
          <li>
            <strong>Non-overwrite protection</strong>: WorkContext will{" "}
            <strong>never</strong> overwrite an existing file. If you provide an
            explicit output path and a file already exists there, the command
            fails immediately with an error. If saving to the default repository
            folder, it checks for name collisions and appends a numeric suffix (
            <code>-000.md</code>, <code>-001.md</code>).
          </li>
        </ul>
        <CodeBlock
          label="default destination"
          code=".workcontext/handoffs/handoff-2026-12-05T09-14-22-318Z-000.md"
        />

        <h2 id="list">workcontext list</h2>
        <p>
          Lists all saved handoffs in the current repository, ordered from
          newest to oldest.
        </p>
        <CodeBlock label="usage" code="workcontext list" />
        <p>
          The newest handoff is marked with an asterisk (*). If no handoffs are
          found, it prints a helpful message and exits cleanly.
        </p>

        <h2 id="resume">workcontext resume</h2>
        <p>
          Prints the content of a handoff to stdout so you can review it or pass
          it to an agent.
        </p>
        <CodeBlock label="usage" code="workcontext resume [path.md]" />
        <ul>
          <li>
            <strong>No argument</strong>: Reads and prints the newest handoff from
            the repository&apos;s <code>.workcontext/handoffs/</code> folder.
          </li>
          <li>
            <strong>With a path</strong>: Reads and prints the handoff at the
            given relative or absolute path (useful for Obsidian vaults or
            external notes folders).
          </li>
          <li>
            <strong>Stderr vs stdout</strong>: Status messages (like{" "}
            <code>Reading handoff: ...</code>) go to stderr. The Markdown content
            goes to stdout. This makes it safe to pipe or redirect the output
            without polluting your scripts.
          </li>
        </ul>
        <CodeBlock
          label="example pipe"
          code="workcontext resume > handoff.md"
          caption="Redirects the newest checkpoint to a clean handoff file."
        />

        <h2 id="exit-codes">Exit codes</h2>
        <table>
          <thead>
            <tr>
              <th>Code</th>
              <th>Meaning</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><code>0</code></td>
              <td>Success.</td>
            </tr>
            <tr>
              <td><code>1</code></td>
              <td>
                Error (not a Git repo, missing required answer, file already
                exists, output not .md, or I/O failure).
              </td>
            </tr>
          </tbody>
        </table>

        <p>
          Next: <Link href="/docs/agents">switching agents</Link>.
        </p>
      </article>
    </>
  );
}
