import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Switching agents",
  description:
    "Use a WorkContext checkpoint when moving a coding task between Claude Code, Codex, OpenCode, Cursor, or back into a fresh session.",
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
          WorkContext does not integrate with a coding agent. It writes a file
          and reads it back. That is the whole mechanism, and it is why it works
          the same way in every tool.
        </p>
      </header>

      <article className="prose">
        <div className="callout">
          <strong>No detection, no hooks, no MCP server.</strong> The CLI does
          not know which agents you have installed. You run it; you give the
          output to the agent you choose. This keeps the tool neutral and means
          nothing breaks when an agent changes its internals.
        </div>

        <h2 id="the-moment">The moment to capture</h2>
        <table>
          <thead>
            <tr>
              <th>Situation</th>
              <th>What to run</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>An agent is close to its usage limit</td>
              <td><code>workcontext capture</code>, then switch tools</td>
            </tr>
            <tr>
              <td>A long session is about to compact</td>
              <td><code>workcontext capture</code> before it does</td>
            </tr>
            <tr>
              <td>You are stopping for the day</td>
              <td><code>workcontext capture</code></td>
            </tr>
            <tr>
              <td>You want a second agent to review the approach</td>
              <td><code>workcontext capture</code>, then hand it the file</td>
            </tr>
            <tr>
              <td>You are picking the task back up</td>
              <td><code>workcontext resume</code></td>
            </tr>
          </tbody>
        </table>

        <h2 id="two-ways">Two ways to give the next agent the checkpoint</h2>
        <h3>Point at the file</h3>
        <p>
          Agents that can read your repository, including Claude Code, Codex,
          OpenCode, and Cursor, can open the file themselves. Ask for it by path:
        </p>
        <CodeBlock
          label="prompt"
          code={`Read .workcontext/handoffs/handoff-2026-12-05T09-14-22-318Z-000.md
Continue from "Next action". Do not repeat anything under "Tried or rejected".`}
          caption="Replace the filename with the output of `workcontext list`."
        />

        <h3>Paste the contents</h3>
        <p>
          For a chat window that cannot see your files, print the checkpoint and
          paste it. The status line goes to stderr, so the content stays clean:
        </p>
        <CodeBlock label="terminal" code="workcontext resume" />

        <h2 id="per-tool">Notes per tool</h2>

        <h3>Claude Code</h3>
        <ul>
          <li>
            Run <code>workcontext capture</code> in a second terminal while
            Claude Code keeps the session open.
          </li>
          <li>
            Start the next session with the file path, or paste the checkpoint
            and the instruction above.
          </li>
          <li>
            Claude Code already has its own project memory and compaction
            behaviour. The checkpoint is for task state, not for replacing those
            settings.
          </li>
        </ul>

        <h3>Codex</h3>
        <ul>
          <li>
            Capture before you hit the limit. Once the CLI is open, the
            checkpoint names the exact next action, so the new session does not
            re-plan.
          </li>
          <li>
            Codex may also read <code>AGENTS.md</code>. Keep durable conventions
            there; keep the changing task state in the handoff.
          </li>
        </ul>

        <h3>OpenCode</h3>
        <ul>
          <li>
            Same loop: capture, switch, resume. If you keep the handoff in the
            repository, the new session can read it directly.
          </li>
        </ul>

        <h3>Cursor</h3>
        <ul>
          <li>
            Cursor’s chat is a different surface from the terminal. Paste the
            checkpoint output, or open the file and reference it in the prompt.
          </li>
        </ul>

        <h3>Anything else</h3>
        <ul>
          <li>
            If it accepts text, it accepts a checkpoint. Aider, Gemini CLI, or a
            plain chat window all work.
          </li>
        </ul>

        <h2 id="switching-back">Switching back</h2>
        <p>
          A handoff is not a one-way door. When the first tool has capacity
          again, capture the new state and resume there. The newest file always
          wins, which is why the captured timestamp is printed near the bottom.
        </p>

        <h2 id="what-not-to-do">What not to do</h2>
        <ul>
          <li>
            Do not paste an old handoff without checking its{" "}
            <strong>Captured at</strong> timestamp. Ten-minute-old state is
            useful; three-day-old state can mislead.
          </li>
          <li>
            Do not let the receiving agent treat{" "}
            <strong>Open questions</strong> as settled. The prompt above says so
            explicitly.
          </li>
          <li>
            Do not put secrets in the file just to make it complete. See{" "}
            <Link href="/docs/privacy">privacy and data</Link>.
          </li>
        </ul>

        <p>
          Next: <Link href="/docs/writing">writing a handoff that is worth
          reading</Link>.
        </p>
      </article>
    </>
  );
}
