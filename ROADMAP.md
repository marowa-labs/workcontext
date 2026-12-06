# WorkContext Roadmap

This roadmap is a set of hypotheses, not a promise of features or dates.
WorkContext is free and open source. The current published package is
`@marowa-labs/workcontext@0.2.1`. The earlier `@marowa-labs/workcontext-cli@0.1.0`
package remains available under its original name.

## Current CLI release

The CLI supports:

- Per-user, OS-specific checkpoint storage, task history, and projects that
  have not been initialized with Git.
- Manual and named-JSON capture, recoverable drafts, review before saving,
  optional bounded diffs for a tracked path, and resume with workspace-drift
  warnings.
- Opt-in observation of one selected Claude Code or Codex JSONL transcript.
  Up to 40 recent excerpts are held in memory; the full transcript is not
  copied. The user must ask to draft and then review and save a checkpoint.
- Local delivery to a receiver that the target session starts as a foreground
  shell call. A receipt confirms delivery, not that the receiving model read
  or acted on it.
- Native send can start a new turn in a selected persistent Claude Code session
  or Codex CLI thread after review. It is not attachment to an arbitrary live
  terminal or foreground process.

See the [CLI guide](cli/README.md) for commands and release details.

## Known limits to validate

- Transcript parsing supports selected Claude Code and Codex JSONL formats.
  Extraction is heuristic; events not present in the chosen log, unsaved
  editor buffers, and model-private reasoning are unavailable.
- A saved checkpoint is not itself a restored agent session. Local receiver
  delivery and native resume are separate paths; any receiving or resumed
  agent must inspect the current project and validate claims.
- A Windows acceptance check verified delivery to a live Codex thread; a
  Claude client check used a local test provider. Hosted Claude continuation,
  native macOS execution, and whether the workflow improves real handoff
  outcomes remain unverified.
- Direct delivery requires a waiting receiver in the same project and local
  OS user environment. It does not attach to an arbitrary active agent, move
  source edits, or work between machines.
- Excerpts, diffs, paths, and notes may contain secrets. A heuristic scanner
  warns about some common patterns and can mask them when you choose `redact`;
  the patterns are incomplete, so review remains the user's responsibility.
- The CLI has been tested on Windows and Ubuntu WSL. Native macOS execution
  and whether direct delivery improves live agent handoffs remain unverified.

## 1. Validate the problem and usefulness

The central question is whether WorkContext helps someone switch agents or
resume interrupted coding faster and with fewer repeated explanations than a
manual note, Obsidian, or the agent's built-in history.

- Test the workflow on real, varied coding tasks and compare it with a manual
  progress-note baseline.
- Measure time to first correct action, repeated questions, incorrect
  assumptions, corrections, missed work, and repeat usage.
- Ask whether the generated evidence is useful and trustworthy, not merely
  whether the checkpoint was saved or delivered.
- Test new projects, clean trees, interrupted sessions, failed commands, and
  partial file work.

Do not treat synthetic transcript tests or successful local delivery as proof
that a second agent can reliably continue a real task.

## 2. Improve based on observed failures

Prioritize fixes that address repeated user failures. In particular:

- Verify transcript parsing against representative real-world log variations
  while preserving opt-in selection and bounded, temporary observation.
- Make uncertain or inferred fields visible and avoid presenting them as
  verified facts.
- Improve recovery when capture is interrupted and make it easy to inspect
  and redact sensitive excerpts before persistence or delivery.
- Test the receiving agent's first action and fallback paths when no receiver
  is available or delivery is not appropriate.
- Validate the current storage and delivery behavior on native macOS.

## 3. Consider extensions only after evidence

Agent-specific entry points, editor support, optional sync, and shared team
context are possibilities, not commitments. Broader connectors, automatic
capture, analytics, hosted services, and team features require separate
validation and clear privacy and permission designs.

## Not planned for the first experiment

- A general-purpose company knowledge base.
- Always-on capture of repositories, chats, or terminal activity.
- A large integrations catalog.
- Autonomous actions or replies in third-party tools.
