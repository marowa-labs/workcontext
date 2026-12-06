import type { Metadata } from "next";
import Link from "next/link";
import ScrollMotion from "../../components/ScrollMotion";
import { ArrowIcon } from "../../components/Icons";

export const metadata: Metadata = {
  title: "Roadmap",
  description:
    "What WorkContext is testing now, what comes next, and what is deliberately out of scope.",
  alternates: {
    canonical: "https://www.workcontext.me/roadmap",
  },
};

const repositoryUrl = "https://github.com/marowa-labs/workcontext";

const phases = [
  {
    number: "01",
    status: "IN PROGRESS",
    title: "Validate the problem",
    body: "Talk with developers who recently restarted or handed off an AI-assisted coding task. Understand their notes, prompts, and workarounds. Test whether a concise checkpoint saves time and is trusted enough to use.",
    bullets: [
      "Interview developers who lost task state mid-session",
      "Collect real notes and prompts people already write",
      "Test whether a short checkpoint is trusted",
    ],
  },
  {
    number: "02",
    status: "AVAILABLE",
    title: "Test the session handoff workflow",
    body: "The CLI can draft from selected Claude Code or Codex logs, save reviewed checkpoints outside the project, deliver to a local waiting receiver, or start a new turn in a selected persistent agent session.",
    bullets: [
      "Opt-in, bounded session excerpts and explicit save review",
      "Per-user dated storage; Git is optional",
      "Local send/receive requires a cooperating waiting agent",
      "Windows live Codex and Claude test-provider checks exist; hosted Claude, macOS, and repeat-use value remain unverified",
    ],
  },
  {
    number: "03",
    status: "NEXT",
    title: "Test repeat use",
    body: "Observe real handoffs between sessions or coding agents. Measure corrections, missed critical context, time to resume, and whether people use the workflow again without prompting. Keep or change the workflow based on observed behavior.",
    bullets: [
      "Measure time to resume",
      "Track missed or wrong context",
      "Watch for unprompted repeat use",
    ],
  },
  {
    number: "04",
    status: "NOT COMMITTED",
    title: "Consider extensions only after evidence",
    body: "Possible future directions include agent-specific entry points, editor support, optional sync, and shared team context. None is committed. Broader connectors, automatic capture, and team features need separate validation and clear privacy and permission designs.",
    bullets: [
      "Editor support",
      "Optional, explicit sharing",
      "Agent-specific entry points",
    ],
  },
];

const outOfScope = [
  "A general-purpose company knowledge base.",
  "Always-on capture of repositories, chats, or terminal activity.",
  "A large integrations catalog.",
  "Autonomous actions or replies in third-party tools.",
];

export default function RoadmapPage() {
  return (
    <>
      <ScrollMotion />
      <main id="main">
        <section className="page-hero page-width" data-reveal>
          <p className="eyebrow">
            <span className="accent-square" aria-hidden="true" />
            ROADMAP
          </p>
          <h1>
            A hypothesis,
            <br />
            <span>not a promise.</span>
          </h1>
          <p className="page-hero-lede">
            This roadmap lists what is being tested and in what order. It is not
            a feature list and it has no dates. The project is free and open
            source, and it changes when evidence says it should.
          </p>
        </section>

        <section className="section page-width" aria-labelledby="phases-title">
          <div className="section-heading" data-reveal>
            <p className="eyebrow">THE SEQUENCE</p>
            <h2 id="phases-title">
              Small steps,
              <br />
              <span>checked against use.</span>
            </h2>
          </div>
          <div className="roadmap-list">
            {phases.map((phase) => (
              <article className="roadmap-phase" key={phase.number} data-reveal>
                <div className="roadmap-phase-meta">
                  <span className="roadmap-phase-number">{phase.number}</span>
                  <span className="roadmap-status">{phase.status}</span>
                </div>
                <div className="roadmap-phase-body">
                  <h3>{phase.title}</h3>
                  <p>{phase.body}</p>
                  <ul>
                    {phase.bullets.map((bullet) => (
                      <li key={bullet}>{bullet}</li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="example-section" aria-labelledby="scope-title">
          <div className="page-width scope-layout">
            <div className="example-copy" data-reveal>
              <p className="eyebrow">OUT OF SCOPE</p>
              <h2 id="scope-title">
                What this
                <br />
                <span>is not.</span>
              </h2>
              <p>
                Knowing what a project refuses to become is part of the design.
                These are not on the first experiment, and some may never be.
              </p>
            </div>
            <ul className="scope-list" data-reveal>
              {outOfScope.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section page-width closing-simple" data-reveal>
          <p className="eyebrow">HAVE EVIDENCE?</p>
          <h2>Tell us where the checkpoint fails.</h2>
          <p className="section-intro">
            The most useful contribution right now is a real task where the
            handoff lost something important.
          </p>
          <div className="hero-actions">
            <a
              className="button button-primary"
              href={`${repositoryUrl}/issues/new`}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open an issue
              <ArrowIcon diagonal />
            </a>
            <Link className="button button-quiet" href="/docs/quickstart">
              Try the quickstart
              <ArrowIcon />
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
