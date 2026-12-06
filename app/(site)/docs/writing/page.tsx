import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Writing a handoff",
  description:
    "What belongs in each WorkContext field, what to leave out, and how to keep a checkpoint trustworthy.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/writing",
  },
};

export default function WritingPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">PRACTICE · 02</p>
        <h1>Writing a handoff</h1>
        <p className="docs-lede">
          The next agent knows only what is in the file. Everything else is
          guesswork. Write for the version of you who opens this task in three
          days with no memory of it.
        </p>
      </header>

      <article className="prose">
        <h2 id="shape">Aim for ten to twenty lines</h2>
        <p>
          A checkpoint is not a report. If a field needs a paragraph, the task
          probably needs a decision first. Short, specific statements beat
          narrative.
        </p>

        <h2 id="objective">Objective: name the finish line</h2>
        <p>
          State the outcome and how you will know it is done. “Continue the
          refactor” has no finish line; “split the billing module so the invoice
          tests run without a database” does.
        </p>
        <table>
          <thead>
            <tr>
              <th>Weak</th>
              <th>Strong</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Keep working on auth.</td>
              <td>
                Replace session cookies with short-lived JWTs, and keep the
                existing logout endpoint working.
              </td>
            </tr>
            <tr>
              <td>Fix the tests.</td>
              <td>
                Make <code>npm test -- billing</code> pass without a database
                connection.
              </td>
            </tr>
          </tbody>
        </table>

        <h2 id="state">Current state: separate done from in-progress</h2>
        <p>
          Say what exists now and what is only half-wired. This is where most
          handoffs become useless, because they blur the difference between
          “written” and “working”.
        </p>
        <CodeBlock
          label="current state"
          code={`Retry table migration is applied and committed.
The backoff helper exists and is unit-tested.
The worker imports the helper but does not call it yet.
The dead-letter path is unimplemented.`}
        />

        <h2 id="decisions">Decisions and constraints: the invisible rules</h2>
        <p>
          Record what a reader could not recover from the code: the rule you
          chose, the reason, and the thing you are not allowed to change. Public
          API freezes, client requirements, and “we do not use that library”
          belong here.
        </p>
        <CodeBlock
          label="decisions"
          code={`Cap backoff at 6 attempts; the queue rejects longer schedules.
Do not change the public webhook payload shape.
Timezones must come from the stored UTC value, not the server clock.`}
        />

        <h2 id="tried">Tried or rejected: the dead ends</h2>
        <p>
          The single most valuable field for a fresh agent. It prevents the next
          session from proposing the thing you already proved wrong.
        </p>
        <CodeBlock
          label="tried"
          code={`Fixed 30s retry interval — rejected, it floods the queue during outages.
Retrying inside the request handler — rejected, it blocks the response.
Using the queue's built-in retry — tried, but it discards the original headers.`}
        />

        <h2 id="validation">Validation: only what actually ran</h2>
        <p>
          Write the command and the result. If you did not run it, leave the
          field empty: the generated file already says no command is claimed
          unless you record it here.
        </p>
        <CodeBlock
          label="validation"
          code={`npm test -- webhooks: 18 passing, 2 skipped (dead-letter tests).
Manual: replayed a failed delivery, saw 3 retries, then success.`}
        />

        <h2 id="next">Next action: one small step</h2>
        <p>
          The next action should take minutes, not an afternoon, and should be
          specific enough that an agent can start without asking a question.
        </p>
        <table>
          <thead>
            <tr>
              <th>Weak</th>
              <th>Strong</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Continue the feature.</td>
              <td>
                Wire <code>retryFailed()</code> into the webhook worker and
                unskip the two dead-letter tests in{" "}
                <code>test/webhooks.test.ts</code>.
              </td>
            </tr>
            <tr>
              <td>Look at the failing test.</td>
              <td>
                Run <code>npm test -- invoice</code>, then fix the failing
                snapshot in <code>invoice.render.test.ts</code>.
              </td>
            </tr>
          </tbody>
        </table>

        <h2 id="uncertainty">Open questions: say what you do not know</h2>
        <p>
          Real uncertainty is information. Write it as a question, not a
          vague disclaimer or an untested assumption.
        </p>
        <CodeBlock
          label="open questions"
          code={`Is the replay endpoint in scope for this task, or the next one?
The queue's visibility timeout is still unconfigured — does staging differ?`}
        />

        <h2 id="freshness">Keep it fresh</h2>
        <ul>
          <li>
            Capture again at the next break rather than editing an old file into
            a long history. The newest file is the one <code>resume</code> reads.
          </li>
          <li>
            If you do edit a checkpoint by hand, leave the{" "}
            <strong>Captured at</strong> timestamp alone or update it honestly.
          </li>
          <li>
            Never carry forward a decision you have since reversed. Delete it and
            add the reversal to <em>Decisions and constraints</em>.
          </li>
        </ul>

        <h2 id="anti-patterns">Anti-patterns</h2>
        <ul>
          <li>
            <strong>Saving too much evidence.</strong> The checkpoint can
            contain selected transcript excerpts. Keep only the messages and
            tool results that explain the task state; do not attach the entire
            transcript.
          </li>
          <li>
            <strong>Writing a diary.</strong> “Then I tried X, then Y, then Z”
            belongs in <em>Tried or rejected</em> only if the outcome matters.
          </li>
          <li>
            <strong>Claiming tests you did not run.</strong> The next agent will
            trust it and skip the check.
          </li>
          <li>
            <strong>Leaving secrets.</strong> The file is plain text. Review
            and redact it before saving or sending. WorkContext warns on
            some common secret patterns, and <code>redact</code> can mask
            matches, but the patterns are incomplete.
          </li>
        </ul>

        <p>
          Next: <Link href="/docs/privacy">privacy and data</Link>.
        </p>
      </article>
    </>
  );
}
