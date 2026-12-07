import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";
import { publishedCliVersion } from "../../../lib/cli-version";

export const metadata: Metadata = {
  title: "Installation",
  description:
    "Install the published WorkContext CLI or build it from source.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/install",
  },
};

export default function InstallPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">START HERE · 01</p>
        <h1>Installation</h1>
        <p className="docs-lede">
          The published package is <code>{publishedCliVersion}</code>, with session capture,

          per-user storage, project selection, local delivery, and native
          resumption for selected persistent sessions.
        </p>
      </header>

      <article className="prose">
        <div className="callout callout-warn">
          <strong>Current release: {publishedCliVersion}.</strong> Install with your preferred
          package manager below. Follow “From source” only if you want to build
          the working checkout yourself.
        </div>

        <h2 id="requirements">Requirements</h2>
        <ul>
          <li>
            <strong>Node.js 20.9 or later.</strong> The package declares it as an
            engine requirement and will not run on older versions.
          </li>
          <li>
            <strong>Git is optional.</strong> It adds
            branch, revision, and status metadata when a local repository is
            available.
          </li>
        </ul>

        <h2 id="npm">npm</h2>
        <CodeBlock
          label="npm"
          code="npm install --global @marowa-labs/workcontext"
          caption={`Installs the published ${publishedCliVersion} package on macOS, Linux, and Windows.`}
        />

        <h2 id="bun">Bun</h2>
        <CodeBlock
          label="bun"
          code="bun add --global @marowa-labs/workcontext"
          caption={`Installs the published ${publishedCliVersion} package; Node.js 20.9+ is still required.`}
        />

        <h2 id="homebrew">Homebrew</h2>
        <CodeBlock
          label="homebrew"
          code="brew install https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb"
          caption={`Installs the published ${publishedCliVersion} package on macOS and Linux.`}
        />

        <h2 id="shell">Shell installer</h2>
        <p>
          On macOS or Linux, the POSIX shell installer checks for Node.js
          20.9+ and npm, then installs the published <code>{publishedCliVersion}</code>{" "}
          package globally.
        </p>
        <CodeBlock
          label="shell"
          code="curl -fsSL https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.sh | sh"
        />

        <h2 id="windows">Windows</h2>
        <p>
          Install Node.js 20.9+ and run from PowerShell. The script installs
          the published <code>{publishedCliVersion}</code> package through npm and does not
          change your execution policy permanently.
        </p>
        <CodeBlock
          label="powershell"
          code='powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.ps1 | iex"'
        />

        <h2 id="without-installing">Try it without installing</h2>
        <p>
          To try the published capture flow once, run:
        </p>
        <CodeBlock label="npm" code="npx @marowa-labs/workcontext capture" />

        <h2 id="from-source">From a source checkout</h2>
        <p>
          Use this path to build the current workflow from source, including
          selected session capture and local delivery.
        </p>
        <CodeBlock
          label="shell"
          code={`git clone https://github.com/marowa-labs/workcontext.git
cd workcontext/cli
npm ci
npm test
npm link`}
          caption="npm link exposes the source checkout's workcontext command globally."
        />
        <p>
          If you would rather not link it globally, build and call the entry
          point directly:
        </p>
        <CodeBlock
          label="shell"
          code={`npm run build
node /path/to/workcontext/cli/dist/index.js capture`}
        />

        <h2 id="verify">Verify the install</h2>
        <p>
          After <code>npm install --global @marowa-labs/workcontext</code> (or Bun/Homebrew),
          the welcome screen prints automatically from the <code>postinstall</code>
          script. It shows the version, detected agent CLIs on your <code>PATH</code>,
          and a numbered quick-start menu.
        </p>
        <CodeBlock
          label="shell"
          code={`workcontext --version
workcontext --help`}
          caption={`The published release prints ${publishedCliVersion} and includes watch, sessions, receive, send, update, and uninstall.`}
        />

        <h2 id="package-names">A note on package names</h2>
        <p>
          Older drafts of the site referred to{" "}
          <code>@marowa-labs/workcontext-cli</code>. That separate package name
          remains on the old 0.1.0 release; the short name{" "}
          <code>@marowa-labs/workcontext</code> is the one to use going forward.
          If you have the older package installed, uninstall it before switching
          so you do not end up with duplicate global links. Both npm
          package names may be installed side by side; the old package name
          remains on its original 0.1.0 release.
        </p>

        <h2 id="troubleshooting">Troubleshooting</h2>
        <table>
          <thead>
            <tr>
              <th>Message</th>
              <th>What to do</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>
                <code>workcontext: command not found</code>
              </td>
              <td>
                Your global npm or Bun binary directory is not on <code>PATH</code>.
                Run <code>npm bin -g</code> (or <code>bun pm bin -g</code>) and
                add that directory to your shell profile.
              </td>
            </tr>
            <tr>
              <td>
                <code>Git command failed (rev-parse --show-toplevel)</code>
              </td>
              <td>
                The published <code>{publishedCliVersion}</code> command supports projects
                without Git. Use{" "}
                <code>--dir</code> to select a project folder.
              </td>
            </tr>
            <tr>
              <td>
                <code>Handoff output must use the .md extension</code>
              </td>
              <td>
                <code>--output</code> only accepts a Markdown path. Rename the
                file.
              </td>
            </tr>
            <tr>
              <td>
                <code>A file already exists at …</code>
              </td>
              <td>
                WorkContext never overwrites. Choose a different{" "}
                <code>--output</code> path.
              </td>
            </tr>
            <tr>
              <td>
                Engine or syntax error on start
              </td>
              <td>
                Check <code>node --version</code>. The CLI needs 20.9.0 or later.
              </td>
            </tr>
          </tbody>
        </table>

        <p>
          Next: <Link href="/docs/quickstart">capture your first handoff</Link>.
        </p>
      </article>
    </>
  );
}
