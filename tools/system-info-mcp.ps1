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
                    serverInfo = @{ name = "dsai-local-system-info"; version = "1.0.0" }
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
                        name = "get_memory_info"
                        description = "Read installed, used, and available physical RAM on this Windows PC."
                        inputSchema = @{
                            type = "object"
                            properties = @{}
                            additionalProperties = $false
                        }
                    })
                }
            }
            continue
        }

        if ($method -eq "tools/call") {
            if ([string]$request.params.name -ne "get_memory_info") {
                $result = New-ToolResult -Text "Unknown local system-information tool." -IsError $true
            }
            else {
                try {
                    $computer = Get-CimInstance -ClassName Win32_ComputerSystem -ErrorAction Stop
                    $operatingSystem = Get-CimInstance -ClassName Win32_OperatingSystem -ErrorAction Stop
                    $totalBytes = [double]$computer.TotalPhysicalMemory
                    $availableBytes = [double]$operatingSystem.FreePhysicalMemory * 1024
                    if ($totalBytes -le 0) {
                        throw "Windows returned an invalid installed-memory value."
                    }

                    $availableBytes = [Math]::Min(
                        [double]$totalBytes,
                        [Math]::Max([double]0, [double]$availableBytes)
                    )
                    $usedBytes = $totalBytes - $availableBytes
                    $totalGiB = [Math]::Round($totalBytes / 1GB, 2)
                    $usedGiB = [Math]::Round($usedBytes / 1GB, 2)
                    $availableGiB = [Math]::Round($availableBytes / 1GB, 2)
                    $usagePercent = [Math]::Round(($usedBytes / $totalBytes) * 100, 1)
                    $text = "Installed RAM: $totalGiB GiB`nUsed: $usedGiB GiB`nAvailable: $availableGiB GiB`nUsage: $usagePercent%"
                    $result = New-ToolResult -Text $text -IsError $false
                }
                catch {
                    $result = New-ToolResult -Text "Could not read physical-memory information: $($_.Exception.Message)" -IsError $true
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
