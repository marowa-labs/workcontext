# Contributing to WorkContext

Thanks for considering a contribution. WorkContext is an early open-source project. The current goal is to validate
whether a useful, trustworthy coding-task handoff saves time in real work.
The published CLI is `0.2.0`. The `0.1.0` package remains an earlier manual
prototype.

## Ways to help

- Share a recent, concrete example of losing or rebuilding task context.
- Review the proposed checkpoint fields and identify missing or misleading
  information.
- Improve the website, documentation, accessibility, or tests.
- Try the project locally and report a reproducible issue.

Please distinguish observed user needs from assumptions or proposed features.
The source CLI can observe a selected Claude Code or Codex JSONL log, but it
does not launch or control the source agent. Observation is opt-in; review and
explicitly save any checkpoint. Direct delivery is limited to a local,
foreground receiver that the target session starts itself.

## Development setup

Requirements: Node.js 20.9 or later and npm.

```bash
git clone https://github.com/marowa-labs/workcontext.git
cd workcontext
npm ci
npm run dev
```

To test the source CLI workflow:

```bash
cd cli
npm ci
npm test
npm link
```

Run `workcontext capture --dir <project>` to create a checkpoint. Git is
optional in the source workflow; transcript observation is also opt-in.
Review the generated content before saving, sending, or sharing it. See
[the CLI guide](cli/README.md) for version differences and limitations.

Run the available checks before opening a pull request:

```bash
npm run lint
npm run typecheck
npm run build
npm run cli:test
```

## Pull requests

- Keep changes focused and explain the user problem they address.
- Include screenshots for visual changes when useful.
- Update documentation when behavior or setup changes.
- Preserve explicit user control over session selection, observation, review,
  saving, and delivery. Keep transcript capture bounded and avoid persisting
  full logs.
- Do not add analytics, cloud data transfer, or broader repository access
  without an explicit product decision and clear user consent.

For larger changes, open an issue first so the approach can be discussed.

## Community standards

Be respectful, constructive, and welcoming. All contributors are expected to
follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions will be released under the
project's [MIT License](LICENSE).
