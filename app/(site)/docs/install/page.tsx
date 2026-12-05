import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";

export const metadata: Metadata = {
  title: "Installation",
  description:
    "Install the WorkContext CLI with npm, Bun, Homebrew, PowerShell, or from a source checkout.",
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
          WorkContext ships as a Node.js CLI with a single command,{" "}
          <code>workcontext</code>. Pick any install channel below. All of them
          run the same local program.
        </p>
      </header>

      <article className="prose">
        <h2 id="requirements">Requirements</h2>
        <ul>
          <li>
            <strong>Node.js 20.9 or later.</strong> The package declares it as an
            engine requirement and will not run on older versions.
          </li>
          <li>
            <strong>Git.</strong> The CLI reads branch and changed-path status
            from the repository you are in.
          </li>
          <li>
            <strong>A Git repository.</strong> Run every command from inside the
            repository you want to capture.
          </li>
        </ul>

        <h2 id="npm">npm</h2>
        <CodeBlock
          label="npm"
          code="npm install --global @marowa-labs/workcontext"
          caption="Works on macOS, Linux, and Windows with Node.js installed."
        />

        <h2 id="bun">Bun</h2>
        <CodeBlock
          label="bun"
          code="bun add --global @marowa-labs/workcontext"
          caption="Bun installs the same Node-based CLI, so Node.js 20.9+ is still required."
        />

        <h2 id="homebrew">Homebrew</h2>
        <CodeBlock
          label="homebrew"
          code="brew install https://raw.githubusercontent.com/marowa-labs/workcontext/main/Formula/workcontext.rb"
          caption="macOS and Linux. The formula depends on the node formula."
        />

        <h2 id="shell">Shell installer</h2>
        <p>
          On macOS or Linux, install with the project&apos;s POSIX shell
          installer. It checks for Node.js 20.9+ and npm before installing the
          CLI globally.
        </p>
        <CodeBlock
          label="shell"
          code="curl -fsSL https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.sh | sh"
        />

        <h2 id="windows">Windows</h2>
        <p>
          Install Node.js 20.9+ and Git, then run from PowerShell. The script
          checks your Node version, installs through npm, and does not change
          your execution policy permanently.
        </p>
        <CodeBlock
          label="powershell"
          code='powershell -ExecutionPolicy Bypass -Command "irm https://raw.githubusercontent.com/marowa-labs/workcontext/main/install.ps1 | iex"'
        />

        <h2 id="without-installing">Try it without installing</h2>
        <p>
          If you only want to see the prompts once, run the published package
          through <code>npx</code> from inside a repository:
        </p>
        <CodeBlock label="npm" code="npx @marowa-labs/workcontext capture" />

        <h2 id="from-source">From a source checkout</h2>
        <p>
          Use this path if you want to read the code, run the test suite, or test
          a change before it is published.
        </p>
        <CodeBlock
          label="shell"
          code={`git clone https://github.com/marowa-labs/workcontext.git
cd workcontext/cli
npm ci
npm test
npm link`}
          caption="npm link exposes the workcontext command globally, pointing at your checkout."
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
        <CodeBlock
          label="shell"
          code={`workcontext --version
workcontext --help`}
          caption="--version prints 0.1.0 for this release. --help lists capture, list, and resume."
        />

        <h2 id="package-names">A note on package names</h2>
        <p>
          Older drafts of the site referred to{" "}
          <code>@marowa-labs/workcontext-cli</code>. Both names resolve to the
          same 0.1.0 release; the short name{" "}
          <code>@marowa-labs/workcontext</code> is the one to use going forward.
          If you have the older package installed, uninstall it before switching
          so you do not end up with duplicate global links.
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
                You are not inside a Git repository, or Git is not installed.
                Run <code>git status</code> in the same directory to confirm.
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
