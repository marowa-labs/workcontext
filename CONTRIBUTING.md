# Contributing to WorkContext

Thanks for considering a contribution. WorkContext is an early open-source
project; the current goal is to validate a useful, trustworthy handoff for
AI-assisted coding work before expanding into a larger context platform.

## Ways to help

- Share a recent, concrete example of losing or rebuilding task context.
- Review the proposed checkpoint fields and identify missing or misleading
  information.
- Improve the website, documentation, accessibility, or tests.
- Try the project locally and report a reproducible issue.

Please distinguish observed user needs from assumptions or proposed features.
The CLI is an experimental local prototype: it creates and prints Markdown
handoffs, but it does not capture agent sessions or integrate with coding
agents.

## Development setup

Requirements: Node.js 20.9 or later and npm.

```bash
git clone https://github.com/marowa-labs/workcontext.git
cd workcontext
npm ci
npm run dev
```

To test the CLI prototype:

```bash
cd cli
npm ci
npm test
npm link
```

Run `workcontext capture` from a Git repository, then review the generated
Markdown before sharing it. See [the CLI testing guide](cli/README.md) for
current limitations.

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
- Do not expand repository access beyond the CLI's explicit branch and
  changed-path snapshot, or add analytics, session capture, or cloud data
  transfer, without an explicit product decision and clear user consent.

For larger changes, open an issue first so the approach can be discussed.

## Community standards

Be respectful, constructive, and welcoming. All contributors are expected to
follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

By contributing, you agree that your contributions will be released under the
project's [MIT License](LICENSE).
