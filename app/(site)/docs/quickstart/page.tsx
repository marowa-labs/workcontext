import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Quickstart",
  description:
    "Capture one real WorkContext checkpoint and resume it in another coding agent in under five minutes.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/quickstart",
  },
};

export default function QuickstartPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">START HERE · 02</p>
        <h1>Quickstart</h1>
        <p className="docs-lede">
          One capture, one resume. Do this on a task you are actually in the
          middle of, not a demo repository, so the handoff has something real to
          say.
        </p>
      </header>

      <article className="prose">
        <h2 id="before-you-start">Before you start</h2>
        <ul>
          <li>
            The CLI is installed (<Link href="/docs/install">installation</Link>).
          </li>
          <li>
            You are in a Git repository with a task in progress. Uncommitted
            changes are useful: the handoff records them.
          </li>
        </ul>
        <div className="callout callout-warn">
          <strong>Do not type secrets.</strong> Everything you enter is written
          to a plain-text Markdown file. Leave out API keys, tokens, customer
          data, and anything you would not commit.
        </div>

        <h2 id="step-1">Step 1 — Capture the current task</h2>
        <CodeBlock label="terminal" code="workcontext capture" />
        <p>
          The CLI prints the project and branch, then asks seven questions. Two
          are required: the objective and the next action. Press Enter on any of
          the others to leave them out.
        </p>
        <CodeBlock
          label="terminal"
          code={`Project: scheduler · Branch: fix/retry-backoff
Enter a concise checkpoint. Optional answers can be left blank.

What are you trying to accomplish? (required)
> Make failed webhook deliveries retry with exponential backoff.

What is done or in progress? (optional)
> Retry table and backoff helper are in; the worker calls the helper.
> The dead-letter path is not wired yet.

What decisions or constraints should carry forward? (optional)
> Backoff caps at 6 attempts. Do not change the public API.

What have you tried, or ruled out? (optional)
> A fixed 30s interval was rejected: it floods the queue on outages.

What did you run, and what was the result? (optional)
> npm test -- webhooks: 18 passing, 2 skipped (dead-letter tests).

What is the next concrete action? (required)
> Wire the dead-letter write and unskip those two tests.

What remains uncertain? (optional)
> Whether we need a manual replay endpoint in this task or the next one.`}
          caption="Answers are trimmed. Blank optional answers become “Not provided.” in the file."
        />

        <h2 id="step-2">Step 2 — Review the file</h2>
        <p>
          The command finishes with the saved path. Open it and correct anything
          that is wrong or missing before another agent sees it.
        </p>
        <CodeBlock
          label="terminal"
          code={`Saved handoff: /Users/you/scheduler/.workcontext/handoffs/handoff-2026-12-05T09-14-22-318Z-000.md
Review the file before sharing it with another agent.`}
        />
        <p>
          The file is ordinary Markdown, so your editor, diff tool, or Obsidian
          vault can open it. Edit it freely.
        </p>

        <h2 id="step-3">Step 3 — See what you have</h2>
        <CodeBlock
          label="terminal"
          code={`workcontext list

Handoffs (newest first):
* /Users/you/scheduler/.workcontext/handoffs/handoff-2026-12-05T09-14-22-318Z-000.md`}
        />

        <h2 id="step-4">Step 4 — Resume in another agent</h2>
        <p>
          When you switch tools or come back later, print the checkpoint:
        </p>
        <CodeBlock
          label="terminal"
          code="workcontext resume"
          caption="Prints the latest handoff to stdout. The “Reading handoff: …” line goes to stderr, so piping the content stays clean."
        />
        <p>
          Then give it to the receiving agent with one instruction, so it
          continues instead of re-planning:
        </p>
        <CodeBlock
          label="prompt"
          code={`Read the checkpoint below. Continue from "Next action".
Do not repeat anything under "Tried or rejected".
Treat "Open questions" as unresolved.

<paste the handoff here>`}
        />
        <p>
          Working with a specific tool? See{" "}
          <Link href="/docs/agents">switching agents</Link> for the practical
          loops.
        </p>

        <h2 id="done">You are done when</h2>
        <ul>
          <li>
            A new session can state the goal, what is done, and the next action
            without you retyping them.
          </li>
          <li>
            You did not have to explain why a rejected approach was rejected.
          </li>
        </ul>
        <p>
          If that did not happen, the checkpoint was probably too thin.{" "}
          <Link href="/docs/writing">Writing a handoff</Link> covers what makes
          each field useful.
        </p>
      </article>
    </>
  );
}
