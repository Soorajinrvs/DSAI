# Resilient startup: open the chat page FIRST, then try to start the
# local model. A model failure must never stop the page from opening:
# the page polls its status and flips to "ready" once the model is up.
# Use -NoPause to skip the "press Enter" pause after a model failure
# (for example when running this from another script).
#
# Model auto-switching (default on): the launcher checks free RAM and
# starts the largest installed model that fits right now, on the
# ladder Qwen3 0.6B -> 1.7B -> 4B -> 8B (the small rungs are a
# keep-it-alive fallback so something always starts), and a
# background watcher (tools\watch-dsai-model.ps1) steps up one rung
# at a time if RAM frees up and stays free. -Model 8b/4b/1.7b/0.6b
# pins a
# model manually; -NoAutoSwitch (or DSAI_AUTO_SWITCH=0) turns the
# whole behaviour off.
[CmdletBinding()]
param(
    [switch]$NoPause,
    # Self-update restart: the already-open page reloads itself when
    # it notices the new version, so do not open another tab.
    [switch]$NoOpen,
    [ValidateSet('Auto', '8b', '4b', '1.7b', '0.6b')]
    [string]$Model = 'Auto',
    [switch]$NoAutoSwitch
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$webServer = Join-Path $PSScriptRoot 'dsai-web.js'
$externalLauncher = Join-Path $env:USERPROFILE '.continue\local-llm\Start-OfflineLLM.ps1'
$repoLauncher = Join-Path $PSScriptRoot 'start-dsai.ps1'
$modelWatcher = Join-Path $PSScriptRoot 'watch-dsai-model.ps1'
$autoSwitch = (-not $NoAutoSwitch) -and ($env:DSAI_AUTO_SWITCH -ne '0') -and ($Model -eq 'Auto')
$url = 'http://127.0.0.1:8765/'

if (!(Test-Path -LiteralPath $webServer -PathType Leaf)) {
    throw "DSAI web server file not found: $webServer"
}

$node = Get-Command node.exe -ErrorAction SilentlyContinue
if ($null -eq $node) {
    throw 'Node.js is required to run the local DSAI chat. Install Node.js, then try again.'
}

# --- 1. Make sure the web chat server is running -------------------------
# Running-version truth (live 2026-12-22): an update can download
# while the OLD server process keeps serving — the page HTML is
# read from disk per request, so the UI looks new while behaviour
# stays old. Reusing any server v14+ hid that forever. A running
# server older than the code on disk is stale: fall through to
# the stop/start below so the launcher heals it by itself.
$diskVersion = 14
try {
    $serverSource = Get-Content -LiteralPath $webServer -Raw
    if ($serverSource -match 'const webVersion = (\d+);') {
        $diskVersion = [int]$Matches[1]
    }
}
catch {
}
$webAvailable = $false
$runningIsDsai = $false
try {
    $webStatus = Invoke-RestMethod -Uri 'http://127.0.0.1:8765/api/status' -TimeoutSec 2
    $runningIsDsai = ($null -ne $webStatus.version)
    $webAvailable = ($webStatus.version -ge $diskVersion)
    if (!$webAvailable) {
        Write-Output "DSAI web server v$($webStatus.version) is running but v$diskVersion is downloaded - restarting it to finish the update."
    }
}
catch {
}

if (!$webAvailable) {
    $listeners = @(Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)
    foreach ($processId in $listeners.OwningProcess | Sort-Object -Unique) {
        # Identity: /api/status answering with a version IS DSAI,
        # whatever path spelling the process was started with.
        # The old command-line-only check threw here and left the
        # stale server serving forever (live 2026-12-22: running
        # v30 through v46). Only refuse when nothing identifies
        # the listener as DSAI.
        $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $processId" -ErrorAction SilentlyContinue
        $commandMatches = ($null -ne $processInfo -and
            $processInfo.CommandLine -match 'dsai-web\.js')
        if (!$runningIsDsai -and !$commandMatches) {
            throw 'Port 8765 is held by another application. No process was stopped.'
        }
        Write-Output "Stopping stale DSAI web server (PID $processId)..."
        Stop-Process -Id $processId -Force -ErrorAction SilentlyContinue
        $stopDeadline = [datetime]::UtcNow.AddSeconds(10)
        while ([datetime]::UtcNow -lt $stopDeadline -and
            (Get-Process -Id $processId -ErrorAction SilentlyContinue)) {
            Start-Sleep -Milliseconds 200
        }
        if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
            & taskkill.exe /PID $processId /F /T 2>$null | Out-Null
            Start-Sleep -Seconds 1
        }
        if (Get-Process -Id $processId -ErrorAction SilentlyContinue) {
            throw "Could not stop the stale DSAI web server (PID $processId)."
        }
    }
    # Verify the port is actually free before starting the new one.
    $freeDeadline = [datetime]::UtcNow.AddSeconds(10)
    while ([datetime]::UtcNow -lt $freeDeadline -and
        (Get-NetTCPConnection -LocalPort 8765 -State Listen -ErrorAction SilentlyContinue)) {
        Start-Sleep -Milliseconds 300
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
            if ($webStatus.version -ge $diskVersion) {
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
if (!$NoOpen) {
    Start-Process $url
}
Write-Output "DSAI Ultra chat is open at $url. You can close VS Code and keep chatting."

# --- 3. Try to start the model; failure here is not fatal ----------------
$modelReady = $false
try {
    $status = Invoke-RestMethod -Uri 'http://127.0.0.1:8081/v1/models' -TimeoutSec 3
    $modelReady = @($status.data.id) -contains 'cst-qwen3-8b'
}
catch {
}

$modelError = $null
if ($modelReady) {
    Write-Output 'The local model is already running.'
}
else {
    # Preferred launcher first (an existing per-user install), then
    # the launcher that ships in this repo as a fallback. A manual
    # -Model or -NoAutoSwitch goes straight to the repo launcher,
    # because only it honours those choices; under Auto, if the
    # preferred launcher refuses (for example its RAM gate), the repo
    # launcher auto-switches to a smaller installed model that fits.
    $launchers = @()
    if ($autoSwitch -and (Test-Path -LiteralPath $externalLauncher -PathType Leaf)) {
        $launchers += $externalLauncher
    }
    if ((Test-Path -LiteralPath $repoLauncher -PathType Leaf) -and
        ($launchers -notcontains $repoLauncher)) {
        $launchers += $repoLauncher
    }

    if ($launchers.Count -eq 0) {
        $modelError = 'The DSAI model launcher was not found. Run the DSAI setup first.'
    }
    else {
        Write-Output 'Starting the local model (GPU if available, otherwise CPU). DSAI checks free RAM and starts the largest installed model that fits; the chat page is already open either way.'
        foreach ($launcher in $launchers) {
        $exitCode = $null
        try {
            $launcherArgs = @('-Backend', 'Auto')
            if ($launcher -eq $repoLauncher) {
                $launcherArgs += @('-Model', $Model)
                if ($NoAutoSwitch) { $launcherArgs += '-NoAutoSwitch' }
            }
            & (Join-Path $PSHOME 'powershell.exe') -NoProfile -ExecutionPolicy Bypass `
                -File $launcher @launcherArgs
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
}

# Background auto-switch watcher: steps up to the bigger model when
# RAM frees up and stays free, or starts a fitting model later if
# none could start now. It keeps the page alive across the switch,
# never touches a manual model, and exits when the chat closes.
if ($autoSwitch -and (Test-Path -LiteralPath $modelWatcher -PathType Leaf)) {
    try {
        $logs = Join-Path $env:LOCALAPPDATA 'DSAI\logs'
        if (!(Test-Path -LiteralPath $logs -PathType Container)) {
            New-Item -ItemType Directory -Path $logs -Force | Out-Null
        }
        Start-Process -FilePath (Join-Path $PSHOME 'powershell.exe') `
            -ArgumentList @('-NoProfile', '-ExecutionPolicy', 'Bypass', '-File',
                ('"' + $modelWatcher + '"')) `
            -WindowStyle Hidden `
            -RedirectStandardOutput (Join-Path $logs 'model-watcher.stdout.log') `
            -RedirectStandardError (Join-Path $logs 'model-watcher.stderr.log') | Out-Null
        Write-Output 'Model auto-switch watcher is on: DSAI will step up to a bigger model if RAM frees up.'
    }
    catch {
        Write-Warning "Could not start the model auto-switch watcher: $($_.Exception.Message)"
    }
}

if ($null -ne $modelError) {
    # The page stays open and keeps polling, so starting the model by
    # hand later still flips it to ready without reopening anything.
    Write-Warning 'The chat page is open, but the local model did not start.'
    Write-Warning $modelError
    Write-Warning 'Fix the problem above (for example free up RAM or run the setup command it printed), then run this shortcut again. With auto-switching on, DSAI also retries by itself when enough RAM frees up, and the open page will notice when the model is ready.'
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
