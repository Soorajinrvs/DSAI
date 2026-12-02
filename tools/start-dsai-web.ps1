[CmdletBinding()]
param()

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$webServer = Join-Path $PSScriptRoot 'dsai-web.js'
$modelLauncher = Join-Path $env:USERPROFILE '.continue\local-llm\Start-OfflineLLM.ps1'
$url = 'http://127.0.0.1:8765/'

if (!(Test-Path -LiteralPath $webServer -PathType Leaf)) {
    throw "DSAI web server file not found: $webServer"
}

$node = Get-Command node.exe -ErrorAction SilentlyContinue
if ($null -eq $node) {
    throw 'Node.js is required to run the local DSAI chat. Install Node.js, then try again.'
}

$webAvailable = $false
try {
    $webStatus = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/api/status' -TimeoutSec 2
    $webAvailable = ($webStatus.version -eq 12)
}
catch {
}

if (!$webAvailable) {
    $listeners = @(Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)
    foreach ($processId in $listeners.OwningProcess | Sort-Object -Unique) {
        $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
        if ($null -eq $processInfo -or $processInfo.CommandLine -notmatch [regex]::Escape($webServer)) {
            throw 'Port 8765 is held by another application, or the running DSAI web server could not be verified. No process was stopped.'
        }
        & $node.Source -e "process.kill($processId, 'SIGTERM')"
        if ($LASTEXITCODE -ne 0) {
            throw "Could not request a graceful shutdown of the DSAI web server (PID $processId)."
        }
        $stopDeadline = [datetime]::UtcNow.AddSeconds(5)
        while ([datetime]::UtcNow -lt $stopDeadline -and
            (Get-Process -Id $processId -ErrorAction SilentlyContinue)) {
            Start-Sleep -Milliseconds 200
        }
        if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
            Stop-Process -Id $processId -ErrorAction Stop
        }
    }

    $portProbe = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, 8765)
    try { $portProbe.Start() }
    catch { throw 'Port 8765 is still in use. No unrelated process was stopped.' }
    finally { $portProbe.Stop() }
}

$modelReady = $false
try {
    $status = Invoke-RestMethod -Uri 'http://127.0.0.1:8081/v1/models' -TimeoutSec 3
    $modelReady = @($status.data.id) -contains 'cst-qwen3-8b'
}
catch {
}

if (!$modelReady) {
    if (!(Test-Path -LiteralPath $modelLauncher -PathType Leaf)) {
        $modelLauncher = Join-Path $PSScriptRoot 'start-dsai.ps1'
    }
    if (!(Test-Path -LiteralPath $modelLauncher -PathType Leaf)) {
        throw 'The DSAI CPU model launcher was not found. Run the DSAI setup first.'
    }

    Write-Output 'Starting the local CPU model. If the RAM check fails, close VS Code and run this shortcut again.'
    & (Join-Path $PSHOME 'powershell.exe') -NoProfile -ExecutionPolicy Bypass `
        -File $modelLauncher -Backend CPU
    if ($LASTEXITCODE -ne 0) {
        throw "The local model launcher failed with exit code $LASTEXITCODE."
    }
}

if (!$webAvailable) {
    $logs = Join-Path $env:LOCALAPPDATA 'DSAI\logs'
    if (!(Test-Path -LiteralPath $logs -PathType Container)) {
        New-Item -ItemType Directory -Path $logs -Force | Out-Null
    }
    $stdoutLog = Join-Path $logs 'web-chat.stdout.log'
    $stderrLog = Join-Path $logs 'web-chat.stderr.log'
    $process = Start-Process -FilePath $node.Source `
        -ArgumentList ('"' + $webServer + '"') `
        -WorkingDirectory $root -WindowStyle Hidden -PassThru `
        -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog

    $deadline = [datetime]::UtcNow.AddSeconds(15)
    do {
        $process.Refresh()
        if ($process.HasExited) {
            throw "DSAI web chat exited with code $($process.ExitCode). Check '$stderrLog'."
        }
        try {
            $webStatus = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/api/status' -TimeoutSec 2
            if ($webStatus.version -eq 12) {
                $webAvailable = $true
                break
            }
        }
        catch {
            Start-Sleep -Milliseconds 300
        }
    } while ([datetime]::UtcNow -lt $deadline)

    if (!$webAvailable) {
        throw "DSAI web chat did not become ready. Check '$stderrLog'."
    }
}

Start-Process $url
Write-Output "DSAI Ultra chat is open at $url. You can close VS Code and keep chatting."
