import type { Metadata } from "next";
import Link from "next/link";
import HandoffStage from "../components/HandoffStage";
import ScrollMotion from "../components/ScrollMotion";
import { ArrowIcon } from "../components/Icons";

const repositoryUrl = "https://github.com/marowa-labs/workcontext";

export const metadata: Metadata = {
  title: "WorkContext — carry the work between sessions",
  description:
    "An open-source project exploring portable, human-reviewed handoffs for AI-assisted coding work.",
  alternates: {
    canonical: "https://www.workcontext.me/",
  },
  openGraph: {
    title: "WorkContext — carry the work between sessions",
    description:
      "Portable, human-reviewed context handoffs for AI-assisted coding work.",
    url: "https://www.workcontext.me/",
    siteName: "WorkContext",
    type: "website",
  },
};

const steps = [
  {
    number: "01",
    title: "Save the state",
    description:
      "Capture the goal, current progress, decisions, and what you already tried.",
  },
  {
    number: "02",
    title: "Review what matters",
    description:
      "Keep the handoff readable and correctable. The next session should not inherit guesses as facts.",
  },
  {
    number: "03",
    title: "Resume the work",
    description:
      "Bring a compact checkpoint into a fresh session or another coding agent.",
  },
];

const contextFields = [
  {
    label: "Goal",
    value: "Add a readable Markdown preview before importing a file.",
  },
  {
    label: "Decision",
    value: "Keep the original source link with each imported excerpt.",
  },
  {
    label: "Tried",
    value: "Removing frontmatter made it harder to review the source.",
  },
  {
    label: "Next",
    value: "Test a long Markdown file with several code blocks.",
  },
];

const installOptions = [
  {
    name: "npm",
    platform: "macOS · Linux · Windows",
    command: "npm install --global @marowa-labs/workcontext",
  },
  {
    name: "Bun",
    platform: "macOS · Linux · Windows",
    command: "bun add --global @marowa-labs/workcontext",
  },
  {
    name: "Homebrew",
    platform: "macOS · Linux",
    command:
      "brew install https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb",
  },
  {
    name: "PowerShell",
    platform: "Windows",
    command:
      'powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.ps1 | iex"',
  },
];

