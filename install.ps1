$ErrorActionPreference = "Stop"

$minimumNodeVersion = [version]"20.9.0"
$nodeCommand = Get-Command node -ErrorAction SilentlyContinue

if (-not $nodeCommand) {
  throw "WorkContext requires Node.js 20.9 or later. Install Node.js, then run this installer again."
}

$nodeVersionOutput = (& node --version).Trim()
if ($LASTEXITCODE -ne 0) {
  throw "Could not determine the installed Node.js version."
}

try {
  $nodeVersion = [version]($nodeVersionOutput -replace "^v", "")
} catch {
  throw "Could not parse the installed Node.js version: $nodeVersionOutput"
}

if ($nodeVersion -lt $minimumNodeVersion) {
  throw "WorkContext requires Node.js 20.9 or later. Installed version: $nodeVersionOutput"
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "npm was not found. Install or repair Node.js with npm, then run this installer again."
}

Write-Host "Installing WorkContext CLI from npm..."
& npm install --global "@marowa-labs/workcontext"
if ($LASTEXITCODE -ne 0) {
  throw "WorkContext installation failed. Check the npm output and try again."
}

Write-Host "Installed. Run 'workcontext --help' to get started."
