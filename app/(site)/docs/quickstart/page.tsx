import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";
import { publishedCliVersion } from "../../../lib/cli-version";

export const metadata: Metadata = {
  title: "Quickstart",
  description:
    "Capture an interrupted Claude Code or Codex session and review a portable WorkContext handoff.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/quickstart",
  },
};

export default function QuickstartPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">START HERE · CLI {publishedCliVersion}</p>
        <h1>Quickstart</h1>
        <p className="docs-lede">
          Install the CLI, select a real task, and inspect what WorkContext
          proposes before saving anything.
        </p>
      </header>

      <article className="prose">
        <h2>Ask your coding agent</h2>
        <p>Open the agent in the same working folder with WorkContext installed. Copy the prompt that matches your situation.</p>
        <CodeBlock label="Before the first agent stops" code="Save this task before you stop. Use WorkContext to draft a named checkpoint with the files you edited, what is still unfinished, the last test result, and the next concrete step. Show me the draft for review, then save it after I approve and give me its ID." />
        <CodeBlock label="In the new agent after an unexpected stop" code="The previous agent stopped without saving. Recover its work with WorkContext in this project. Show me the candidate sessions and their task previews if the choice is unclear. Use the selected transcript to draft a checkpoint, verify its claims against the files, and tell me the first concrete next step." />
        <p>If you already have a checkpoint ID, ask the new agent to resume that ID and verify the next step.</p>
        <h2 id="before-you-start">Before you start</h2>
        <ul>
          <li>Node.js 20.9 or later and npm.</li>
          <li>A supported Claude Code or Codex session log for session capture.</li>
          <li>
            Git is optional. Without a local Git repository, WorkContext asks
            for a project directory and clearly marks Git metadata unavailable.
          </li>
        </ul>

        <h2 id="step-1">Step 1 — Install WorkContext</h2>
        <CodeBlock
          label="npm"
          code={`npm install --global @marowa-labs/workcontext
workcontext --version`}
          caption={`Confirm the installed CLI reports version ${publishedCliVersion}.`}
        />

        <h2 id="step-2">Step 2 — Select and observe a session</h2>
        <p>
          In a terminal, run <code>watch</code> with the project directory. Pick
          a matching session from the list, or provide a JSONL path with{" "}
          <code>--session</code>. WorkContext keeps bounded excerpts in memory;
          it does not save until you explicitly approve a checkpoint.
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext sessions --dir "/path/to/project"
workcontext watch --dir "/path/to/project"`}
          caption="Use workcontext capture --dir <project> --session <log.jsonl> to draft once from a stopped session."
        />

        <h2 id="step-3">Step 3 — Review and save</h2>
        <p>
          Type <code>save</code> when you want a draft. Check each suggested
          field, especially file status, test results, and the next action.
          Edit or redact evidence as needed, then type <code>save</code> to
          confirm. The full transcript is not copied, but selected excerpts are
          included in the saved Markdown.
        </p>
        <p>
          By default, dated checkpoints are stored outside the project in your
          per-user WorkContext directory. Use <code>workcontext list</code> to
          find them and <code>workcontext resume</code> to print the latest
          matching checkpoint.
        </p>

        <h2 id="step-4">Step 4 — Continue in another agent</h2>
        <p>
          For direct local delivery, ask the target agent to run{" "}
          <code>workcontext receive --name review</code> as a foreground shell
          call and wait. Then run <code>workcontext send</code>, choose the
          receiver, review the exact content, and confirm. This does not move
          code changes or automatically resume the agent.
        </p>
        <p>
          WorkContext can also start a new turn in a selected Claude Code or
          Codex session with <code>workcontext send --agent claude</code> or{" "}
          <code>workcontext send --agent codex</code>. This is not attachment
          to an arbitrary active terminal. See{" "}
          <Link href="/docs/delivery">delivery limits</Link>.
        </p>
        <p>
          If the target cannot wait, print the checkpoint with{" "}
          <code>workcontext resume</code> and paste it into that agent. Read{" "}
          <Link href="/docs/session-capture">session capture</Link> and{" "}
          <Link href="/docs/delivery">agent delivery</Link> for limits and
          privacy details.
        </p>

        <h2 id="done">A useful test</h2>
        <p>
          See whether the receiving agent can identify the objective, what is
          actually complete, the unresolved failure, and one concrete next
          check without asking you to reconstruct the session. If not, note what
          the checkpoint missed; that is the most useful feedback right now.
        </p>
      </article>
    </>
  );
}
