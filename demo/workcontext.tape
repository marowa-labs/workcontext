# Generate a 20–30s terminal GIF from the repository root:
#   vhs demo/workcontext.tape
#
# Requires VHS (https://github.com/charmbracelet/vhs) and Node.js 20.9+.
# Commands below were verified against the published CLI
# (`npx --yes @marowa-labs/workcontext`) and the source build in cli/.

Output demo/workcontext.gif

Set Shell "bash"
Set FontSize 18
Set Width 1200
Set Height 720
Set Padding 24
Set Theme "Catppuccin Mocha"
Set TypingSpeed 35ms
Set Framerate 24

Env WORKCONTEXT_HOME "/tmp/workcontext-vhs-demo"

Hide
Type "rm -rf /tmp/workcontext-vhs-demo && mkdir -p /tmp/workcontext-vhs-demo"
Enter
Sleep 200ms
Show

Type "npx --yes @marowa-labs/workcontext --version"
Enter
Sleep 2s

Type "npx --yes @marowa-labs/workcontext capture --dir . --task refresh-auth --json demo/refresh-auth.json --preview"
Enter
Sleep 4s

Type "npx --yes @marowa-labs/workcontext capture --dir . --task refresh-auth --json demo/refresh-auth.json --yes --output /tmp/workcontext-vhs-demo/refresh-auth.md"
Enter
Sleep 3s

Type "npx --yes @marowa-labs/workcontext resume /tmp/workcontext-vhs-demo/refresh-auth.md"
Enter
Sleep 4s
