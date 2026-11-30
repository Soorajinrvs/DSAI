$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$serverPath = Join-Path $repoRoot "tools\outlook-mcp.ps1"
$powershell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"

$requests = @(
    '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05"}}'
    '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
    '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"search_outlook_inbox","arguments":{"query":""}}}'
    '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"search_outlook_inbox","arguments":{"query":"test","limit":11}}}'
    '{"jsonrpc":"2.0","id":5,"method":"tools/call","params":{"name":"search_outlook_inbox","arguments":{}}}'
)

$output = $requests | & $powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $serverPath
if ($LASTEXITCODE -ne 0) {
    throw "Outlook MCP server exited with code $LASTEXITCODE."
}

$responses = @($output | ForEach-Object { $_ | ConvertFrom-Json -ErrorAction Stop })
if ($responses.Count -ne 5) {
    throw "Expected 5 JSON-RPC responses; got $($responses.Count)."
}
if ($responses[0].result.serverInfo.name -ne "dsai-outlook-readonly") {
    throw "MCP initialization returned the wrong server identity."
}
if ($responses[1].result.tools[0].name -ne "search_outlook_inbox") {
    throw "Outlook search tool was not advertised."
}
if (-not $responses[2].result.isError -or
    $responses[2].result.content[0].text -notmatch "1 to 120 characters") {
    throw "Empty search text was not rejected."
}
if (-not $responses[3].result.isError -or
    $responses[3].result.content[0].text -notmatch "from 1 to 10") {
    throw "Out-of-range result limit was not rejected."
}
if (-not $responses[4].result.isError -or
    $responses[4].result.content[0].text -notmatch "Search text is required") {
    throw "Missing search text was not rejected."
}

Write-Output "Outlook MCP protocol and input-validation checks passed."
