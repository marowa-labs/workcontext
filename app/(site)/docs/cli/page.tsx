import type { Metadata } from "next";
import Link from "next/link";
import CodeBlock from "../../../components/CodeBlock";
import { publishedCliVersion } from "../../../lib/cli-version";

export const metadata: Metadata = {
  title: "Command reference",
  description:
    "Reference for WorkContext CLI capture, watch, sessions, list, resume, receive, and send commands.",
  alternates: {
    canonical: "https://www.workcontext.me/docs/cli",
  },
};

export default function CliReferencePage() {
  return (
    <>
      <header className="docs-header">
        <p className="eyebrow">REFERENCE · CLI {publishedCliVersion}</p>
        <h1>Command reference</h1>
        <p className="docs-lede">
          This reference describes the published CLI and its current command
          set.
        </p>
      </header>

      <article className="prose">
        <h2 id="capture">workcontext capture</h2>
        <p>
          Drafts and reviews a checkpoint from your notes, a selected transcript,
          and optional Git evidence. Git is not required.
        </p>
        <CodeBlock
          label="usage"
          code={`workcontext capture [--dir folder] [--task name] [--output file.md]
  [--json file|-] [--session file.jsonl] [--diff relative-file]
  [--yes | --preview]`}
        />
        <ul>
          <li>
            <code>--dir</code> selects a project directory, including a new
            folder without Git.
          </li>
          <li>
            <code>--task</code> labels a task so its checkpoints can be selected
            independently.
          </li>
          <li>
            <code>--session</code> reads a supported Claude Code or Codex
            JSONL transcript and drafts candidate fields from recent excerpts.
          </li>
          <li>
            <code>--diff</code> includes a bounded diff for one tracked path.
            Review it before saving.
          </li>
          <li>
            <code>--json file</code> or <code>--json -</code> supplies named,
            multiline fields. Scripts need <code>--yes</code> to save.
          </li>
          <li>
            <code>--preview</code> prints the draft and validation gaps without
            saving.
          </li>
          <li>
            <code>--output</code> writes an export to a chosen Markdown path;
            existing files are never overwritten.
          </li>
        </ul>

        <h2 id="watch">workcontext watch</h2>
        <p>
          Watches one selected session log in memory. Type <code>save</code> to
          draft and review a checkpoint; <code>pause</code>,{" "}
          <code>resume</code>, <code>clear</code>, and <code>stop</code> control
          observation.
        </p>
        <CodeBlock
          label="usage"
          code={`workcontext watch [--session file.jsonl] [--dir folder]
  [--task name] [--diff relative-file] [--output file.md]`}
        />
        <p>
          WorkContext does not copy the full transcript. A saved checkpoint
          does include selected excerpts. Unsaved in-memory excerpts are
          discarded when the observer exits.
        </p>

        <h2 id="sessions">workcontext sessions</h2>
        <p>
          Lists recent supported session logs that match the selected project.
          It does not launch the associated agent.
        </p>
        <CodeBlock label="usage" code="workcontext sessions [--dir folder]" />

        <h2 id="list">workcontext list</h2>
        <p>
          Lists checkpoints for the selected project. Add <code>--task</code>{" "}
          to filter by task, or <code>--all</code> to find saved checkpoints
          across projects from any directory.
        </p>
        <CodeBlock
          label="usage"
          code={`workcontext list [--dir folder] [--task name]
workcontext list --all`}
        />

        <h2 id="resume">workcontext resume</h2>
        <p>
          Prints a selected or latest checkpoint to stdout. The CLI warns when
          available project, branch, revision, path, or selected-diff evidence
          has changed. This check cannot prove the checkpoint is still accurate.
        </p>
        <CodeBlock
          label="usage"
          code={`workcontext resume [file.md | checkpoint-id]
  [--dir folder] [--task name]`}
        />

        <h2 id="receive-send">workcontext receive and send</h2>
        <p>
          <code>receive</code> waits once for a reviewed checkpoint in the same
          local project. <code>send</code> can deliver to a waiting receiver or
          resume a selected Claude Code or Codex session. It displays the
          destination and content, then asks for confirmation.
        </p>
        <CodeBlock
          label="usage"
          code={`workcontext receive --name session-label [--dir folder]
workcontext send [file.md | checkpoint-id] [--dir folder]
  [--task name] [--to receiver-id] [--yes]
workcontext send [file.md | checkpoint-id] --agent claude
  [--session transcript.jsonl] [--yes]
workcontext send [file.md | checkpoint-id] --agent codex
  [--session thread-id] [--yes]`}
        />
        <p>
          See <Link href="/docs/delivery">agent delivery</Link> for receiver
          requirements, native session resumption, and fallback behavior.
          Native delivery starts a new turn in a selected persistent session; it
          does not attach to an arbitrary active terminal. The selected agent
          uses its normal permissions and service.
        </p>

        <h2 id="storage">Storage</h2>
        <p>
          Checkpoints are dated and stored in per-user directories outside the
          project by default. Set an absolute <code>WORKCONTEXT_HOME</code> to
          override the base. See <Link href="/docs/privacy">privacy and data</Link>{" "}
          for platform paths and what a saved checkpoint can contain.
        </p>

        <h2 id="global-flags">Global commands</h2>
        <CodeBlock
          label="terminal"
          code={`workcontext --help
workcontext --version
workcontext update
workcontext uninstall`}
        />
        <p>
          Maintenance commands depend on a supported global package-manager
          install. For the complete CLI guide, see the{" "}
          <a href="https://github.com/marowa-labs/workcontext/blob/main/cli/README.md">
            CLI README
          </a>
          .
        </p>

        <p>
          Next: <Link href="/docs/session-capture">session capture</Link> and{" "}
          <Link href="/docs/delivery">agent delivery</Link>.
        </p>
      </article>
    </>
  );
}
