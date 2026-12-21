# Background model auto-switch watcher.
#
# Started hidden by tools\start-dsai-web.ps1 (unless -NoAutoSwitch or a
# manual -Model was chosen). Every minute it re-checks free RAM:
#   * Model running, the next rung up the ladder (Qwen3 0.6B ->
#     1.7B -> 4B -> 8B) is installed and would now fit, and the
#     headroom has stayed for 3 consecutive checks: step up one rung.
#     The model server restarts; the web page/chat stays alive and
#     its status line shows the switch. One step at a time, with a
#     10-minute cooldown, and never while a chat job is active.
#   * Model not running (RAM was too low at click time, or it
#     crashed): start the largest installed model that fits, once it
#     has fitted on 2 consecutive checks. This is also the only path
#     that can land on a smaller model — a running model is never
#     downgraded just because RAM got tight.
#   * Manual model, auto-switch off, or a model this watcher does not
#     manage (started by another launcher): do nothing.
# The watcher exits by itself once the web chat has been unreachable
# for 3 checks, so it never lingers as an orphan. Thresholds mirror
# tools/dsai-model-switch.js — keep them in sync.
[CmdletBinding()]
param(
    [int]$IntervalSeconds = 60,
    [int]$ModelPort = 8081,
    [int]$WebPort = 8765,
    [switch]$Once
)

$ErrorActionPreference = 'Stop'
$repo = Split-Path -Parent $PSScriptRoot
$modelLauncher = Join-Path $PSScriptRoot 'start-dsai.ps1'

# One watcher at a time, however many times the shortcut is clicked.
$mutex = New-Object System.Threading.Mutex($false, 'Local\DSAI-ModelWatcher')
$hasMutex = $false
try { $hasMutex = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $hasMutex = $true }
if (-not $hasMutex) {
    Write-Output 'DSAI model watcher is already running.'
    return
}

$catalog = @(
    [pscustomobject]@{ Key = '8b'; Label = 'Qwen3-8B'; File = 'Qwen3-8B-Q4_K_M.gguf'
        FileGiB = 4.7; MinFreeRamGiB = 8 },
    [pscustomobject]@{ Key = '4b'; Label = 'Qwen3-4B'; File = 'Qwen3-4B-Q4_K_M.gguf'
        FileGiB = 2.5; MinFreeRamGiB = 4 },
    [pscustomobject]@{ Key = '1.7b'; Label = 'Qwen3-1.7B'; File = 'Qwen3-1.7B-Q8_0.gguf'
        FileGiB = 1.7; MinFreeRamGiB = 2 },
    [pscustomobject]@{ Key = '0.6b'; Label = 'Qwen3-0.6B'; File = 'Qwen3-0.6B-Q8_0.gguf'
        FileGiB = 0.6; MinFreeRamGiB = 1 }
)
$stepUpChecks = 3
$stepUpHeadroomGiB = 1
$cooldownSeconds = 600
$startChecks = 2
$retryCooldownSeconds = 300

$logDir = if ($env:LOCALAPPDATA) { Join-Path $env:LOCALAPPDATA 'DSAI\logs' }
    else { Join-Path $repo 'private\logs' }
$logFile = Join-Path $logDir 'model-watcher.log'
function Write-WatcherLog {
    param([string]$Text)
    $line = "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') $Text"
    Write-Output $line
    try {
        if (-not (Test-Path -LiteralPath $logDir -PathType Container)) {
            New-Item -ItemType Directory -Path $logDir -Force | Out-Null
        }
        Add-Content -LiteralPath $logFile -Value $line -Encoding UTF8
    }
    catch {
    }
}

function Get-ModelStatePath {
    if ($env:DSAI_MODEL_STATE_FILE) { return $env:DSAI_MODEL_STATE_FILE }
    if ($env:LOCALAPPDATA) {
        return (Join-Path $env:LOCALAPPDATA 'DSAI\model-state.json')
    }
    return (Join-Path $repo 'private\model-state.json')
}

function Read-ModelState {
    try {
        $statePath = Get-ModelStatePath
        if (Test-Path -LiteralPath $statePath -PathType Leaf) {
            return (Get-Content -LiteralPath $statePath -Raw | ConvertFrom-Json)
        }
    }
    catch {
    }
    return $null
}

