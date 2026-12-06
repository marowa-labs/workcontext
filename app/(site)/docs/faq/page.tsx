import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ and known limits",
  description:
    "Honest answers about agent detection, automatic capture, teams, portability, and the current limits of WorkContext.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/faq",
  },
};

const questions = [
  {
    id: "why-not-automatic",
    question: "Does WorkContext watch every agent automatically?",
    answer: (
      <>
        No. You explicitly select a Claude Code or Codex session and start{" "}
        <code>watch</code> or <code>capture --session</code>.
        WorkContext keeps bounded excerpts in memory until you save, clear, or
        exit. It does not monitor every agent, terminal, or repository in the
        background.
      </>
    ),
  },
  {
    id: "agent-detection",
    question: "What does agent detection mean?",
    answer: (
      <>
        The first-run welcome checks command availability on <code>PATH</code>
        and lists what it finds, clearly marked as not connected. Run{" "}
        <code>workcontext welcome</code> to show it again, or add{" "}
        <code>--plain</code> for a version without the logo. Separately,
        WorkContext can discover or read selected Claude Code and Codex session
        logs. It does not inspect agent accounts or settings, launch agents, or
        support every transcript format. Session reading is included in the
        published CLI.
      </>
    ),
  },
  {
    id: "does-it-call-a-model",
    question: "Does it call a model or upload my notes?",
    answer: (
      <>
        WorkContext itself does not call a model or upload data to a WorkContext
        service. Direct receiver delivery uses a local loopback connection.
        However, native send starts a new turn through your installed Claude
        Code or Codex agent, which may send the checkpoint to its configured
        model service and use its normal tools and permissions.
      </>
    ),
  },
  {
    id: "native-resume",
    question: "Can WorkContext continue in Claude Code or Codex directly?",
    answer: (
      <>
        The CLI can start a new turn in a selected persistent Claude Code
        session or Codex CLI thread with <code>send --agent claude</code> or{" "}
        <code>send --agent codex</code>. This is not attachment to an arbitrary
        active terminal or foreground process. The checkpoint is reviewed
        before sending, and the resumed agent acts under its normal
        configuration. A Windows live Codex thread check and a Claude client
        check with a local test provider were performed; hosted Claude, macOS,
        and repeat-use value remain unverified.
      </>
    ),
  },
  {
    id: "what-is-read",
    question: "What can WorkContext read?",
    answer: (
      <>
        It reads the session log you explicitly select and can include bounded
        excerpts in a saved checkpoint. Git may provide branch, revision, and
        changed-path metadata; if you explicitly request <code>--diff</code>,
        the selected tracked-file diff is also read and can be saved. It does
        not scan the whole source tree.
      </>
    ),
  },
  {
    id: "where-stored",
    question: "Where are handoffs stored, and can I delete them?",
    answer: (
      <>
        The CLI stores dated files outside the project in a
        per-user directory:{" "}
        <code>%USERPROFILE%\.workcontext\handoffs\</code> on Windows,{" "}
        <code>$XDG_DATA_HOME/workcontext/handoffs/</code> or{" "}
        <code>~/.local/share/workcontext/handoffs/</code> on Linux/WSL, and{" "}
        <code>~/Library/Application Support/WorkContext/handoffs/</code> on
        macOS. Each project has a subdirectory inside the handoffs directory.
        <code>WORKCONTEXT_HOME</code> can override the base directory.
        See <Link href="/docs/privacy">privacy and data</Link>.
      </>
    ),
  },
  {
    id: "overwrite",
    question: "Can a capture overwrite an existing handoff?",
    answer: (
      <>
        Never. Default saves get a unique dated filename. An explicit{" "}
        <code>--output</code> path that already exists is refused.
      </>
    ),
  },
  {
    id: "teams",
    question: "Can my team share handoffs?",
    answer: (
      <>
        There is no sync or team service. The CLI can send a reviewed checkpoint
        to a receiver waiting in the same project and local OS-user environment.
        Otherwise, export or paste the Markdown yourself.
      </>
    ),
  },
  {
    id: "git-required",
    question: "Do I need a Git repository?",
    answer: (
      <>
        No. You can choose a project directory before{" "}
        <code>git init</code>; the checkpoint clearly marks Git metadata as
        unavailable.
      </>
    ),
  },
  {
    id: "agent-limits",
    question: "Will an agent pick this up automatically?",
    answer: (
      <>
        Not automatically. For direct local delivery, the target agent must
        run <code>workcontext receive</code> and wait for the sender. Otherwise,
        paste the result of <code>workcontext resume</code> or give the agent
        access to the exported Markdown file. See{" "}
        <Link href="/docs/delivery">agent delivery</Link>.
      </>
    ),
  },
  {
    id: "limits",
    question: "What is the tool bad at right now?",
    answer: (
      <ul className="prose-list-tight">
        <li>
          Session suggestions are heuristic, can be incomplete or wrong, and
          require review.
        </li>
        <li>
          It only reads selected Claude Code and Codex logs. Other agents,
          unsaved editor buffers, and missing transcript events are unavailable.
        </li>
        <li>
          File completion is not inferred reliably; inspect files and verify
          validation results yourself.
        </li>
        <li>
          Local receiver delivery does not transfer code or itself resume an
          agent; the receiver must be waiting locally. Native resume starts a
          new turn in a selected Claude Code or Codex session. See the{" "}
          <Link href="/docs/delivery">delivery limits</Link> for validation
          status.
        </li>
        <li>
          A pattern scan catches some common secret formats and warns; it is
          incomplete and never redacts automatically. Choose{" "}
          <code>redact</code> at review to mask matches in every section.
        </li>
      </ul>
    ),
  },
];

export default function FaqPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">TRUST · 02</p>
        <h1>FAQ and known limits</h1>
        <p className="docs-lede">
          Direct answers to the questions the project keeps getting, including
          the ones where the honest answer is “not yet”.
        </p>
      </header>

      <article className="prose">
        {questions.map((item, index) => (
          <section className="faq-item" key={item.id} id={item.id}>
            <h2>
              <span className="faq-index">
                {String(index + 1).padStart(2, "0")}
              </span>
              {item.question}
            </h2>
            <div className="faq-answer">{item.answer}</div>
          </section>
        ))}

        <h2 id="still-unsure">Still unsure?</h2>
        <p>
          Read <Link href="/docs/quickstart">the quickstart</Link> and try one
          real handoff. If the next agent still needs a re-brief, that is useful
          evidence: open an issue describing what was missing.
        </p>
      </article>
    </>
  );
}
