#!/bin/sh
set -eu

if ! command -v node >/dev/null 2>&1; then
  printf '%s\n' "WorkContext requires Node.js 20.9 or later. Install Node.js, then run this installer again." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  printf '%s\n' "npm was not found. Install or repair Node.js with npm, then run this installer again." >&2
  exit 1
fi

if ! node -e 'const [major, minor] = process.versions.node.split(".").map(Number); process.exit(major > 20 || (major === 20 && minor >= 9) ? 0 : 1)'; then
  printf 'WorkContext requires Node.js 20.9 or later. Installed version: %s\n' "$(node --version)" >&2
  exit 1
fi

printf 'Installing WorkContext CLI with npm (Node.js %s)...\n' "$(node --version)"
if ! npm install --global @marowa-labs/workcontext; then
  printf '%s\n' "WorkContext installation failed. Check the npm output and try again." >&2
  exit 1
fi

printf '%s\n' "Installed. Run 'workcontext --help' to get started."
