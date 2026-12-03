$ErrorActionPreference = "Stop"

$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8

$geminiModel = "gemini-3.6-flash"
# One Gemini model everywhere: the direct Continue picker in
# tools/install-dsai.ps1 also uses gemini-3.6-flash. Do not reintroduce a
# second (lite) model here — the audit found the two-model split confusing
# and backwards (the approval-gated path used the weaker model).
$maxPromptLength = 12000
$maxReflectionLength = 12000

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

function Get-GeminiApiKey {
    $envPath = Join-Path $env:USERPROFILE ".continue\.env"
    if (-not (Test-Path -LiteralPath $envPath -PathType Leaf)) {
        throw "Gemini API key not found. Add GEMINI_API_KEY to %USERPROFILE%\.continue\.env; no data was sent."
    }

    $envText = Get-Content -LiteralPath $envPath -Raw -ErrorAction Stop
    $match = [regex]::Match($envText, '(?m)^\s*GEMINI_API_KEY\s*=\s*(.*?)\s*$')
    if (-not $match.Success) {
        throw "GEMINI_API_KEY is missing from %USERPROFILE%\.continue\.env; no data was sent."
    }

    $apiKey = $match.Groups[1].Value.Trim()
    if (($apiKey.StartsWith('"') -and $apiKey.EndsWith('"')) -or
        ($apiKey.StartsWith("'") -and $apiKey.EndsWith("'"))) {
        $apiKey = $apiKey.Substring(1, $apiKey.Length - 2)
    }
    if ([string]::IsNullOrWhiteSpace($apiKey)) {
        throw "GEMINI_API_KEY is empty in %USERPROFILE%\.continue\.env; no data was sent."
    }

    return $apiKey
}

function Confirm-GeminiRequest {
    param([Parameter(Mandatory = $true)][string]$Prompt)

    try {
        Add-Type -AssemblyName System.Windows.Forms -ErrorAction Stop
        Add-Type -AssemblyName System.Drawing -ErrorAction Stop
    }
    catch {
        throw "Could not open the cloud approval window; no data was sent."
    }

    $form = New-Object System.Windows.Forms.Form
    $form.Text = "DSAI Ultra - Approve cloud request"
    $form.StartPosition = [System.Windows.Forms.FormStartPosition]::CenterScreen
    $form.ClientSize = New-Object System.Drawing.Size(820, 600)
    $form.TopMost = $true
    $form.MinimizeBox = $false
    $form.MaximizeBox = $false
    $form.FormBorderStyle = [System.Windows.Forms.FormBorderStyle]::FixedDialog

    $label = New-Object System.Windows.Forms.Label
    $label.Location = New-Object System.Drawing.Point(12, 12)
    $label.Size = New-Object System.Drawing.Size(796, 48)
    $label.Text = "The exact text below will be sent to Google Gemini ($geminiModel). Nothing is sent if you cancel or close this window."

    $promptBox = New-Object System.Windows.Forms.TextBox
    $promptBox.Location = New-Object System.Drawing.Point(12, 68)
    $promptBox.Size = New-Object System.Drawing.Size(796, 470)
    $promptBox.Multiline = $true
    $promptBox.ReadOnly = $true
    $promptBox.ScrollBars = [System.Windows.Forms.ScrollBars]::Vertical
    $promptBox.WordWrap = $true
    $promptBox.Text = $Prompt

    $sendButton = New-Object System.Windows.Forms.Button
    $sendButton.Location = New-Object System.Drawing.Point(584, 552)
    $sendButton.Size = New-Object System.Drawing.Size(130, 32)
    $sendButton.Text = "Send to Gemini"
    $sendButton.DialogResult = [System.Windows.Forms.DialogResult]::Yes

    $cancelButton = New-Object System.Windows.Forms.Button
    $cancelButton.Location = New-Object System.Drawing.Point(722, 552)
    $cancelButton.Size = New-Object System.Drawing.Size(86, 32)
    $cancelButton.Text = "Cancel"
    $cancelButton.DialogResult = [System.Windows.Forms.DialogResult]::No

    [void]$form.Controls.Add($label)
    [void]$form.Controls.Add($promptBox)
    [void]$form.Controls.Add($sendButton)
    [void]$form.Controls.Add($cancelButton)
    $form.AcceptButton = $cancelButton
    $form.CancelButton = $cancelButton

    try {
        return ($form.ShowDialog() -eq [System.Windows.Forms.DialogResult]::Yes)
    }
    finally {
        $form.Dispose()
    }
}