export default function HomePage() {
  return (
    <>
      <ScrollMotion />

      <main id="main">
        <div className="announcement">
          <span className="announcement-dot" aria-hidden="true" />
          Open source, early build
          <span className="announcement-divider" aria-hidden="true">
            /
          </span>
          Experimental CLI prototype
        </div>

        <section className="hero page-width" aria-labelledby="hero-title">
          <div className="hero-copy" data-reveal>
            <p className="eyebrow">
              <span className="accent-square" aria-hidden="true" />
              Context handoffs for AI-assisted coding
            </p>
            <h1 id="hero-title">
              Carry the work.
              <br />
              <span>Not the re-brief.</span>
            </h1>
            <p className="hero-description">
              WorkContext is an open-source project exploring a portable,
              human-reviewed way to carry task context between coding sessions
              and agents.
            </p>
            <div className="hero-actions">
              <Link className="button button-primary" href="/docs/quickstart">
                Start in five minutes
                <ArrowIcon />
              </Link>
              <Link className="button button-quiet" href="/docs">
                Read the docs
                <ArrowIcon />
              </Link>
            </div>
            <div className="hero-facts" aria-label="Project facts">
              <span>Free &amp; open source</span>
              <span>Local-first</span>
              <span>No agent conversations captured</span>
            </div>
          </div>

          <HandoffStage />
        </section>

        <section className="signal-band" aria-label="Project principle">
          <div className="page-width signal-band-inner" data-reveal>
            <span className="signal-number">01 / THE IDEA</span>
            <p>
              A chat holds the conversation.
              <strong> The handoff should hold the state of the work.</strong>
            </p>
            <span className="signal-mark" aria-hidden="true">
              W
            </span>
          </div>
        </section>

        <section
          className="section page-width approach-section"
          id="approach"
          aria-labelledby="approach-title"
        >
          <div className="section-heading" data-reveal>
            <p className="eyebrow">THE INTENDED LOOP</p>
            <h2 id="approach-title">
              Enough context to
              <br />
              <span>keep moving.</span>
            </h2>
            <p className="section-intro">
              The first experiment is deliberately small: preserve the important
              parts of a coding task, let a person check them, and make it easier
              to continue elsewhere.
            </p>
          </div>
          <div className="steps-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number} data-reveal>
                <span className="step-number">{step.number}</span>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section
          className="example-section"
          id="example"
          aria-labelledby="example-title"
        >
          <div className="page-width example-layout">
            <div className="example-copy" data-reveal>
              <p className="eyebrow">A CHECKPOINT, NOT A TRANSCRIPT</p>
              <h2 id="example-title">
                Keep the details that
                <br />
                <span>change the next move.</span>
              </h2>
              <p>
                A useful handoff should say what “done” means, what was decided,
                what failed, and where to pick up. This example shows the format;
                the CLI writes the same structure from your own notes.
              </p>
              <Link className="text-link" href="/docs/handoff">
                See the handoff format
                <ArrowIcon />
              </Link>
            </div>
            <div className="contract-card" data-reveal>
              <div className="contract-topline">
                <span>EXAMPLE / CONTEXT CHECKPOINT</span>
                <span className="contract-format">MARKDOWN</span>
              </div>
              <dl>
                {contextFields.map((field, index) => (
                  <div className="contract-row" key={field.label}>
                    <dt>
                      <span className="contract-index">0{index + 1}</span>
                      {field.label}
                    </dt>
                    <dd>{field.value}</dd>
                  </div>
                ))}
              </dl>
              <div className="contract-foot">
                <span>Plain Markdown</span>
                <span>Reviewed by a person, not generated by a model</span>
              </div>
            </div>
          </div>
        </section>

        <section
          className="section page-width getting-started"
          id="install"
          aria-labelledby="install-title"
        >
          <div className="getting-started-copy" data-reveal>
            <p className="eyebrow">GETTING STARTED</p>
            <h2 id="install-title">
              Try the early
              <br />
              <span>CLI prototype.</span>
            </h2>
            <p>
              Create a local Markdown handoff from notes you enter and Git
              metadata. The prototype does not read agent sessions or integrate
              directly with Codex, Claude Code, or OpenCode.
            </p>
            <div className="status-note">
              <span className="status-note-mark" aria-hidden="true">
                !
              </span>
              Version 0.1.0 is an experimental prototype for hands-on testing,
              not a production tool.
            </div>
            <Link className="button button-primary" href="/docs/install">
              Installation guide
              <ArrowIcon />
            </Link>
          </div>
          <div className="install-card" data-reveal>
            <div className="install-card-header">
              <span className="terminal-mark" aria-hidden="true">
                &gt;_
              </span>
              <span>INSTALL THE CLI</span>
              <span className="install-release-badge">v0.1.0</span>
            </div>
            <div className="install-method-list">
              {installOptions.map((option) => (
                <div className="install-method" key={option.name}>
                  <div className="install-method-heading">
                    <span className="install-method-name">{option.name}</span>
                    <span className="install-method-platform">
                      {option.platform}
                    </span>
                  </div>
                  <code>{option.command}</code>
                </div>
              ))}
            </div>
            <p>
              Requires Node.js 20.9 or later and Git. See the{" "}
              <Link href="/docs/install">installation guide</Link> for the
              source-checkout path and platform notes.
            </p>
          </div>
        </section>

        <section className="closing-grid page-width">
          <article
            className="closing-card privacy-card"
            id="privacy"
            data-reveal
            aria-labelledby="privacy-title"
          >
            <p className="eyebrow">PRIVACY, BY DEFAULT</p>
            <h2 id="privacy-title">Local-first is a direction, not a claim.</h2>
            <p>
              The CLI stores the notes you enter and Git branch/status metadata
              locally. Git may inspect working files to calculate status, but
              their contents are not included in the handoff. No agent
              conversations are captured and no data is sent over the network.
            </p>
            <span className="card-footnote">
              No project content is submitted through this page.
            </span>
          </article>
          <article
            className="closing-card contribute-card"
            id="contribute"
            data-reveal
            aria-labelledby="contribute-title"
          >
            <p className="eyebrow">BUILT IN THE OPEN</p>
            <h2 id="contribute-title">Help shape the first useful version.</h2>
            <p>
              Challenge the assumptions, share a handoff format that works,
              improve the docs, or help test the idea with real coding tasks.
            </p>
            <div className="contribute-links">
              <a
                className="text-link"
                href={`${repositoryUrl}/blob/main/CONTRIBUTING.md`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Contribution guide
                <ArrowIcon diagonal />
              </a>
              <a
                className="text-link"
                href={`${repositoryUrl}/issues`}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open an issue
                <ArrowIcon diagonal />
              </a>
            </div>
          </article>
        </section>
      </main>
    </>
  );
}
