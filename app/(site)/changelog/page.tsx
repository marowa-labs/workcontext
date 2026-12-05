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