function Invoke-GeminiRequest {
    param(
        [Parameter(Mandatory = $true)][string]$Prompt,
        [Parameter(Mandatory = $true)][string]$ApiKey
    )

    [System.Net.ServicePointManager]::SecurityProtocol = [System.Net.SecurityProtocolType]::Tls12
    $uri = "https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent"
    $headers = @{ "x-goog-api-key" = $ApiKey }
    $body = @{
        contents = @(
            @{
                role = "user"
                parts = @(@{ text = $Prompt })
            }
        )
    } | ConvertTo-Json -Depth 8 -Compress

    try {
        $response = Invoke-RestMethod -Uri $uri -Method Post -Headers $headers `
            -ContentType "application/json; charset=utf-8" -Body $body -TimeoutSec 120 -ErrorAction Stop
    }
    catch {
        $statusCode = $null
        if ($null -ne $_.Exception.Response) {
            try {
                $statusCode = [int]$_.Exception.Response.StatusCode
            }
            catch {
                $statusCode = $null
            }
        }

        if ($null -ne $statusCode) {
            throw "Gemini request failed with HTTP $statusCode. Check the API key, quota, and internet connection."
        }
        throw "Gemini request failed. Check the API key, quota, and internet connection."
    }

    if ($null -eq $response.candidates -or $response.candidates.Count -eq 0 -or
        $null -eq $response.candidates[0].content.parts) {
        throw "Gemini returned no answer. Check whether the request was blocked or the model is available."
    }

    $answerParts = @(
        $response.candidates[0].content.parts |
            Where-Object { $null -ne $_.text -and -not [string]::IsNullOrWhiteSpace([string]$_.text) } |
            ForEach-Object { [string]$_.text }
    )
    if ($answerParts.Count -eq 0) {
        throw "Gemini returned no text answer."
    }

    return ($answerParts -join "`n")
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
                    serverInfo = @{ name = "dsai-ultra-cloud-assist"; version = "1.1.0" }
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
                    tools = @(
                        @{
                            name = "ask_gemini_cloud"
                            description = "Send the supplied text to Google Gemini after showing it in a native Windows approval window. The user must click Send to Gemini; canceling sends nothing. Use only when cloud assistance materially helps."
                            inputSchema = @{
                                type = "object"
                                properties = @{
                                    prompt = @{
                                        type = "string"
                                        description = "The exact text to show the user and, only if approved, send to Gemini."
                                        minLength = 1
                                        maxLength = $maxPromptLength
                                    }
                                }
                                required = @("prompt")
                                additionalProperties = $false
                            }
                        },
                        @{
                            name = "reflect_on_task"
                            description = "Ask Gemini (the teacher) to review a redacted task trace and propose reusable lessons as JSON. Same Windows approval window as ask_gemini_cloud: nothing is sent unless the user clicks Send to Gemini. The trace must already be privacy-checked and redacted by the caller (tools/dsai-learning.js); never pass private email, vault, or secret text here. If the user cancels or Gemini fails, the caller falls back to local-only lessons."
                            inputSchema = @{
                                type = "object"
                                properties = @{
                                    prompt = @{
                                        type = "string"
                                        description = "The exact reflection prompt to show the user and, only if approved, send to Gemini. It must ask for JSON lessons only and contain only redacted trace text."
                                        minLength = 1
                                        maxLength = $maxReflectionLength
                                    }
                                    traceId = @{
                                        type = "string"
                                        description = "Local learning-trace id, for the caller's records only. It is not sent as a separate field to Gemini."
                                    }
                                }
                                required = @("prompt")
                                additionalProperties = $false
                            }
                        }
                    )
                }
            }
            continue
        }

        if ($method -eq "tools/call") {
            $result = $null
            $toolName = [string]$request.params.name
            if ($toolName -ne "ask_gemini_cloud" -and $toolName -ne "reflect_on_task") {
                $result = New-ToolResult -Text "Unknown DSAI Ultra cloud tool." -IsError $true
            }
            else {
                $arguments = $request.params.arguments
                $argumentNames = @()
                if ($null -ne $arguments) {
                    $argumentNames = @($arguments.PSObject.Properties.Name)
                }
                $allowedNames = if ($toolName -eq "reflect_on_task") { @("prompt", "traceId") } else { @("prompt") }
                $maxLength = if ($toolName -eq "reflect_on_task") { $maxReflectionLength } else { $maxPromptLength }

                if ($null -eq $arguments -or -not ($argumentNames -contains "prompt")) {
                    $result = New-ToolResult -Text "Cloud prompt is required; no data was sent." -IsError $true
                }
                elseif (@($argumentNames | Where-Object { $_ -notin $allowedNames }).Count -gt 0) {
                    $result = New-ToolResult -Text "Only the prompt field is allowed; no data was sent." -IsError $true
                }
                elseif ($arguments.prompt -isnot [string]) {
                    $result = New-ToolResult -Text "Cloud prompt must be text; no data was sent." -IsError $true
                }
                else {
                    $prompt = [string]$arguments.prompt
                    if ([string]::IsNullOrWhiteSpace($prompt) -or $prompt.Length -gt $maxLength) {
                        $result = New-ToolResult -Text "Cloud prompt must contain 1 to $maxLength characters; no data was sent." -IsError $true
                    }
                    else {
                        try {
                            $apiKey = Get-GeminiApiKey
                            if (-not (Confirm-GeminiRequest -Prompt $prompt)) {
                                $result = New-ToolResult -Text "Cloud request canceled; no data was sent. Continue locally." -IsError $false
                            }
                            else {
                                $answer = Invoke-GeminiRequest -Prompt $prompt -ApiKey $apiKey
                                $result = New-ToolResult -Text $answer -IsError $false
                            }
                        }
                        catch {
                            $result = New-ToolResult -Text "Cloud assistance failed: $($_.Exception.Message)" -IsError $true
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