function Merge-ModelState {
    param([hashtable]$Updates)
    # Read-modify-write so fields the launcher owns (pid, model) are
    # preserved while the watcher records switching/cooldown state.
    try {
        $state = Read-ModelState
        $merged = @{}
        if ($state) {
            foreach ($property in $state.PSObject.Properties) {
                $merged[$property.Name] = $property.Value
            }
        }
        foreach ($key in $Updates.Keys) { $merged[$key] = $Updates[$key] }
        $merged['version'] = 1
        $merged['updatedAt'] = (Get-Date).ToUniversalTime().ToString('o')
        $statePath = Get-ModelStatePath
        $stateDir = Split-Path -Parent $statePath
        if (-not (Test-Path -LiteralPath $stateDir -PathType Container)) {
            New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
        }
        $tempPath = "$statePath.tmp-$PID"
        $merged | ConvertTo-Json | Set-Content -LiteralPath $tempPath -Encoding UTF8
        Move-Item -LiteralPath $tempPath -Destination $statePath -Force
    }
    catch {
    }
}

function Get-FreeRamGiB {
    try {
        $os = Get-CimInstance Win32_OperatingSystem -ErrorAction Stop
        return [math]::Round($os.FreePhysicalMemory / 1MB, 2)
    }
    catch {
        return $null
    }
}

function Get-InstalledKeys {
    $roots = @(
        (Join-Path $repo 'runtime'),
        $repo,
        (Join-Path $env:USERPROFILE '.continue\local-llm')
    )
    $keys = @()
    foreach ($entry in $catalog) {
        foreach ($root in $roots) {
            if (Test-Path -LiteralPath (Join-Path $root (Join-Path 'models' $entry.File)) -PathType Leaf) {
                $keys += $entry.Key
                break
            }
        }
    }
    return $keys
}

function Test-ModelRunning {
    try {
        $status = Invoke-RestMethod -Uri "http://127.0.0.1:$ModelPort/v1/models" -TimeoutSec 3
        return (@($status.data.id) -contains 'cst-qwen3-8b')
    }
    catch {
        return $false
    }
}

function Get-WebStatus {
    try {
        return Invoke-RestMethod -Uri "http://127.0.0.1:$WebPort/api/status" -TimeoutSec 3
    }
    catch {
        return $null
    }
}

