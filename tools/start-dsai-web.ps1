# Resilient startup: open the chat page FIRST, then try to start the
# local model. A model failure must never stop the page from opening:
# the page polls its status and flips to "ready" once the model is up.
# Use -NoPause to skip the "press Enter" pause after a model failure
# (for example when running this from another script).
[CmdletBinding()]
param(
    [switch]$NoPause
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$webServer = Join-Path $PSScriptRoot 'dsai-web.js'
$externalLauncher = Join-Path $env:USERPROFILE '.continue\local-llm\Start-OfflineLLM.ps1'
$repoLauncher = Join-Path $PSScriptRoot 'start-dsai.ps1'
$url = 'http://127.0.0.1:8765/'

if (!(Test-Path -LiteralPath $webServer -PathType Leaf)) {
    throw "DSAI web server file not found: $webServer"
}

$node = Get-Command node.exe -ErrorAction SilentlyContinue
if ($null -eq $node) {
    throw 'Node.js is required to run the local DSAI chat. Install Node.js, then try again.'
}

# --- 1. Make sure the web chat server is running -------------------------
$webAvailable = $false
try {
    $webStatus = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/api/status' -TimeoutSec 2
    $webAvailable = ($webStatus.version -ge 14)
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
            if ($webStatus.version -ge 14) {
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

# --- 2. Open the page before touching the model --------------------------
Start-Process $url
Write-Output "DSAI Ultra chat is open at $url. You can close VS Code and keep chatting."

# --- 3. Try to start the model; failure here is not fatal ----------------
$modelReady = $false
try {
    $status = Invoke-RestMethod -Uri 'http://127.0.0.1:8081/v1/models' -TimeoutSec 3
    $modelReady = @($status.data.id) -contains 'cst-qwen3-8b'
}
catch {
}

if ($modelReady) {
    Write-Output 'The local model is already running.'
    return
}

# Preferred launcher first (an existing per-user install), then the
# launcher that ships in this repo as a one-time fallback.
$launchers = @()
if (Test-Path -LiteralPath $externalLauncher -PathType Leaf) {
    $launchers += $externalLauncher
}
if ((Test-Path -LiteralPath $repoLauncher -PathType Leaf) -and
    ($launchers -notcontains $repoLauncher)) {
    $launchers += $repoLauncher
}

$modelError = $null
if ($launchers.Count -eq 0) {
    $modelError = 'The DSAI model launcher was not found. Run the DSAI setup first.'
}
else {
    Write-Output 'Starting the local model (GPU if available, otherwise CPU). If the RAM check fails, close some apps and run this shortcut again. The chat page is already open either way.'
    foreach ($launcher in $launchers) {
        $exitCode = $null
        try {
            & (Join-Path $PSHOME 'powershell.exe') -NoProfile -ExecutionPolicy Bypass `
                -File $launcher -Backend Auto
            $exitCode = $LASTEXITCODE
        }
        catch {
            $modelError = "Model launcher '$launcher' could not be run: $($_.Exception.Message)"
            continue
        }
        if ($exitCode -eq 0) {
            $modelError = $null
            break
        }
        $modelError = "Model launcher '$launcher' failed with exit code $exitCode."
        if ($launcher -ne $launchers[$launchers.Count - 1]) {
            Write-Warning 'That model launcher failed; trying the launcher included with DSAI instead.'
        }
    }
}

if ($null -ne $modelError) {
    # The page stays open and keeps polling, so starting the model by
    # hand later still flips it to ready without reopening anything.
    Write-Warning 'The chat page is open, but the local model did not start.'
    Write-Warning $modelError
    Write-Warning 'Fix the problem above (for example free up RAM), then run this shortcut again, or start the model launcher yourself. The open page will notice when the model is ready.'
    try {
        $logs = Join-Path $env:LOCALAPPDATA 'DSAI\logs'
        if (!(Test-Path -LiteralPath $logs -PathType Container)) {
            New-Item -ItemType Directory -Path $logs -Force | Out-Null
        }
        $errorLog = Join-Path $logs 'launcher-last-error.txt'
        $stamp = Get-Date -Format 'yyyy-MM-dd HH:mm:ss'
        Set-Content -LiteralPath $errorLog -Encoding UTF8 -Value @(
            "Time: $stamp"
            "Error: $modelError"
            "Launchers tried: $($launchers -join '; ')"
        )
        Write-Warning "Details saved to '$errorLog'."
    }
    catch {
        # Logging must never turn a model failure into a crash.
    }
    if (!$NoPause -and [System.Environment]::UserInteractive -and $Host.Name -eq 'ConsoleHost') {
        # Keep this window open so the message above can actually be read.
        [void](Read-Host 'Press Enter to close')
    }
}
