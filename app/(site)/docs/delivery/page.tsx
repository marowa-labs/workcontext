import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Deliver a handoff to another agent",
  description:
    "Review and send a WorkContext checkpoint to a supported agent waiting on a local receive command.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/delivery",
  },
};

export default function DeliveryPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">WORKFLOW · 02</p>
        <h1>Deliver a handoff to another agent</h1>
        <p className="docs-lede">
          Choose local delivery to a waiting receiver, native resume for a
          selected Claude Code or Codex session, or copy the checkpoint into
          another agent yourself.
        </p>
      </header>

      <article className="prose">
        <div className="callout callout-warn">
          Neither method attaches to an arbitrary active terminal. Local
          delivery requires a shell-capable agent to run a foreground receiver
          command and wait for its result.
        </div>

        <h2 id="start-receiver">1. Start a receiver in the target agent</h2>
        <p>
          In the target agent&apos;s session, ask it to run this command as a
          foreground shell tool call in the same project:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext receive --name "second-agent-review"`}
          caption="The command waits once and prints the delivered checkpoint when it arrives."
        />

        <h2 id="send">2. Select and review the destination</h2>
        <p>
          In another terminal using the same project and OS user, run{" "}
          <code>workcontext send</code>. Choose the receiver ID shown by the
          waiting command. WorkContext displays the destination and exact
          checkpoint content before asking you to type <code>send</code>.
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext send
# Or select a known checkpoint and receiver explicitly:
workcontext send <checkpoint-id> --to <receiver-id>`}
        />

        <h2 id="native-resume">Resume a selected native session</h2>
        <p>
          The CLI can start a new turn in a selected Claude Code or Codex
          session instead of using a waiting receiver:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext send --agent claude
workcontext send --agent codex
# Explicit selection for non-interactive use:
workcontext send --agent claude --session /path/to/session.jsonl
workcontext send --agent codex --session thread-id`}
        />
        <p>
          Review the checkpoint and confirm before the native resume. Claude
          Code is invoked through its installed CLI; Codex uses its local
          App Server protocol. This starts a new turn in the selected
          persistent conversation. It does not attach to or control an arbitrary
          active terminal or foreground agent process. The selected session
          must match the chosen project. The agent may use its normal model
          service, credentials, tools, and permissions. Codex command and file
          change approvals are interactive; unsupported and additional
          permission requests are declined in this version.
        </p>

        <h2 id="scope">Delivery boundaries</h2>
        <ul>
          <li>
            Delivery uses an authenticated loopback connection; it does not
            send the checkpoint to a WorkContext cloud service. The waiting
            receiver returns the text to the agent&apos;s tool call.
          </li>
          <li>
            Only a receiver that is currently waiting for the same project is
            listed. The receiver accepts one checkpoint and then closes.
          </li>
          <li>
            This does not transfer source-code changes, unsaved buffers, or the
            original agent&apos;s live conversation. The receiving agent must
            inspect the workspace and verify the checkpoint.
          </li>
          <li>
            Cross-machine delivery and automatic discovery of arbitrary active
            agent sessions are not supported.
          </li>
          <li>
            A Windows live Codex session received a checkpoint and replied in
            the same thread. The installed Claude Code client resumed its
            transcript against a local test provider. A signed-in Claude model
            turn and native macOS execution still need verification.
          </li>
        </ul>

        <h2 id="fallback">If the target cannot wait</h2>
        <p>
          Use <code>workcontext resume</code> to print the checkpoint, then
          paste it into the target session or export it to a file the agent can
          read. See <Link href="/docs/agents">switching agents</Link> for the
          manual fallback.
        </p>
      </article>
    </>
  );
}
