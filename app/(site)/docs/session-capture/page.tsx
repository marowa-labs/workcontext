import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Session capture",
  description:
    "Choose a Claude Code or Codex session, review temporary excerpts, and save an explicit WorkContext handoff.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/session-capture",
  },
};

export default function SessionCapturePage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">WORKFLOW · 01</p>
        <h1>Capture an interrupted session</h1>
        <p className="docs-lede">
          Select a Claude Code or Codex session log and draft a checkpoint from
          recent messages and tool events. Nothing is saved until you review
          and approve it.
        </p>
      </header>

      <article className="prose">
        <div className="callout callout-warn">
          <strong>Session capture is opt-in.</strong> Choose a session log
          explicitly and review the proposed checkpoint before saving.
        </div>

        <h2 id="supported-sessions">Supported session logs</h2>
        <p>
          WorkContext currently understands selected Claude Code and Codex
          JSONL session logs. It does not attach to every agent, read unsaved
          editor buffers, or detect when an agent process exits. You choose the
          source session and decide when to save.
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext sessions --dir "/path/to/project"
workcontext watch --dir "/path/to/project"
workcontext capture --dir "/path/to/project" --session "/path/to/session.jsonl"`}
          caption="Use watch to observe in memory, or capture --session to draft once from an existing transcript."
        />

        <h2 id="observe">Observe temporarily</h2>
        <p>
          Choose <code>session</code> when prompted, or run{" "}
          <code>workcontext watch --session &lt;path.jsonl&gt;</code>. The CLI
          reads the selected log and keeps up to 40 recent public-message and
          tool-event excerpts in memory. It does not copy the full transcript
          into the WorkContext store.
        </p>
        <ul>
          <li>
            <code>pause</code> stops collecting new events; <code>resume</code>{" "}
            continues from that point.
          </li>
          <li>
            <code>clear</code> discards the current in-memory excerpts.
          </li>
          <li>
            <code>stop</code> exits and discards any unsaved excerpts.
          </li>
        </ul>

        <h2 id="review">Review before saving</h2>
        <p>
          Enter <code>save</code> when you want a draft. WorkContext proposes
          fields from the excerpts, flags missing actionable detail, and shows
          the checkpoint for review. These proposals use lightweight rules,
          not an AI model; verify them against the code and the source session.
        </p>
        <ul>
          <li>
            Choose <code>edit</code> to correct a field.
          </li>
          <li>
            Choose <code>redact</code> to remove paths, selected diffs, or
            evidence lines, or to mask values that match the secret patterns
            in every section (<code>secrets</code>, also applied by{" "}
            <code>all evidence</code>) before saving.
          </li>
          <li>
            Choose <code>cancel</code> to discard this save attempt while
            keeping observation active, or <code>stop</code> to discard the
            buffer and exit.
          </li>
        </ul>
        <p>
          When you explicitly save, the Markdown includes selected excerpts and
          any requested diff. A pattern scan warns about some common secret
          formats before saving or sending. It never redacts on its own, and
          the optional masking only covers those patterns. Review for secrets
          and private information yourself.
          See{" "}
          <Link href="/docs/privacy">Privacy and data</Link> for exactly what
          gets stored.
        </p>

        <h2 id="limits">What it cannot recover</h2>
        <ul>
          <li>Events missing from the selected log or unsaved editor buffers.</li>
          <li>File completion status that was never stated or recorded.</li>
          <li>
            Source code changes not included in the repository or an explicitly
            selected <code>--diff</code>.
          </li>
          <li>
            A reliable semantic summary: inferred fields can be incomplete or
            wrong, so the review step matters.
          </li>
        </ul>

        <p>
          Next: <Link href="/docs/delivery">send the reviewed checkpoint</Link>{" "}
          or read the <Link href="/docs/handoff">handoff format</Link>.
        </p>
      </article>
    </>
  );
}
