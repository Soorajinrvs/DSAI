$ErrorActionPreference = "Stop"

$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8

function Send-JsonMessage {
    param([Parameter(Mandatory = $true)][object]$Message)

    $json = ConvertTo-Json -InputObject $Message -Depth 20 -Compress
    [Console]::Out.WriteLine($json)
    [Console]::Out.Flush()
}

function New-ToolResult {
    param(
        [Parameter(Mandatory = $true)][string]$Text,
        [Parameter(Mandatory = $true)][bool]$IsError
    )

    return @{
        content = @(@{ type = "text"; text = $Text })
        isError = $IsError
    }
}

function Release-ComObject {
    param([object]$Object)

    if ($null -ne $Object -and [System.Runtime.InteropServices.Marshal]::IsComObject($Object)) {
        [void][System.Runtime.InteropServices.Marshal]::FinalReleaseComObject($Object)
    }
}

function Search-OutlookInbox {
    param(
        [Parameter(Mandatory = $true)][string]$Query,
        [Parameter(Mandatory = $true)][int]$Limit
    )

    $outlook = $null
    $namespace = $null
    $folder = $null
    $items = $null
    $item = $null
    $results = New-Object System.Collections.Generic.List[object]

    try {
        try {
            $outlook = [System.Runtime.InteropServices.Marshal]::GetActiveObject("Outlook.Application")
        }
        catch {
            throw "Classic Outlook is not running. Open Outlook with your mailbox signed in, then retry."
        }

        $namespace = $outlook.GetNamespace("MAPI")
        $folder = $namespace.GetDefaultFolder(6)
        $items = $folder.Items
        $items.Sort("[ReceivedTime]", $true)

        $scanCount = [Math]::Min([int]$items.Count, 1000)
        for ($index = 1; $index -le $scanCount -and $results.Count -lt $Limit; $index++) {
            $item = $null
            try {
                $item = $items.Item($index)
                if ([int]$item.Class -eq 43) {
                    $sender = [string]$item.SenderName
                    $subject = [string]$item.Subject
                    if ($sender.IndexOf($Query, [StringComparison]::OrdinalIgnoreCase) -ge 0 -or
                        $subject.IndexOf($Query, [StringComparison]::OrdinalIgnoreCase) -ge 0) {
                        $results.Add([pscustomobject]@{
                            sender = $sender
                            subject = $subject
                            received = ([datetime]$item.ReceivedTime).ToString("o")
                            outlookEntryId = [string]$item.EntryID
                            internetMessageId = [string]$item.InternetMessageID
                        })
                    }
                }
            }
            finally {
                Release-ComObject -Object $item
            }
        }

        if ($results.Count -eq 0) {
            return "No inbox messages matched that text in the $scanCount most recent messages."
        }

        return (ConvertTo-Json -InputObject $results.ToArray() -Depth 5 -Compress)
    }
    finally {
        Release-ComObject -Object $items
        Release-ComObject -Object $folder
        Release-ComObject -Object $namespace
        Release-ComObject -Object $outlook
    }
}

while ($null -ne ($line = [Console]::In.ReadLine())) {
    $request = $null
    try {
        $request = $line | ConvertFrom-Json -ErrorAction Stop
        $hasId = $request.PSObject.Properties.Name -contains "id"
        $id = $request.id
        $method = [string]$request.method

        if ($method -eq "notifications/initialized") {
            continue
        }

        if ($method -eq "initialize") {
            Send-JsonMessage @{
                jsonrpc = "2.0"
                id = $id
                result = @{
                    protocolVersion = [string]$request.params.protocolVersion
                    capabilities = @{ tools = @{} }
                    serverInfo = @{ name = "dsai-outlook-readonly"; version = "1.0.0" }
                }
            }
            continue
        }

        if ($method -eq "ping") {
            if ($hasId) {
                Send-JsonMessage @{ jsonrpc = "2.0"; id = $id; result = @{} }
            }
            continue
        }

        if ($method -eq "tools/list") {
            Send-JsonMessage @{
                jsonrpc = "2.0"
                id = $id
                result = @{
                    tools = @(@{
                        name = "search_outlook_inbox"
                        description = "Read-only search of the signed-in classic Outlook Inbox by sender name or subject. Returns only sender, subject, received time, Outlook Entry ID, and Internet Message ID; never reads message bodies or changes mail."
                        inputSchema = @{
                            type = "object"
                            properties = @{
                                query = @{
                                    type = "string"
                                    description = "Text to find in a message sender name or subject."
                                    minLength = 1
                                    maxLength = 120
                                }
                                limit = @{
                                    type = "integer"
                                    description = "Maximum number of matches to return (1-10). Defaults to 5."
                                    minimum = 1
                                    maximum = 10
                                }
                            }
                            required = @("query")
                            additionalProperties = $false
                        }
                    })
                }
            }
            continue
        }

        if ($method -eq "tools/call") {
            $result = $null
            if ([string]$request.params.name -ne "search_outlook_inbox") {
                $result = New-ToolResult -Text "Unknown Outlook tool." -IsError $true
            }
            else {
                $arguments = $request.params.arguments
                if ($null -eq $arguments -or
                    -not ($arguments.PSObject.Properties.Name -contains "query")) {
                    $result = New-ToolResult -Text "Search text is required." -IsError $true
                }
                else {
                    $query = [string]$arguments.query
                    if ([string]::IsNullOrWhiteSpace($query) -or $query.Length -gt 120) {
                        $result = New-ToolResult -Text "Search text must contain 1 to 120 characters." -IsError $true
                    }
                    else {
                        $limit = 5
                        if ($null -ne $arguments.limit) {
                            $parsedLimit = 0
                            if (-not [int]::TryParse([string]$arguments.limit, [ref]$parsedLimit) -or
                                $parsedLimit -lt 1 -or $parsedLimit -gt 10) {
                                $result = New-ToolResult -Text "Result limit must be an integer from 1 to 10." -IsError $true
                            }
                            else {
                                $limit = $parsedLimit
                            }
                        }

                        if ($null -eq $result) {
                            try {
                                $text = Search-OutlookInbox -Query $query -Limit $limit
                                $result = New-ToolResult -Text $text -IsError $false
                            }
                            catch {
                                $result = New-ToolResult -Text "Outlook inbox search failed: $($_.Exception.Message)" -IsError $true
                            }
                        }
                    }
                }
            }

            Send-JsonMessage @{ jsonrpc = "2.0"; id = $id; result = $result }
            continue
        }

        if ($hasId) {
            Send-JsonMessage @{
                jsonrpc = "2.0"
                id = $id
                error = @{ code = -32601; message = "Method not found." }
            }
        }
    }
    catch {
        $id = $null
        if ($null -ne $request -and $request.PSObject.Properties.Name -contains "id") {
            $id = $request.id
        }
        Send-JsonMessage @{
            jsonrpc = "2.0"
            id = $id
            error = @{ code = -32700; message = "Invalid JSON-RPC message." }
        }
    }
}
