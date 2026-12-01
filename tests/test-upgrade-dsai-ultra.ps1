$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$scriptPath = Join-Path $repoRoot "tools\upgrade-dsai-ultra.ps1"
$powershell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$tempRoot = Join-Path ([System.IO.Path]::GetTempPath()) ("dsai-ultra-migration-" + [guid]::NewGuid().ToString("N"))
$continueDir = Join-Path $tempRoot ".continue"
New-Item -ItemType Directory -Force -Path $continueDir | Out-Null
$configPath = Join-Path $continueDir "config.yaml"

$config = @'
name: Test Config
version: 1.0.0
schema: v1
models:
  - name: DSAI Ultra
    provider: gemini
    model: gemini-test
    apiKey: "${{ secrets.GEMINI_API_KEY }}"
    roles:
      - chat
  - name: DSAI Ultra - Gemini Free (Public Only)
    provider: gemini
    model: gemini-3.6-flash
    apiKey: "${{ secrets.GEMINI_API_KEY }}"
    capabilities:
      - tool_use
    roles:
      - chat
  - name: DSAI Fast
    provider: ollama
    model: fast-test
    apiBase: http://127.0.0.1:11434
  - name: DSAI Local
    provider: openai
    model: cst-qwen3-8b
    apiBase: http://127.0.0.1:8081/v1
    contextLength: 16384
    capabilities:
      - tool_use
    roles:
      - chat
      - edit
      - apply
    chatOptions:
      baseSystemMessage: "Old system message"
      baseAgentSystemMessage: "Old agent message"
  - name: Keep This Model
    provider: openai
    model: other
    apiKey: keep-this-key
defaultModel: "DSAI Ultra"
mcpServers:
  - name: preserve-me
'@
Set-Content -LiteralPath $configPath -Value $config -Encoding UTF8

try {
    & $powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass `
        -File $scriptPath -ContinueDir $continueDir -Apply
    if ($LASTEXITCODE -ne 0) {
        throw "Migration script exited with code $LASTEXITCODE."
    }

    $updated = Get-Content -LiteralPath $configPath -Raw
    if ([regex]::Matches($updated, '(?m)^  - name: DSAI Ultra\r?$').Count -ne 1) {
        throw "Expected exactly one DSAI Ultra model."
    }
    if ($updated -match '(?m)^  - name: DSAI (Fast|Local)\r?$' -or
        $updated -match 'model: gemini-test') {
        throw "Old DSAI model entries were not removed."
    }
    if ($updated -notmatch 'name: DSAI Ultra - Gemini Free \(Public Only\)' -or
        $updated -notmatch 'model: gemini-3\.6-flash' -or
        $updated -notmatch 'apiKey: "\$\{\{ secrets\.GEMINI_API_KEY \}\}"') {
        throw "The optional Gemini model was not preserved."
    }
    if ($updated -notmatch 'defaultModel:\s*"DSAI Ultra"' -or
        $updated -notmatch 'apiBase:\s*http://127\.0\.0\.1:8081/v1') {
        throw "The local Ultra model or default selection was not preserved."
    }
    if ($updated -notmatch 'name: Keep This Model' -or
        $updated -notmatch 'apiKey: keep-this-key' -or
        $updated -notmatch 'name: preserve-me') {
        throw "Unrelated Continue settings were not preserved."
    }
    if ($updated -notmatch 'browser MCP if available' -or
        $updated -notmatch 'user approves the exact prompt in its Windows dialog') {
        throw "The unified model's web-reading or cloud-approval instructions were not installed."
    }

    $backups = @(Get-ChildItem -LiteralPath (Join-Path $continueDir "_backup") -Filter "config-pre-ultra-*.yaml")
    if ($backups.Count -ne 1) {
        throw "Expected one pre-migration backup."
    }
    $backupText = Get-Content -LiteralPath $backups[0].FullName -Raw
    if ($backupText -notmatch 'GEMINI_API_KEY') {
        throw "The original configuration was not backed up."
    }
}
finally {
    Remove-Item -LiteralPath $tempRoot -Recurse -Force -ErrorAction SilentlyContinue
}

Write-Output "Continue config migration and backup checks passed."
