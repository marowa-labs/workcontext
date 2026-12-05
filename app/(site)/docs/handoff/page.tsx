import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "The handoff file",
  description:
    "Every section of a WorkContext checkpoint, where each value comes from, and what is never written into the file.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/handoff",
  },
};

export default function HandoffFormatPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">REFERENCE · 01</p>
        <h1>The handoff file</h1>
        <p className="docs-lede">
          A checkpoint is one Markdown file with a fixed structure. Six sections
          come from you, one comes from Git, and one states plainly what the tool
          did not do.
        </p>
      </header>

      <article className="prose">
        <h2 id="the-file">The file</h2>
        <CodeBlock
          label=".workcontext/handoffs/handoff-….md"
          code={`# WorkContext handoff

> Review this checkpoint before sharing it with another coding agent.

## Objective

Make failed webhook deliveries retry with exponential backoff.

## Current state

Retry table and backoff helper are in; the worker calls the helper.
The dead-letter path is not wired yet.

## Decisions and constraints

Backoff caps at 6 attempts. Do not change the public API.

## Tried or rejected

A fixed 30s interval was rejected: it floods the queue on outages.

## Validation performed

npm test -- webhooks: 18 passing, 2 skipped (dead-letter tests).

## Next action

Wire the dead-letter write and unskip those two tests.

## Open questions

Whether we need a manual replay endpoint in this task or the next one.

## Repository snapshot

- Project: \`scheduler\`
- Branch: \`fix/retry-backoff\`
- Captured at: 2026-12-05T09:14:22.318Z
- Changed paths:
- M src/queue/backoff.ts
- A src/queue/retry-table.ts
- M src/workers/webhooks.ts

## Capture notes

- The notes above were entered by the developer.
- The repository snapshot contains Git branch and changed-path status from Git.
- Git may inspect working files to compute status; their contents are not
  included in this handoff.
- WorkContext did not capture coding-agent conversations.
- No tests or commands are claimed as run unless noted above by the developer.
`}
          caption="The heading and prompt order are fixed. Everything under your six responses is exactly what you typed."
        />

        <h2 id="provenance">Where each section comes from</h2>
        <table>
          <thead>
            <tr>
              <th>Section</th>
              <th>Source</th>
              <th>Notes</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Objective</td>
              <td>You</td>
              <td>Required. The capture will not save without it.</td>
            </tr>
            <tr>
              <td>Current state</td>
              <td>You</td>
              <td>Optional. Empty becomes “Not provided.”</td>
            </tr>
            <tr>
              <td>Decisions and constraints</td>
              <td>You</td>
              <td>Optional. The rules the next agent must not break.</td>
            </tr>
            <tr>
              <td>Tried or rejected</td>
              <td>You</td>
              <td>Optional. Stops the next agent repeating a dead end.</td>
            </tr>
            <tr>
              <td>Validation performed</td>
              <td>You</td>
              <td>
                Optional, and never inferred. If you did not run it, it is not
                claimed.
              </td>
            </tr>
            <tr>
              <td>Next action</td>
              <td>You</td>
              <td>Required. The single most useful starting point.</td>
            </tr>
            <tr>
              <td>Open questions</td>
              <td>You</td>
              <td>Optional. Marks what is unsettled, so it is not resolved by guesswork.</td>
            </tr>
            <tr>
              <td>Repository snapshot</td>
              <td>Git</td>
              <td>
                Repository name, current branch, capture timestamp in UTC, and{" "}
                <code>git status --short</code> paths.
              </td>
            </tr>
            <tr>
              <td>Capture notes</td>
              <td>Fixed boilerplate</td>
              <td>
                States the boundary: notes are yours, no conversations captured,
                no commands claimed unless recorded.
              </td>
            </tr>
          </tbody>
        </table>

        <h2 id="snapshot-details">Repository snapshot details</h2>
        <ul>
          <li>
            <strong>Branch.</strong> Current branch name. A detached HEAD is
            written as <code>detached HEAD</code>.
          </li>
          <li>
            <strong>Changed paths.</strong> Up to 30 entries from{" "}
            <code>git status --short</code>, untracked files included. Beyond
            that, the file ends the list with{" "}
            <code>…and N more path(s)</code>.
          </li>
          <li>
            <strong>Captured at.</strong> ISO 8601 in UTC. This is the freshness
            signal: an old timestamp means the checkpoint may be stale.
          </li>
        </ul>
        <div className="callout">
          <strong>Status codes are Git’s.</strong> A path listed as <code>M</code>{" "}
          was modified, <code>A</code> added, <code>??</code> untracked. The file
          records the status line as Git printed it.
        </div>

        <h2 id="never-included">What is never included</h2>
        <ul>
          <li>The contents of your files.</li>
          <li>Conversations, prompts, or tool calls from any coding agent.</li>
          <li>Commit messages, diffs, or branch history.</li>
          <li>Issue tracker tickets, PR comments, or design docs.</li>
          <li>Anything you did not type and Git did not report.</li>
        </ul>

        <h2 id="portability">Portability</h2>
        <p>
          The file is plain Markdown with no frontmatter, no schema, and no
          runtime. That means it works in a Git repository, an Obsidian vault, a
          PR description, a paste buffer, or an agent prompt. Write it somewhere
          else with <code>--output</code>:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext capture --output ../notes/webhooks-handoff.md
workcontext resume ../notes/webhooks-handoff.md`}
        />
        <p>
          Naming, default location, and the no-overwrite rule are covered in the{" "}
          <Link href="/docs/cli">command reference</Link>.
        </p>
      </article>
    </>
  );
}
