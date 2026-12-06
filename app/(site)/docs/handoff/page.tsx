import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "The handoff file",
  description:
    "What a source-workflow checkpoint contains, which details are inferred, and what the review step controls.",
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
          A checkpoint is portable Markdown with task notes, optional Git
          identity, file progress, and—if you selected a session—bounded
          conversation and tool-event excerpts. Review its provenance before
          passing it on.
        </p>
      </header>

      <article className="prose">
        <h2 id="the-file">The file</h2>
        <CodeBlock
          label="~/.workcontext/handoffs/handoff-….md"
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

WorkContext-Metadata: {"schema":1,"id":"checkpoint-id","parent":"","task":"webhooks","project":"scheduler","branch":"fix/retry-backoff","revision":"base-revision","capturedAt":"2026-12-05T09:14:22.318Z"}

## Repository snapshot

- Project: \`scheduler\`
- Branch: \`fix/retry-backoff\`
- Revision: \`base-revision\`
- Captured at: 2026-12-05T09:14:22.318Z
- Changed paths:
- M src/queue/backoff.ts
- A src/queue/retry-table.ts
- M src/workers/webhooks.ts

## File progress

src/queue/backoff.ts [complete] helper implemented; tests still needed.
src/workers/webhooks.ts [partial] wire retry helper into worker.

## Selected session evidence

Result: npm test -- webhooks — 2 dead-letter tests failed.

## Continuation

Inspect the named files and current workspace. Reproduce the failure before
changing the dead-letter path.

## Capture notes

- Fields marked as drafted from excerpts need verification against the code.
- The source transcript itself is not copied into this Markdown file.
- Git metadata is optional when no local repository is available.
- No tests or commands are claimed as run unless noted above by the developer.
`}
          caption="A session-based checkpoint can contain selected excerpts and Git identity. The exact sections vary with the inputs you choose."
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
              <td>You or a session-derived suggestion</td>
              <td>Must be specific enough to identify the task.</td>
            </tr>
            <tr>
              <td>Current state</td>
              <td>You or session-derived suggestion</td>
              <td>Verify suggested state against the working files.</td>
            </tr>
            <tr>
              <td>Decisions and constraints</td>
              <td>You or session-derived suggestion</td>
              <td>Suggestions are heuristic and may omit context.</td>
            </tr>
            <tr>
              <td>Tried or rejected</td>
              <td>You or session-derived suggestion</td>
              <td>Keep only attempts and outcomes supported by evidence.</td>
            </tr>
            <tr>
              <td>Validation performed</td>
              <td>You or observed output</td>
              <td>
                Review the command and result. The CLI cannot prove the command
                belongs to this task.
              </td>
            </tr>
            <tr>
              <td>Next action</td>
              <td>You or session-derived suggestion</td>
              <td>Must identify a concrete next check or action.</td>
            </tr>
            <tr>
              <td>Open questions</td>
              <td>You</td>
              <td>Optional. Marks what is unsettled, so it is not resolved by guesswork.</td>
            </tr>
            <tr>
              <td>Repository snapshot</td>
              <td>Git, when available</td>
              <td>
                Project identity, branch, revision, capture timestamp, and
                changed paths; unavailable outside Git.
              </td>
            </tr>
            <tr>
              <td>Capture notes</td>
              <td>Fixed notes and selected evidence</td>
              <td>
                Identifies which details were drafted, and includes only the
                excerpts selected for the saved checkpoint.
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
            <code>git status</code>, excluding WorkContext&apos;s legacy local
            store. Beyond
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

        <h2 id="never-included">What is not included by default</h2>
        <ul>
          <li>
            The full source transcript; a saved session checkpoint includes
            only selected, bounded excerpts.
          </li>
          <li>
            Whole-project source contents. A diff is included only when you
            explicitly select one with <code>--diff</code>.
          </li>
          <li>
            Unsaved editor buffers, unsupported agent logs, or automatic
            confirmation that a file is complete.
          </li>
          <li>Issue tracker tickets, PR comments, or design docs.</li>
        </ul>

        <h2 id="portability">Portability</h2>
        <p>
          The checkpoint is readable Markdown with a small machine-readable
          metadata line. It can be opened in an editor, Obsidian, or an agent
          prompt. The source CLI stores it outside the repository by default;
          choose another destination with <code>--output</code>:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext capture --output ../notes/webhooks-handoff.md
workcontext resume ../notes/webhooks-handoff.md`}
        />
        <p>
          Naming, per-user storage, and the no-overwrite rule are covered in the{" "}
          <Link href="/docs/cli">command reference</Link>.
        </p>
      </article>
    </>
  );
}
