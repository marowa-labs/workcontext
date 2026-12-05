import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "../../components/Icons";
import { docsSections } from "../../lib/docs-nav";

export const metadata: Metadata = {
  title: "Documentation",
  description:
    "Install the WorkContext CLI, capture your first checkpoint, and carry a coding task between sessions or agents.",
  alternates: {
    canonical: "https://www.workcontext.me/docs",
  },
};

export default function DocsOverview() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">
          <span className="accent-square" aria-hidden="true" />
          DOCUMENTATION · v0.1.0
        </p>
        <h1>Carry the state of the work.</h1>
        <p className="docs-lede">
          WorkContext is a small command-line tool that writes a portable,
          human-reviewed checkpoint for a coding task. You capture it before a
          session ends, and the next session or agent reads it instead of
          starting from nothing.
        </p>
      </header>

      <article className="prose">
        <div className="callout">
          <strong>Status: experimental.</strong> Version 0.1.0 is a prototype
          for hands-on testing. It does not capture agent conversations, call a
          model, or send anything over the network.
        </div>

        <h2 id="the-problem">The problem it is aimed at</h2>
        <p>
          When a coding agent hits a usage limit, compacts its context, or you
          simply open a new session, the new agent starts with none of the
          task state. The code is still on disk, but the goal, the decisions,
          the approaches that already failed, and the next step are not. People
          rebuild that state by hand, again and again, or become the messenger
          between two tools.
        </p>
        <p>
          WorkContext does not try to remember everything. It gives you one
          short artifact that answers: what are we doing, what is done, what was
          decided, what failed, and what happens next?
        </p>

        <h2 id="what-it-does">What the prototype does today</h2>
        <ul>
          <li>
            Asks seven short questions about the task and accepts optional
            answers.
          </li>
          <li>
            Reads the current Git branch, repository name, and changed-path
            status. Git may inspect working files to compute status; their
            contents are not written into the handoff.
          </li>
          <li>
            Writes a plain Markdown file to{" "}
            <code>.workcontext/handoffs/</code> inside the repository, or to a
            path you choose.
          </li>
          <li>
            Prints a saved handoff to stdout so you can review it and hand it to
            another tool.
          </li>
          <li>Never overwrites an existing file.</li>
        </ul>

        <h2 id="what-it-is-not">What it deliberately is not</h2>
        <ul>
          <li>
            <strong>Not an agent integration.</strong> It does not detect,
            launch, or hook into Claude Code, Codex, OpenCode, or any other
            tool.
          </li>
          <li>
            <strong>Not automatic memory.</strong> You decide what is captured
            and you review it before it is used.
          </li>
          <li>
            <strong>Not a knowledge base.</strong> It is a checkpoint for one
            active task, not a company wiki or a second brain.
          </li>
          <li>
            <strong>Not a model feature.</strong> No prompt is sent anywhere. It
            is Markdown in, Markdown out.
          </li>
        </ul>

        <h2 id="whats-in-these-docs">What is in these docs</h2>
        <div className="docs-cards">
          {docsSections
            .filter((section) => section.id !== "start")
            .flatMap((section) => section.links)
            .concat(
              docsSections[0].links.filter((link) => link.href !== "/docs"),
            )
            .map((link, index) => (
              <Link className="docs-card" href={link.href} key={link.href}>
                <span className="docs-card-index">0{index + 1}</span>
                <h3>{link.title}</h3>
                <p>{link.summary}</p>
                <span className="docs-card-arrow">
                  Read
                  <ArrowIcon />
                </span>
              </Link>
            ))}
        </div>

        <h2 id="next">Where to start</h2>
        <p>
          If you just want to try it, go to the{" "}
          <Link href="/docs/quickstart">quickstart</Link>. If you want to
          understand what ends up in the file first, read{" "}
          <Link href="/docs/handoff">the handoff file</Link>.
        </p>
      </article>
    </>
  );
}
