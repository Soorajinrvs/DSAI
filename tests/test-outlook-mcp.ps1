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
    '{"jsonrpc":"2.0","id":6,"method":"tools/call","params":{"name":"read_outlook_message","arguments":{}}}'
    '{"jsonrpc":"2.0","id":7,"method":"tools/call","params":{"name":"read_outlook_message","arguments":{"outlookEntryId":"not-used","maxChars":10001}}}'
    '{"jsonrpc":"2.0","id":8,"method":"tools/call","params":{"name":"read_outlook_message","arguments":{"outlookEntryId":"not-used","maxChars":0}}}'
    '{"jsonrpc":"2.0","id":9,"method":"tools/call","params":{"name":"read_outlook_message","arguments":{"outlookEntryId":"not-used","maxChars":1000}}}'
)

$output = $requests | & $powershell -NoLogo -NoProfile -NonInteractive -ExecutionPolicy Bypass -File $serverPath
if ($LASTEXITCODE -ne 0) {
    throw "Outlook MCP server exited with code $LASTEXITCODE."
}

$responses = @($output | ForEach-Object { $_ | ConvertFrom-Json -ErrorAction Stop })
if ($responses.Count -ne 9) {
    throw "Expected 9 JSON-RPC responses; got $($responses.Count)."
}
if ($responses[0].result.serverInfo.name -ne "dsai-outlook-readonly" -or
    $responses[0].result.serverInfo.version -ne "1.1.0") {
    throw "MCP initialization returned the wrong server identity."
}
$toolNames = @($responses[1].result.tools | ForEach-Object { $_.name })
if ($toolNames -notcontains "search_outlook_inbox" -or
    $toolNames -notcontains "read_outlook_message") {
    throw "Expected Outlook search and message-reading tools to be advertised."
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
if (-not $responses[5].result.isError -or
    $responses[5].result.content[0].text -notmatch "Outlook entry ID is required") {
    throw "Missing Outlook entry ID was not rejected."
}
foreach ($index in @(6, 7)) {
    if (-not $responses[$index].result.isError -or
        $responses[$index].result.content[0].text -notmatch "Body limit must be an integer from 1 to 10000") {
        throw "Invalid Outlook message body limit was not rejected."
    }
}
if (-not $responses[8].result.isError -or
    $responses[8].result.content[0].text -notmatch "Search the Inbox first") {
    throw "Unsearched Outlook entry IDs were not rejected."
}

Write-Output "Outlook MCP protocol and search/read input-validation checks passed."
