import type { Metadata } from "next";
import Link from "next/link";
import { ArrowIcon } from "../../components/Icons";
import { publishedCliVersion } from "../../lib/cli-version";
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
          DOCUMENTATION · CLI {publishedCliVersion}
        </p>
        <h1>Carry the state of the work.</h1>
        <p className="docs-lede">
          WorkContext can draft a portable checkpoint from a selected coding
          session or structured notes. Review it, save it in your user data
          directory, then resume manually or deliver it to a local waiting
          receiver or start a new turn in a selected Claude Code or Codex
          session.
        </p>
      </header>

      <article className="prose">
        <div className="callout">
          <strong>Status: experimental CLI release.</strong> WorkContext
          supports opt-in Claude Code and Codex session excerpts, project-aware
          storage, reviewed local delivery, and native resumption of selected
          persistent Claude Code or Codex sessions. WorkContext itself does not
          call a model or upload data to a WorkContext service; a native resumed
          agent may use its configured model and tools.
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

        <h2 id="what-it-does">What the CLI does today</h2>
        <ul>
          <li>
            Observes a user-selected Claude Code or Codex transcript on request
            and drafts a checkpoint from recent public messages and tool
            events. The entire transcript is not copied into the handoff.
          </li>
          <li>
            Supports structured notes, per-file progress, and an explicitly
            selected Git diff. Git is optional; a new project can be captured
            without initializing a repository.
          </li>
          <li>
            Stores dated checkpoints outside the project in a per-user data
            directory, or at an explicit output path.
          </li>
          <li>
            Checks for detectable workspace changes on resume and can deliver a
            reviewed checkpoint to a local agent waiting on{" "}
            <code>workcontext receive</code>.
          </li>
          <li>
            Can start a new turn in a selected persistent Claude Code or Codex
            session after review; it does not attach to an arbitrary active
            terminal.
          </li>
          <li>Never overwrites an existing checkpoint.</li>
        </ul>

        <h2 id="what-it-is-not">What it deliberately is not</h2>
        <ul>
          <li>
            <strong>Not a universal agent integration.</strong> Session reading
            is limited to selected Claude Code and Codex logs. Other agents
            require manual notes or a Markdown handoff.
          </li>
          <li>
            <strong>Not a transcript archive or reliable AI summary.</strong>{" "}
            Observation is opt-in and temporary; suggestions are heuristic and
            must be reviewed. Saved checkpoints may include selected excerpts.
          </li>
          <li>
            <strong>Not a knowledge base.</strong> It is a checkpoint for one
            active task, not a company wiki or a second brain.
          </li>
          <li>
            <strong>Not arbitrary live-session attachment.</strong> Native send
            resumes only a selected persistent Claude Code or Codex session;
            local receiver delivery requires the target to wait on a command.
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
          <Link href="/docs/quickstart">quickstart</Link>. To understand what is
          read and retained, start with{" "}
          <Link href="/docs/privacy">privacy and data</Link>.
        </p>
      </article>
    </>
  );
}
