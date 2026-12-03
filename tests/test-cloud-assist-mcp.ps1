$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$serverPath = Join-Path $repoRoot "tools\cloud-assist-mcp.ps1"
$powershell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$longPrompt = "x" * 12001
$testProfile = Join-Path ([System.IO.Path]::GetTempPath()) ("dsai-cloud-profile-" + [guid]::NewGuid().ToString("N"))

$requests = @(
    @{ jsonrpc = "2.0"; id = 1; method = "initialize"; params = @{ protocolVersion = "2024-11-05" } }
    @{ jsonrpc = "2.0"; id = 2; method = "tools/list"; params = @{} }
    @{ jsonrpc = "2.0"; id = 3; method = "tools/call"; params = @{ name = "ask_gemini_cloud"; arguments = @{ prompt = "" } } }
    @{ jsonrpc = "2.0"; id = 4; method = "tools/call"; params = @{ name = "ask_gemini_cloud"; arguments = @{ prompt = $longPrompt } } }
    @{ jsonrpc = "2.0"; id = 5; method = "tools/call"; params = @{ name = "ask_gemini_cloud"; arguments = @{ prompt = "test"; approved = $true } } }
    @{ jsonrpc = "2.0"; id = 6; method = "tools/call"; params = @{ name = "ask_gemini_cloud"; arguments = @{ prompt = "test" } } }
    @{ jsonrpc = "2.0"; id = 7; method = "tools/call"; params = @{ name = "reflect_on_task"; arguments = @{ prompt = "test"; traceId = "trace-test" } } }
)

$inputLines = $requests | ForEach-Object { ConvertTo-Json -InputObject $_ -Depth 8 -Compress }
New-Item -ItemType Directory -Force -Path $testProfile | Out-Null
$originalUserProfile = $env:USERPROFILE
try {
    $env:USERPROFILE = $testProfile
    $output = $inputLines | & $powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $serverPath
}
finally {
    $env:USERPROFILE = $originalUserProfile
    Remove-Item -LiteralPath $testProfile -Recurse -Force -ErrorAction SilentlyContinue
}
if ($LASTEXITCODE -ne 0) {
    throw "Cloud-assist MCP server exited with code $LASTEXITCODE."
}

$responses = @($output | ForEach-Object { $_ | ConvertFrom-Json -ErrorAction Stop })
if ($responses.Count -ne 7) {
    throw "Expected 7 JSON-RPC responses; got $($responses.Count)."
}
if ($responses[0].result.serverInfo.name -ne "dsai-ultra-cloud-assist") {
    throw "MCP initialization returned the wrong server identity."
}
if ($responses[1].result.tools[0].name -ne "ask_gemini_cloud") {
    throw "Cloud-assist tool was not advertised."
}
if (@($responses[1].result.tools | ForEach-Object { $_.name }) -notcontains "reflect_on_task") {
    throw "Gemini reflection tool (reflect_on_task) was not advertised."
}
if (-not $responses[2].result.isError -or
    $responses[2].result.content[0].text -notmatch "1 to 12000 characters") {
    throw "Empty cloud prompt was not rejected."
}
if (-not $responses[3].result.isError -or
    $responses[3].result.content[0].text -notmatch "1 to 12000 characters") {
    throw "Oversized cloud prompt was not rejected."
}
if (-not $responses[4].result.isError -or
    $responses[4].result.content[0].text -notmatch "Only the prompt field is allowed") {
    throw "Unexpected approval field was not rejected."
}
if (-not $responses[5].result.isError -or
    $responses[5].result.content[0].text -notmatch "Gemini API key not found|GEMINI_API_KEY is missing") {
    throw "Missing cloud credentials were not reported without opening the approval dialog."
}
if (-not $responses[6].result.isError -or
    $responses[6].result.content[0].text -notmatch "Gemini API key not found|GEMINI_API_KEY is missing") {
    throw "Missing cloud credentials were not reported for the reflection tool without opening the approval dialog."
}

Write-Output "Cloud-assist MCP protocol and input-validation checks passed."