function Invoke-ModelLauncher {
    param([string[]]$LauncherArgs)
    & (Join-Path $PSHOME 'powershell.exe') -NoProfile -ExecutionPolicy Bypass `
        -File $modelLauncher @LauncherArgs
    return $LASTEXITCODE
}

$consecutiveAbove = 0
$consecutiveFits = 0
$fitsTargetKey = $null
$lastSwitchAt = $null
$lastStartAttemptAt = $null
$webDownChecks = 0
$loggedExternal = $false
$loggedNotInstalled = $false

Write-WatcherLog 'DSAI model watcher started (auto-switch on).'
try {
    while ($true) {
        $webStatus = Get-WebStatus
        if ($null -eq $webStatus) {
            $webDownChecks++
            if ($webDownChecks -ge 3 -and -not $Once) {
                Write-WatcherLog 'Web chat unreachable for 3 checks; watcher exiting.'
                break
            }
        }
        else {
            $webDownChecks = 0
        }

        $freeGiB = Get-FreeRamGiB
        $state = Read-ModelState
        $installedKeys = @(Get-InstalledKeys)
        $modelRunning = Test-ModelRunning
        $manual = $state -and $state.manual
        $autoOff = ($env:DSAI_AUTO_SWITCH -eq '0') -or ($state -and $state.autoSwitch -eq $false)

        if ($null -ne $freeGiB -and -not $manual -and -not $autoOff) {
            if ($modelRunning) {
                $consecutiveFits = 0
                $fitsTargetKey = $null
                $managedProcess = $null
                if ($state -and $state.pid) {
                    $managedProcess = Get-Process -Id $state.pid -ErrorAction SilentlyContinue |
                        Where-Object { $_.ProcessName -eq 'llama-server' } |
                        Select-Object -First 1
                }
                if (-not $managedProcess -or -not $state.modelKey) {
                    # Started by another launcher: never kill a process
                    # this watcher does not own.
                    if (-not $loggedExternal) {
                        Write-WatcherLog 'Model is running but not watcher-managed; leaving it alone.'
                        $loggedExternal = $true
                    }
                }
                else {
                    $currentIndex = -1
                    for ($i = 0; $i -lt $catalog.Count; $i++) {
                        if ($catalog[$i].Key -eq $state.modelKey) { $currentIndex = $i }
                    }
                    if ($currentIndex -gt 0) {
                        $current = $catalog[$currentIndex]
                        $next = $catalog[$currentIndex - 1]
                        if ($installedKeys -notcontains $next.Key) {
                            if (-not $loggedNotInstalled) {
                                Write-WatcherLog "The $($next.Label) is not installed; nothing to step up to. Install it with: powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model $($next.Key)"
                                $loggedNotInstalled = $true
                            }
                        }
                        else {
                            # Stopping the current model hands its
                            # footprint back; credit that, then add
                            # headroom so the bigger model never
                            # starts right at the edge.
                            $threshold = [math]::Max(0,
                                $next.MinFreeRamGiB + $stepUpHeadroomGiB - $current.FileGiB)
                            $coolingDown = $lastSwitchAt -and
                                ((Get-Date) - $lastSwitchAt).TotalSeconds -lt $cooldownSeconds
                            if ($coolingDown -or $freeGiB -lt $threshold) {
                                $consecutiveAbove = 0
                            }
                            else {
                                $consecutiveAbove++
                                Write-WatcherLog "$freeGiB GiB free (step-up threshold $threshold GiB): $consecutiveAbove/$stepUpChecks checks."
                                $jobActive = $webStatus -and $webStatus.activeJob
                                if ($consecutiveAbove -ge $stepUpChecks -and $jobActive) {
                                    Write-WatcherLog 'Step-up deferred: a chat job is active.'
                                }
                                elseif ($consecutiveAbove -ge $stepUpChecks) {
                                    Write-WatcherLog "$freeGiB GiB RAM has stayed free; stepping up from $($current.Label) to $($next.Label). The chat page stays open."
                                    Merge-ModelState @{
                                        state = 'switching'
                                        message = "Stepping up to the $($next.Label) - $freeGiB GiB RAM free. The chat page stays open."
                                    }
                                    Stop-Process -Id $managedProcess.Id -ErrorAction SilentlyContinue
                                    $stopDeadline = (Get-Date).AddSeconds(30)
                                    while ((Get-Date) -lt $stopDeadline -and
                                        (Get-Process -Id $managedProcess.Id -ErrorAction SilentlyContinue)) {
                                        Start-Sleep -Milliseconds 500
                                    }
                                    $exitCode = Invoke-ModelLauncher -LauncherArgs @(
                                        '-Model', $next.Key, '-Backend', 'Auto', '-AutoSwitchManaged')
                                    $lastSwitchAt = Get-Date
                                    $consecutiveAbove = 0
                                    if ($exitCode -eq 0) {
                                        Merge-ModelState @{
                                            lastSwitchAt = (Get-Date).ToUniversalTime().ToString('o')
                                        }
                                        Write-WatcherLog "Stepped up to the $($next.Label)."
                                    }
                                    else {
                                        Write-WatcherLog "Step-up to $($next.Label) failed (exit $exitCode); restarting the $($current.Label)."
                                        $rollbackCode = Invoke-ModelLauncher -LauncherArgs @(
                                            '-Model', $current.Key, '-Backend', 'Auto', '-AutoSwitchManaged')
                                        if ($rollbackCode -ne 0) {
                                            Write-WatcherLog "Rollback to $($current.Label) also failed (exit $rollbackCode); will retry when RAM allows."
                                            Merge-ModelState @{
                                                state = 'not-running'
                                                message = 'The model switch failed and the previous model could not restart. DSAI will retry by itself when enough RAM is free.'
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            else {
                # Not running: start the largest installed model that
                # fits, once it has fitted on consecutive checks so a
                # momentary RAM spike does not cause a flap.
                $consecutiveAbove = 0
                $fitting = $null
                foreach ($entry in $catalog) {
                    if (($installedKeys -contains $entry.Key) -and
                        $freeGiB -ge $entry.MinFreeRamGiB) {
                        $fitting = $entry
                        break
                    }
                }
                if (-not $fitting) {
                    $consecutiveFits = 0
                    $fitsTargetKey = $null
                }
                else {
                    if ($fitsTargetKey -eq $fitting.Key) {
                        $consecutiveFits++
                    }
                    else {
                        $fitsTargetKey = $fitting.Key
                        $consecutiveFits = 1
                    }
                    $retryCooling = $lastStartAttemptAt -and
                        ((Get-Date) - $lastStartAttemptAt).TotalSeconds -lt $retryCooldownSeconds
                    if ($consecutiveFits -ge $startChecks -and -not $retryCooling) {
                        Write-WatcherLog "$freeGiB GiB free; starting the $($fitting.Label)."
                        $lastStartAttemptAt = Get-Date
                        $consecutiveFits = 0
                        $exitCode = Invoke-ModelLauncher -LauncherArgs @('-Model', 'Auto', '-Backend', 'Auto')
                        if ($exitCode -eq 0) {
                            Write-WatcherLog "Started the $($fitting.Label)."
                        }
                        else {
                            Write-WatcherLog "Model start failed (exit $exitCode); will retry in $($retryCooldownSeconds / 60) minutes if RAM still allows."
                        }
                    }
                }
            }
        }

        if ($Once) { break }
        Start-Sleep -Seconds $IntervalSeconds
    }
}
finally {
    if ($hasMutex) {
        try { $mutex.ReleaseMutex() } catch { }
    }
    $mutex.Dispose()
}
