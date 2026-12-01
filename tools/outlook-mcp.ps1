$ErrorActionPreference = "Stop"

$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8

$script:searchedInboxEntryIds = [System.Collections.Generic.HashSet[string]]::new([System.StringComparer]::Ordinal)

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
    $script:searchedInboxEntryIds.Clear()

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
                        $entryId = [string]$item.EntryID
                        [void]$script:searchedInboxEntryIds.Add($entryId)
                        $results.Add([pscustomobject]@{
                            sender = $sender
                            subject = $subject
                            received = ([datetime]$item.ReceivedTime).ToString("o")
                            outlookEntryId = $entryId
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

function Read-OutlookInboxMessage {
    param(
        [Parameter(Mandatory = $true)][string]$OutlookEntryId,
        [Parameter(Mandatory = $true)][int]$MaxChars
    )

    $outlook = $null
    $namespace = $null
    $inbox = $null
    $item = $null
    $parent = $null

    try {
        if (-not $script:searchedInboxEntryIds.Contains($OutlookEntryId)) {
            throw "Search the Inbox first and use an entry ID returned by that search."
        }

        try {
            $outlook = [System.Runtime.InteropServices.Marshal]::GetActiveObject("Outlook.Application")
        }
        catch {
            throw "Classic Outlook is not running. Open Outlook with your mailbox signed in, then retry."
        }

        $namespace = $outlook.GetNamespace("MAPI")
        $inbox = $namespace.GetDefaultFolder(6)
        $item = $namespace.GetItemFromID($OutlookEntryId)
        if ($null -eq $item -or [int]$item.Class -ne 43) {
            throw "The Outlook entry ID did not resolve to an email message."
        }

        $parent = $item.Parent
        if ($null -eq $parent -or
            [string]$parent.EntryID -ne [string]$inbox.EntryID -or
            [string]$parent.StoreID -ne [string]$inbox.StoreID) {
            throw "Only messages in the default Inbox can be read."
        }

        $body = [string]$item.Body
        $truncated = $body.Length -gt $MaxChars
        if ($truncated) {
            $end = $MaxChars
            if ($end -gt 0 -and $end -lt $body.Length -and
                [char]::IsHighSurrogate($body[$end - 1]) -and
                [char]::IsLowSurrogate($body[$end])) {
                $end--
            }
            $body = $body.Substring(0, $end)
        }

        return (ConvertTo-Json -InputObject ([pscustomobject]@{
            sender = [string]$item.SenderName
            subject = [string]$item.Subject
            received = ([datetime]$item.ReceivedTime).ToString("o")
            body = $body
            bodyTruncated = $truncated
        }) -Depth 5 -Compress)
    }
    finally {
        Release-ComObject -Object $parent
        Release-ComObject -Object $item
        Release-ComObject -Object $inbox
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
                    serverInfo = @{ name = "dsai-outlook-readonly"; version = "1.1.0" }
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
                        description = "Read-only search of the signed-in classic Outlook Inbox by sender name or subject. Returns metadata and IDs only; use read_outlook_message for a message body when the user asks."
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
                    },
                    @{
                        name = "read_outlook_message"
                        description = "Read the bounded plain-text body of one message in the default Inbox, identified by a prior search. Does not read attachments or modify mail."
                        inputSchema = @{
                            type = "object"
                            properties = @{
                                outlookEntryId = @{
                                    type = "string"
                                    description = "Outlook entry ID returned by search_outlook_inbox."
                                    minLength = 1
                                    maxLength = 1024
                                }
                                maxChars = @{
                                    type = "integer"
                                    description = "Maximum body characters to return (1-10000). Defaults to 6000."
                                    minimum = 1
                                    maximum = 10000
                                }
                            }
                            required = @("outlookEntryId")
                            additionalProperties = $false
                        }
                    })
                }
            }
            continue
        }

        if ($method -eq "tools/call") {
            $result = $null
            $toolName = [string]$request.params.name
            if ($toolName -notin @("search_outlook_inbox", "read_outlook_message")) {
                $result = New-ToolResult -Text "Unknown Outlook tool." -IsError $true
            }
            elseif ($toolName -eq "read_outlook_message") {
                $arguments = $request.params.arguments
                if ($null -eq $arguments -or
                    -not ($arguments.PSObject.Properties.Name -contains "outlookEntryId")) {
                    $result = New-ToolResult -Text "Outlook entry ID is required." -IsError $true
                }
                else {
                    $entryId = [string]$arguments.outlookEntryId
                    if ([string]::IsNullOrWhiteSpace($entryId) -or $entryId.Length -gt 1024) {
                        $result = New-ToolResult -Text "Outlook entry ID must contain 1 to 1024 characters." -IsError $true
                    }
                    else {
                        $maxChars = 6000
                        if ($null -ne $arguments.maxChars) {
                            $parsedMaxChars = 0
                            if (-not [int]::TryParse([string]$arguments.maxChars, [ref]$parsedMaxChars) -or
                                $parsedMaxChars -lt 1 -or $parsedMaxChars -gt 10000) {
                                $result = New-ToolResult -Text "Body limit must be an integer from 1 to 10000." -IsError $true
                            }
                            else {
                                $maxChars = $parsedMaxChars
                            }
                        }

                        if ($null -eq $result) {
                            try {
                                $text = Read-OutlookInboxMessage -OutlookEntryId $entryId -MaxChars $maxChars
                                $result = New-ToolResult -Text $text -IsError $false
                            }
                            catch {
                                $result = New-ToolResult -Text "Outlook message read failed: $($_.Exception.Message)" -IsError $true
                            }
                        }
                    }
                }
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
