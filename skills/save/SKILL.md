---
name: save
description: Create a reviewed WorkContext checkpoint from the current coding session.
disable-model-invocation: true
---

# Save a WorkContext checkpoint

Run this workflow only when the user explicitly invokes `/workcontext:save`.

1. Check that the CLI is installed by running `workcontext --version`. If the
   command is unavailable, stop and point the user to
   https://www.workcontext.me/docs/install. Do not install software for them.
2. Draft the checkpoint from the current conversation and the coding work
   already visible in this session. Do not search or read Claude transcript
   files. Do not claim a file is complete or a test passed unless you verified
   that in this session.
3. Use concise, factual values for `objective`, `currentState`, `decisions`,
   `tried`, `validation`, `nextAction`, `openQuestions`, and `files`. Leave
   unknowns empty. Do not include credentials, tokens, or unrelated private
   information. Choose a short task name from the objective.
4. Send the JSON fields to WorkContext using
   `workcontext capture --json - --task "<task-name>" --preview`. Use the
   available shell's stdin-piping syntax. The preview must not save a file.
5. Show the CLI preview and ask whether the user wants it saved. Do not write a
   checkpoint until the user explicitly approves.
6. If approved, send the same JSON to
   `workcontext capture --json - --task "<task-name>" --yes`, then report the
   saved path. If declined, stop without saving.

WorkContext saves checkpoints in its per-user store by default. It does not
read or save the raw Claude conversation. The fields supplied to the CLI are
the content that will be written, so review them before approving.
