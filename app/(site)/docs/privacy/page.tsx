import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy and data",
  description:
    "What WorkContext reads from selected sessions, what a saved checkpoint contains, and where local data is stored.",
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
          WorkContext needs no account or backend and makes no
          model call or cloud sync on its own. Session reading and delivery are
          explicit workflows; a native resumed agent can use its own model
          service. Review what is saved and sent.
        </p>
      </header>

      <article className="prose">
        <h2 id="what-it-reads">What the CLI reads</h2>
        <ul>
          <li>
            <strong>Your input.</strong> Notes and corrections entered during
            capture and review.
          </li>
          <li>
            <strong>A session log you select.</strong> The CLI can read
            supported Claude Code or Codex JSONL logs. It extracts recent public
            messages and tool events; it ignores reasoning and system messages.
          </li>
          <li>
            <strong>Native session selection.</strong> Claude resume reads the
            selected transcript&apos;s session and project identifiers.
            Codex&apos;s local App Server lists CLI threads for the selected
            project. WorkContext sends the reviewed checkpoint as a new turn
            through that agent interface; it does not import the full session
            transcript as part of native delivery.
          </li>
          <li>
            <strong>Git metadata.</strong> When available, local Git commands
            read the repository, branch, revision, and changed-path status.
            Git itself inspects the working tree to compute that status.
          </li>
          <li>
            <strong>Selected diffs.</strong> If you explicitly pass{" "}
            <code>--diff</code>, the CLI reads a bounded diff for that tracked
            path. It does not scan all project source files.
          </li>
        </ul>

        <h2 id="temporary-observation">What stays temporary</h2>
        <p>
          During <code>watch</code>, WorkContext keeps up to 40 recent excerpts
          in memory. It does not copy the full transcript into its store.
          <code>pause</code> stops new collection; <code>clear</code> discards
          the current excerpts; stopping without saving discards the buffer.
          The source agent may independently retain its own transcript.
        </p>

        <h2 id="saved-content">What a saved checkpoint contains</h2>
        <p>
          Saving is explicit. The Markdown may contain your notes, selected
          session excerpts, Git metadata, structured file progress, and a
          selected diff if requested. Draft JSON is written only if you
          explicitly choose <code>save draft</code>. A small pattern scan warns
          about some common credential formats before saving or sending. It
          reports only the match type and line number and is incomplete. It
          never redacts on its own; choosing <code>redact</code> at review masks
          matches in every section. Review sensitive content yourself.
        </p>

        <h2 id="where-data-is-stored">Where data is stored</h2>
        <table>
          <thead>
            <tr>
              <th>System</th>
              <th>Default handoff directory</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Windows</td>
              <td><code>%USERPROFILE%\.workcontext\handoffs\</code></td>
            </tr>
            <tr>
              <td>Linux and WSL</td>
              <td>
                <code>$XDG_DATA_HOME/workcontext/handoffs/</code>, or{" "}
                <code>~/.local/share/workcontext/handoffs/</code>
              </td>
            </tr>
            <tr>
              <td>macOS</td>
              <td>
                <code>~/Library/Application Support/WorkContext/handoffs/</code>
              </td>
            </tr>
          </tbody>
        </table>
        <p>
          Each project gets its own subdirectory below the handoffs directory.
          On WSL, the Linux home directory is used by default, separate from the
          Windows home directory.
        </p>
        <p>
          The CLI can override the base directory with an absolute{" "}
          <code>WORKCONTEXT_HOME</code>. <code>--output</code> writes to the
          explicit path you choose.
        </p>

        <h2 id="network">Network activity</h2>
        <p>
          WorkContext does not make model, analytics, telemetry, or cloud-sync
          requests on its own. Direct receiver delivery runs over an
          authenticated loopback connection on your machine; the checkpoint is
          not uploaded to a WorkContext service. Native send starts a new turn
          through the installed Claude Code CLI or Codex App Server. That agent
          may send the checkpoint and subsequent prompts to its configured
          model service and may use its normal tools, network access, and
          permissions. Package installation and updates use the package
          manager&apos;s normal network access.
        </p>

        <h2 id="website">The website</h2>
        <p>
          This website (<code>workcontext.me</code>) is static. It does not set
          tracking cookies, run analytics scripts, or collect project data.
        </p>

        <h2 id="deletion">Deleting your data</h2>
        <p>
          Delete individual Markdown checkpoints or the WorkContext handoff
          directory in your per-user data location. Delete saved draft JSON
          separately. Explicit exports remain at their chosen paths.
        </p>

        <p>
          Next: <Link href="/docs/faq">FAQ and known limits</Link>.
        </p>
      </article>
    </>
  );
}
