import type { Metadata } from "next";
import Link from "next/link";
import ScrollMotion from "../../components/ScrollMotion";
import { ArrowIcon } from "../../components/Icons";

export const metadata: Metadata = {
  title: "Changelog",
  description:
    "Release notes and changes to the WorkContext CLI and website.",
  alternates: {
    canonical: "https://www.workcontext.me/changelog",
  },
};

const releases = [
  {
    version: "0.2.2",
    date: "December 2026",
    name: "Unified install welcome & quick-start menu",
    summary:
      "A quality-of-life release featuring immediate welcome upon global install and quick-start menu on every no-argument launch.",
    changes: [
      {
        kind: "Added",
        items: [
          "Automatic welcome banner display via postinstall script on global npm/Bun/Homebrew installs",
          "Always-available welcome screen and quick-start menu when launching `workcontext` without arguments",
        ],
      },
    ],
  },
  {
    version: "0.2.1",
    date: "December 2026",
    name: "Fix project identity across symlinks",
    summary:
      "A cross-platform patch release that recognizes symlink and real paths as the same project.",
    changes: [
      {
        kind: "Fixed",
        items: [
          "Claude and Codex session matching now handles projects opened through symlinked paths",
          "Project checkpoint storage keys now resolve symlinks consistently across macOS, Linux, and Windows",
        ],
      },
    ],
  },
  {
    version: "0.2.0",
    date: "December 2026",
    name: "Resume interrupted work",
    summary:
      "A local CLI for drafting, reviewing, storing, and delivering coding-task checkpoints across sessions and agents.",
    changes: [
      {
        kind: "Added",
        items: [
          "Optional in-memory observation of a selected Claude Code or Codex transcript",
          "Per-user checkpoint storage, project selection, and support for projects without Git",
          "Task history, named JSON input, file progress, and workspace checks on resume",
          "Reviewed delivery to a local agent waiting on the receive command",
          "Reviewed native resume to a selected persistent Claude Code session or Codex CLI thread",
          "Warning-only pattern scan for some common secret formats",
          "Global update and uninstall commands for supported npm, Bun, and Homebrew installs",
        ],
      },
      {
        kind: "Limits",
        items: [
          "Transcript suggestions are heuristic and require review; WorkContext itself does not call a model",
          "Local receiver delivery requires a cooperating receiver; native resume starts a new turn and is not arbitrary live-terminal attachment",
          "Secret warnings are incomplete and do not redact; review all checkpoint content",
          "Hosted Claude continuation, native macOS behavior, and whether live handoffs save time remain unverified",
        ],
      },
    ],
  },
  {
    version: "0.1.0",
    date: "December 2026",
    name: "First public prototype",
    summary:
      "The first experimental release: a local CLI that writes a human-reviewed Markdown checkpoint.",
    changes: [
      {
        kind: "Added",
        items: [
          "workcontext capture with seven prompts, two required",
          "Git branch, repository name, and changed-path snapshot",
          "Timestamps and collision-safe filenames under .workcontext/handoffs/",
          "workcontext list, newest first",
          "workcontext resume, including explicit paths",
          "Non-interactive --output flag that refuses to overwrite",
          "Homebrew formula, Windows install script, and npm and Bun install paths",
        ],
      },
      {
        kind: "Changed",
        items: [
          "The package is published as @marowa-labs/workcontext; the earlier @marowa-labs/workcontext-cli name remains available at the same version",
          "Resume status messages go to stderr so stdout stays clean for piping",
        ],
      },
      {
        kind: "Deliberately not included",
        items: [
          "Agent detection or native integrations",
          "Automatic capture of sessions or terminal history",
          "Any network request, telemetry, or model call",
        ],
      },
    ],
  },
];

export default function ChangelogPage() {
  return (
    <>
      <ScrollMotion />
      <main id="main">
        <section className="page-hero page-width" data-reveal>
          <p className="eyebrow">
            <span className="accent-square" aria-hidden="true" />
            CHANGELOG
          </p>
          <h1>
            What changed,
            <br />
            <span>and when.</span>
          </h1>
          <p className="page-hero-lede">
            Release notes for the CLI and the site. The project is early, so
            versions are few and each one is a deliberate step.
          </p>
        </section>

        <section className="section page-width" aria-label="Releases">
          <div className="changelog-list">
            {releases.map((release) => (
              <article className="release" key={release.version} data-reveal>
                <header className="release-header">
                  <div>
                    <span className="release-version">v{release.version}</span>
                    <h2>{release.name}</h2>
                  </div>
                  <span className="release-date">{release.date}</span>
                </header>
                <p className="release-summary">{release.summary}</p>
                {release.changes.map((group) => (
                  <div className="release-group" key={group.kind}>
                    <h3>{group.kind}</h3>
                    <ul>
                      {group.items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </section>

        <section className="section page-width closing-simple" data-reveal>
          <p className="eyebrow">FOLLOW ALONG</p>
          <h2>Built in public.</h2>
          <p className="section-intro">
            Every change ships on the main branch first. The repository is the
            source of truth.
          </p>
          <div className="hero-actions">
            <Link className="button button-primary" href="/docs">
              Read the docs
              <ArrowIcon />
            </Link>
            <a
              className="button button-quiet"
              href="https://github.com/marowa-labs/workcontext"
              target="_blank"
              rel="noopener noreferrer"
            >
              View on GitHub
              <ArrowIcon diagonal />
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
