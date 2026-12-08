import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";
import marketplace from "../../../../.claude-plugin/marketplace.json";
import plugin from "../../../../.claude-plugin/plugin.json";

const saveCommand = `/${plugin.name}:save`;

export const metadata: Metadata = {
  title: "Claude Code plugin",
  description:
    "Draft and save a reviewed checkpoint from a Claude Code session with an explicit approval step.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/plugin",
  },
};

export default function PluginPage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">PRACTICE · 02</p>
        <h1>Claude Code plugin</h1>
        <p className="docs-lede">
          An optional Claude Code skill drafts a checkpoint from the current
          conversation, shows the CLI preview, and saves only after you approve.
        </p>
      </header>

      <article className="prose">
        <div className="callout">
          <strong>Experimental and opt-in.</strong> The plugin does not read
          Claude transcript files, install the CLI, or write a checkpoint until
          you approve the preview. Nothing runs unless you invoke{" "}
          <code>{saveCommand}</code>.
        </div>

        <h2 id="what-it-is">What is in the repository</h2>
        <p>
          The repository root is a one-skill Claude Code plugin named{" "}
          <code>{plugin.name}</code> (manifest version{" "}
          <code>{plugin.version}</code>). It is not a separate package and it
          does not add hooks, background watchers, or other commands.
        </p>
        <ul>
          <li>
            <code>.claude-plugin/plugin.json</code> names the plugin.
          </li>
          <li>
            <code>.claude-plugin/marketplace.json</code> publishes that single
            plugin as the <code>{marketplace.name}</code> marketplace.
          </li>
          <li>
            <code>skills/save/SKILL.md</code> is the <code>{saveCommand}</code>{" "}
            skill. Model invocation is disabled, so Claude Code does not call it
            on its own.
          </li>
        </ul>

        <h2 id="install-cli">Install the CLI first</h2>
        <p>
          The skill starts by running <code>workcontext --version</code>. If
          that command is missing, it stops and points to{" "}
          <Link href="/docs/install">installation</Link>. It will not install
          software for you.
        </p>

        <h2 id="enable">Enable the plugin</h2>
        <p>
          From a checkout of this repository, load it for one Claude Code
          session without installing it:
        </p>
        <CodeBlock
          label="terminal"
          code="claude --plugin-dir ."
          caption="Run this in the repository root. The skill is available only in that session."
        />
        <p>
          To keep it installed, register the repository as a marketplace and
          install the plugin:
        </p>
        <CodeBlock
          label="claude"
          code={`/plugin marketplace add marowa-labs/workcontext
/plugin install ${plugin.name}@${marketplace.name}`}
        />
        <p>
          Either way the command is <code>{saveCommand}</code> while the plugin
          is enabled.
        </p>

        <h2 id="save">What save does</h2>
        <p>
          The skill drafts from the current conversation and the work already
          visible in that session. It does not search or read Claude transcript
          files. That is a different path: the CLI can read a selected Claude
          Code or Codex log with <code>workcontext watch</code> or{" "}
          <code>capture --session</code>, described in{" "}
          <Link href="/docs/session-capture">session capture</Link>.
        </p>
        <p>
          It fills the checkpoint fields the CLI accepts:{" "}
          <code>objective</code>, <code>currentState</code>,{" "}
          <code>decisions</code>, <code>tried</code>, <code>validation</code>,{" "}
          <code>nextAction</code>, <code>openQuestions</code>, and{" "}
          <code>files</code>. Unknowns stay empty. Credentials, tokens, and
          unrelated private information stay out. The task name is a short label
          taken from the objective.
        </p>
        <p>
          It then sends that JSON to the CLI on stdin. The preview prints the
          checkpoint and does not write a file:
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext capture --json - --task "<task-name>" --preview`}
          caption="The skill uses the shell's stdin syntax. --preview and --yes cannot be combined."
        />
        <p>
          You see the preview and are asked whether to save it. On approval, the
          same JSON is sent again with <code>--yes</code>, and the skill reports
          the saved path. If you decline, it stops and writes nothing.
        </p>
        <CodeBlock
          label="terminal"
          code={`workcontext capture --json - --task "<task-name>" --yes`}
        />
        <p>
          A non-interactive <code>--yes</code> save still needs a specific
          objective, a specific next action, and some progress, either{" "}
          <code>currentState</code> or <code>files</code>. The preview reports
          anything missing or too vague instead of saving it. See{" "}
          <Link href="/docs/writing">writing a handoff</Link> for what belongs
          in each field.
        </p>

        <h2 id="stored">What gets stored</h2>
        <p>
          Checkpoints go to the per-user WorkContext store, or to a path you
          choose with the CLI. The plugin does not read or save the raw Claude
          conversation. The fields sent to <code>workcontext capture</code> are
          the content that will be written, so review the preview before
          approving. Storage locations and deletion are in{" "}
          <Link href="/docs/privacy">privacy and data</Link>.
        </p>

        <h2 id="limits">Limits</h2>
        <ul>
          <li>One skill, invoked by you. No automatic capture.</li>
          <li>
            No transcript inspection and no CLI installation from the skill.
          </li>
          <li>
            No save without an explicit yes. Declining leaves the store
            unchanged.
          </li>
          <li>
            The resumed-agent and local-receiver flows are separate. This
            plugin only drafts and saves a checkpoint. See{" "}
            <Link href="/docs/agents">switching agents</Link> to continue the
            work somewhere else.
          </li>
        </ul>
      </article>
    </>
  );
}
