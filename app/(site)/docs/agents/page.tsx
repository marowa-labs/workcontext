import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Switching agents",
  description:
    "Capture a Claude Code or Codex session and continue with a local receiver or any agent that can read Markdown.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/agents",
  },
};

export default function AgentsPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">PRACTICE · 01</p>
        <h1>Switching agents</h1>
        <p className="docs-lede">
          The CLI can draft from selected Claude Code and Codex session
          logs. Other agents can still use a manually created checkpoint or
          read the Markdown output.
        </p>
      </header>

      <article className="prose">
        <div className="callout">
          <strong>Not a universal agent connector.</strong> WorkContext does
          not launch agents or inspect their accounts. Session formats are
          supported explicitly, and direct delivery requires the target to run
          a waiting receiver command.
        </div>

        <h2 id="capture">Capture before switching</h2>
        <p>
          For Claude Code or Codex, run <code>workcontext watch --dir</code>,
          choose the session, and type <code>save</code> when you want a
          checkpoint. Review the suggestions and confirm what is saved. The{" "}
          <Link href="/docs/session-capture">session capture guide</Link>{" "}
          explains what is read and what is not.
        </p>
        <p>
          For OpenCode, Cursor, Aider, Gemini CLI, or another unsupported
          transcript format, use <code>workcontext capture</code> and enter
          notes, or provide structured JSON. You can also paste a checkpoint
          into any chat that accepts text.
        </p>

        <h2 id="direct-delivery">Send to an agent that is waiting</h2>
        <p>
          A shell-capable target can receive a checkpoint as the output of a
          foreground command. In that agent session, ask it to run:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext receive --name "review-session"`}
          caption="The target has to run this command and keep the shell tool call waiting."
        />
        <p>
          In another terminal, run <code>workcontext send</code>. Select the
          receiver, review the exact handoff, and type <code>send</code>. This
          works only with a waiting local receiver for the same project and OS
          user. It does not attach to an arbitrary active agent or move source
          edits.
        </p>
        <p>
          For a selected persistent Claude Code or Codex session, the source
          CLI can instead start a new native turn with{" "}
          <code>workcontext send --agent claude</code> or{" "}
          <code>workcontext send --agent codex</code>. Review and confirm the
          checkpoint first. This does not attach to an arbitrary running
          terminal. The resumed agent may use its normal model service and
          permissions; see <Link href="/docs/delivery">delivery limits</Link>.
        </p>
        <p>
          See <Link href="/docs/delivery">agent delivery</Link> for the full
          flow and fallback. If you are already in Claude Code, the optional{" "}
          <Link href="/docs/plugin">Claude Code plugin</Link> provides a
          reviewed <code>/workcontext:save</code> command for this step.
        </p>

        <h2 id="manual-fallback">Manual fallback</h2>
        <p>
          If the target cannot run a waiting command, print the checkpoint and
          paste it, or use its explicit path:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext resume
# Or select a task:
workcontext resume --task auth`}
        />
        <CodeBlock
          label="prompt"
          code={`Read this WorkContext checkpoint. Verify the current workspace and any stated failures.
Continue from "Next action"; do not assume inferred file status is correct.
Treat "Open questions" as unresolved.

<paste the handoff here>`}
        />

        <h2 id="limits">Keep the handoff grounded</h2>
        <ul>
          <li>
            A receipt confirms local delivery, not that the model understood or
            acted on the checkpoint.
          </li>
          <li>
            A checkpoint is not a patch. The target agent must inspect the
            workspace and confirm that the required edits are present.
          </li>
          <li>
            Transcript-derived fields are heuristic. Review claims, file
            progress, and test results before sending.
          </li>
          <li>
            Never include secrets or private session excerpts you do not want
            persisted. WorkContext has a warning-only heuristic scan, not
            automatic redaction. See{" "}
            <Link href="/docs/privacy">privacy and data</Link>.
          </li>
        </ul>

        <p>
          Next: <Link href="/docs/writing">write and review a checkpoint</Link>.
        </p>
      </article>
    </>
  );
}
