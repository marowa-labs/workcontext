# WorkContext Roadmap

This roadmap is a set of hypotheses, not a promise of features or dates. The
project is free and open source. An experimental local CLI prototype is
available for testing as `@marowa-labs/workcontext@0.1.0`. The earlier
`@marowa-labs/workcontext-cli@0.1.0` package remains available under its
original name. The CLI is not a native agent integration.

## 1. Validate the problem

- Talk with developers who recently restarted or handed off an AI-assisted
  coding task.
- Understand their actual notes, prompts, and current workarounds.
- Test whether a concise checkpoint saves time and is trusted enough to use.

## 2. Test the local handoff prototype

- The CLI prompts for a goal, current state, decisions, attempts, validation,
  next action, and open questions.
- It records Git branch and changed-path metadata, then saves a Markdown
  handoff under `.workcontext/handoffs/`.
- A developer can print the latest handoff and pass it to another agent.

The prototype does not capture agent sessions or include source-file contents
in handoffs. Git may inspect working files to calculate status; the CLI sends
no runtime data over the network. Validate whether developers trust and reuse
the handoff before adding automatic capture or native integrations.

## 3. Test repeat use

- Observe real handoffs between sessions or coding agents.
- Measure corrections, missed critical context, time to resume, and whether
  people use the workflow again without prompting.
- Keep or change the workflow based on observed behavior.

## 4. Consider extensions only after evidence

Possible future directions include agent-specific entry points, editor
support, optional sync, and shared team context. None is committed. Broader
connectors, automatic capture, and team features need separate validation and
clear privacy and permission designs.

## Not planned for the first experiment

- A general-purpose company knowledge base.
- Always-on capture of repositories, chats, or terminal activity.
- A large integrations catalog.
- Autonomous actions or replies in third-party tools.
