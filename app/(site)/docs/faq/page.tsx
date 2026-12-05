import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "FAQ and known limits",
  description:
    "Honest answers about agent detection, automatic capture, teams, portability, and the known gaps in the WorkContext prototype.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/faq",
  },
};

const questions = [
  {
    id: "why-not-automatic",
    question: "Why is capture manual instead of automatic?",
    answer: (
      <>
        Automatic capture means reading agent sessions, terminal history, or
        repository state without a person deciding what is worth keeping. That
        is a much larger privacy and correctness claim than this project has
        earned. A manual checkpoint is easy to inspect, correct, and delete, and
        it is the smallest version worth testing. If people use it repeatedly,
        automation can be considered with a clear consent model.
      </>
    ),
  },
  {
    id: "agent-detection",
    question: "Does it detect which coding agents I have installed?",
    answer: (
      <>
        No. The CLI never looks for Claude Code, Codex, OpenCode, Cursor, or any
        other tool. It writes a Markdown file and prints Markdown to the
        output. That is deliberate: nothing breaks when an agent changes its
        internals, and you decide which agent sees the handoff.
      </>
    ),
  },
  {
    id: "does-it-call-a-model",
    question: "Does it call a model or send my notes anywhere?",
    answer: (
      <>
        No. There is no API key, no model call, and no network request. The
        command pads your answers and Git metadata into a template and writes
        the result locally.
      </>
    ),
  },
  {
    id: "does-it-read-code",
    question: "Does it read my source code?",
    answer: (
      <>
        It does not read file contents. It runs standard Git commands to get the
        repository name, branch, and the short status list. Git itself inspects
        the working tree to compute that status; the handoff stores only the
        paths and status codes.
      </>
    ),
  },
  {
    id: "where-stored",
    question: "Where are handoffs stored, and can I delete them?",
    answer: (
      <>
        By default in <code>.workcontext/handoffs/</code> inside the repository,
        or at a path you pass with <code>--output</code>. They are ordinary
        Markdown files. Delete the directory or an individual file to remove
        them. See <Link href="/docs/privacy">privacy and data</Link>.
      </>
    ),
  },
  {
    id: "overwrite",
    question: "Can a capture overwrite an existing handoff?",
    answer: (
      <>
        Never. If saving to the default folder, a name collision gets a numeric
        suffix. If you pass an explicit <code>--output</code> path that already
        exists, the command refuses and exits with status 1.
      </>
    ),
  },
  {
    id: "teams",
    question: "Can my team share handoffs?",
    answer: (
      <>
        Only the way you share any file. Commit the handoff, put it in a pull
        request, or paste it into a shared document. There is no sync, no
        account, no server, and no team workspace in this release. Shared team
        context is a possible future direction but is not committed.
      </>
    ),
  },
  {
    id: "git-required",
    question: "Do I need a Git repository?",
    answer: (
      <>
        Yes. Every command must run inside a Git repository, because the
        handoff records branch and changed-path metadata. If you want a
        checkpoint outside Git, capture with <code>--output</code> from inside a
        repository and move the file.
      </>
    ),
  },
  {
    id: "agent-limits",
    question: "Will an agent pick this up automatically?",
    answer: (
      <>
        Not unless you ask it to. Point the agent at the file or paste the
        checkpoint, with an instruction to continue from the next action. The{" "}
        <Link href="/docs/agents">switching agents</Link> page has the exact
        wording.
      </>
    ),
  },
  {
    id: "limits",
    question: "What is the tool bad at right now?",
    answer: (
      <ul className="prose-list-tight">
        <li>It cannot know whether your notes are complete or accurate.</li>
        <li>
          It has no vocabulary for large multi-repository tasks beyond the
          current branch.
        </li>
        <li>
          It does not summarize; a vague capture produces a vague handoff.
        </li>
        <li>
          It has no built-in viewer. Review happens in your editor.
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
              <span className="faq-index">0{index + 1}</span>
              {item.question}
            </h2>
            <div className="faq-answer">{item.answer}</div>
          </section>
        ))}

        <h2 id="still-unsure">Still unsure?</h2>
        <p>
          Read <Link href="/docs/quickstart">the quickstart</Link> and try one
          capture on real work. If the checkpoint does not help the next
          session, that is a useful result too. Open an issue with what was
          missing.
        </p>
      </article>
    </>
  );
}
