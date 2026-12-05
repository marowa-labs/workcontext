import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy and data",
  description:
    "What the WorkContext CLI reads, where it stores checkpoints, and what is never sent over the network.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/privacy",
  },
};

export default function PrivacyPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">TRUST · 01</p>
        <h1>Privacy and data</h1>
        <p className="docs-lede">
          WorkContext is local-first by design. The CLI does not have a backend,
          does not send analytics, and does not require an account.
        </p>
      </header>

      <article className="prose">
        <h2 id="what-it-reads">What the CLI reads</h2>
        <ul>
          <li>
            <strong>Your keyboard input.</strong> The notes you type into the
            prompts during <code>workcontext capture</code>.
          </li>
          <li>
            <strong>Git metadata.</strong> Through standard Git commands executed
            locally (<code>git rev-parse</code>, <code>git branch</code>,{" "}
            <code>git status</code>), it reads the repository name, current branch
            name, and changed file paths.
          </li>
          <li>
            <strong>Working files (via Git).</strong> Git itself inspects your
            working tree to determine file status (modified, added, untracked).
            WorkContext reads the resulting status lines.
          </li>
        </ul>

        <h2 id="what-is-never-read">What is never read</h2>
        <ul>
          <li>
            <strong>File contents.</strong> WorkContext never reads the source
            code inside your files. The changed-path list contains filenames
            only.
          </li>
          <li>
            <strong>Coding agent conversations.</strong> It does not read your chat
            history with Claude Code, Codex, OpenCode, or Cursor.
          </li>
          <li>
            <strong>Environment variables or credentials.</strong> It ignores
            everything outside the repository state and your manual prompt
            answers.
          </li>
        </ul>

        <h2 id="where-data-is-stored">Where data is stored</h2>
        <p>
          By default, every captured handoff is saved locally inside your Git
          repository at:
        </p>
        <pre><code>.workcontext/handoffs/handoff-&lt;timestamp&gt;.md</code></pre>
        <p>
          If you use the <code>--output</code> flag, it is written to the exact
          path you specify (such as an Obsidian vault folder).
        </p>
        <div className="callout">
          <strong>Git status.</strong> Because <code>.workcontext/</code> lives
          inside your repository, Git will notice untracked handoff files. You can
          commit them to share with teammates, or add <code>.workcontext/</code> to
          your <code>.gitignore</code> if you want them strictly local.
        </div>

        <h2 id="network">Network activity</h2>
        <p>
          The CLI makes <strong>zero network calls</strong>. There is no telemetry,
          no analytics, no crash reporting, and no cloud backup. When you run the
          CLI, nothing leaves your machine.
        </p>

        <h2 id="website">The website</h2>
        <p>
          This website (<code>workcontext.me</code>) is static. It does not set
          tracking cookies, run analytics scripts, or collect project data.
        </p>

        <h2 id="deletion">Deleting your data</h2>
        <p>
          To delete your handoffs, simply remove the <code>.workcontext/</code>{" "}
          directory from your repository or delete individual files. Because
          everything is local Markdown, you are always in complete control.
        </p>

        <p>
          Next: <Link href="/docs/faq">FAQ and known limits</Link>.
        </p>
      </article>
    </>
  );
}
