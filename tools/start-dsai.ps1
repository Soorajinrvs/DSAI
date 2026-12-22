# Finds the model and llama.cpp runtime by relative path. Backend Auto
# (the default) uses an NVIDIA CUDA build when one is installed and a
# CUDA device has enough free VRAM, and falls back to CPU otherwise.
# Vulkan stays disabled until inference is verified on this device.
#
# Model Auto (the default) checks free RAM at click time and starts
# the largest installed model that fits right now, on the ladder
# Qwen3 0.6B -> 1.7B -> 4B -> 8B: the 8B needs 8 GiB free, the 4B
# 4 GiB, the 1.7B 2 GiB, the 0.6B 1 GiB (less when the model fits
# in VRAM). The small rungs are a keep-it-alive fallback —
# noticeably weaker, tool use may be shaky — so something always
# starts, even at ~3 GiB free where the 1.7B fits and the 4B does
# not. It never refuses to start while a smaller installed model
# fits, and tools\watch-dsai-model.ps1 steps up one rung at a time
# later if RAM frees up and stays free. -Model 8b/4b/1.7b/0.6b
# (or -ModelFile) is a
# manual choice and always wins; -NoAutoSwitch (or DSAI_AUTO_SWITCH=0)
# turns the whole behaviour off.
[CmdletBinding()]
param(
    [string]$LlmRoot = '',
    [ValidateSet('Auto', '8b', '4b', '1.7b', '0.6b')]
    [string]$Model = 'Auto',
    [string]$ModelFile = '',
    [string]$Alias = 'cst-qwen3-8b',
    [int]$Port = 8081,
    [ValidateSet('Auto', 'CUDA', 'CPU', 'Vulkan')]
    [string]$Backend = 'Auto',
    [int]$MinFreeGiB = 8,
    [int]$GpuReserveMiB = 1024,
    [int]$ContextSize = 8192,
    [int]$Threads = 0,
    [int]$ReadinessTimeoutSeconds = 180,
    [switch]$NoAutoSwitch,
    # Speculative decoding (draft model): on by default on GPU,
    # opt-in on CPU (measured slower there — see below).
    # -Speculative forces it on, -NoSpeculative / DSAI_SPECULATIVE=0 off.
    [switch]$Speculative,
    [switch]$NoSpeculative,
    # Internal: the background watcher passes this when it steps up,
    # so the forced model is recorded as auto-managed, not manual.
    [switch]$AutoSwitchManaged,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
if ($Backend -eq 'Vulkan') {
    throw 'Vulkan is disabled: Adreno inference timed out or returned corrupted text. No server was started.'
}

$minFreeOverride = if ($PSBoundParameters.ContainsKey('MinFreeGiB')) { $MinFreeGiB } else { $null }
$repo = Split-Path -Parent $PSScriptRoot
$candidates = @()
if ($LlmRoot) { $candidates += $LlmRoot }
$candidates += (Join-Path $repo 'runtime')
$candidates += $repo
$candidates += (Join-Path $env:USERPROFILE '.continue\local-llm')


# Model catalog, largest first. Gates are free system RAM at click
# time; when the whole model fits in free VRAM the gate relaxes
# because system RAM then only holds the KV cache and runtime.
# Mirrors tools/dsai-model-switch.js — keep the thresholds in sync.
$modelCatalog = @(
    [pscustomobject]@{ Key = '8b'; Label = 'Qwen3-8B'; File = 'Qwen3-8B-Q4_K_M.gguf'
        FileGiB = 4.7; MinFreeRamGiB = 8; GpuMinFreeRamGiB = 4; Layers = 36; Fallback = $false
        SetupCommand = 'powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model 8b' },
    [pscustomobject]@{ Key = '4b'; Label = 'Qwen3-4B'; File = 'Qwen3-4B-Q4_K_M.gguf'
        FileGiB = 2.5; MinFreeRamGiB = 4; GpuMinFreeRamGiB = 3; Layers = 36; Fallback = $false
        SetupCommand = 'powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model 4b' },
    [pscustomobject]@{ Key = '1.7b'; Label = 'Qwen3-1.7B'; File = 'Qwen3-1.7B-Q8_0.gguf'
        FileGiB = 1.7; MinFreeRamGiB = 2; GpuMinFreeRamGiB = 1.5; Layers = 28; Fallback = $true
        SetupCommand = 'powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model 1.7b' },
    [pscustomobject]@{ Key = '0.6b'; Label = 'Qwen3-0.6B'; File = 'Qwen3-0.6B-Q8_0.gguf'
        FileGiB = 0.6; MinFreeRamGiB = 1; GpuMinFreeRamGiB = 1; Layers = 28; Fallback = $true
        SetupCommand = 'powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model 0.6b' }
)

function Get-ModelStatePath {
    if ($env:DSAI_MODEL_STATE_FILE) { return $env:DSAI_MODEL_STATE_FILE }
    if ($env:LOCALAPPDATA) {
        return (Join-Path $env:LOCALAPPDATA 'DSAI\model-state.json')
    }
    return (Join-Path $repo 'private\model-state.json')
}

function Write-ModelState {
    param([Parameter(Mandatory = $true)][hashtable]$State)
    # The web chat reads this to show which model is running and why;
    # the watcher reads it to step up safely. Best-effort only: a
    # state-write failure must never stop the model starting.
    try {
        $State['version'] = 1
        $State['updatedAt'] = (Get-Date).ToUniversalTime().ToString('o')
        $statePath = Get-ModelStatePath
        $stateDir = Split-Path -Parent $statePath
        if (-not (Test-Path -LiteralPath $stateDir -PathType Container)) {
            New-Item -ItemType Directory -Path $stateDir -Force | Out-Null
        }
        $tempPath = "$statePath.tmp-$PID"
        $State | ConvertTo-Json | Set-Content -LiteralPath $tempPath -Encoding UTF8
        Move-Item -LiteralPath $tempPath -Destination $statePath -Force
    }
    catch {
    }
}

function Get-RequiredFreeRamGiB {
    param(
        [Parameter(Mandatory = $true)]$CatalogModel,
        [int]$FreeVramMiB = 0
    )
    if ($null -ne $minFreeOverride) { return $minFreeOverride }
    $modelMiB = $CatalogModel.FileGiB * 1024
    if ($FreeVramMiB -ge ($modelMiB + $GpuReserveMiB)) {
        return $CatalogModel.GpuMinFreeRamGiB
    }
    return $CatalogModel.MinFreeRamGiB
}

function Get-GpuDevices {
    param([Parameter(Mandatory = $true)][string]$Executable)

    $stdoutPath = [System.IO.Path]::GetTempFileName()
    $stderrPath = [System.IO.Path]::GetTempFileName()
    try {
        $probe = Start-Process -FilePath $Executable -ArgumentList '--list-devices' -Wait `
            -PassThru -NoNewWindow -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
        if ($probe.ExitCode -ne 0) {
            return @()
        }

        $output = [System.IO.File]::ReadAllText($stdoutPath)
        $deviceMatches = [regex]::Matches(
            $output,
            '(?m)^\s*((?:CUDA|Vulkan|ROCm|SYCL)\d+):\s+(.+?)\s+\((\d+)\s+MiB,\s*(\d+)\s+MiB free\)'
        )
        foreach ($match in $deviceMatches) {
            [pscustomobject]@{
                Id = $match.Groups[1].Value
                Kind = ($match.Groups[1].Value -replace '\d+$', '')
                Name = $match.Groups[2].Value
                TotalMiB = [int]$match.Groups[3].Value
                FreeMiB = [int]$match.Groups[4].Value
            }
        }
    }
    catch {
        return @()
    }
    finally {
        Remove-Item -LiteralPath $stdoutPath, $stderrPath -Force -ErrorAction SilentlyContinue
    }
}

function Get-ServerHelp {
    param([Parameter(Mandatory = $true)][string]$Executable)

    # Optional flags (prompt-prefix caching, --gpu-layers auto) are only
    # passed when this llama-server build actually supports them. Older
    # builds reject unknown flags and exit immediately, which used to
    # look like "DSAI will not open". If the probe fails for any reason,
    # return empty help and start with conservative arguments anyway.
    $stdoutPath = [System.IO.Path]::GetTempFileName()
    $stderrPath = [System.IO.Path]::GetTempFileName()
    try {
        $probe = Start-Process -FilePath $Executable -ArgumentList '--help' -Wait `
            -PassThru -NoNewWindow -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
        return [System.IO.File]::ReadAllText($stdoutPath) +
            [System.IO.File]::ReadAllText($stderrPath)
    }
    catch {
        return ''
    }
    finally {
        Remove-Item -LiteralPath $stdoutPath, $stderrPath -Force -ErrorAction SilentlyContinue
    }
}

$deviceProbeCache = @{}
function Find-ServerCandidates {
    param(
        [Parameter(Mandatory = $true)][string[]]$Roots,
        [Parameter(Mandatory = $true)][string]$RequestedModel
    )

    $found = New-Object System.Collections.Generic.List[object]
    $seen = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
    foreach ($candidateRoot in $Roots) {
        $candidateModel = Join-Path $candidateRoot (Join-Path 'models' $RequestedModel)
        if (!(Test-Path -LiteralPath $candidateModel -PathType Leaf)) {
            continue
        }

        $servers = @(Get-ChildItem -LiteralPath $candidateRoot -Recurse -File -Filter 'llama-server.exe' -ErrorAction SilentlyContinue |
            Where-Object { $_.FullName -notmatch '\\private\\' })
        foreach ($serverFile in $servers) {
            if (-not $seen.Add($serverFile.FullName)) {
                continue
            }
            if (-not $deviceProbeCache.ContainsKey($serverFile.FullName)) {
                $deviceProbeCache[$serverFile.FullName] = @(Get-GpuDevices -Executable $serverFile.FullName)
            }
            $devices = $deviceProbeCache[$serverFile.FullName]
            $kind = if (@($devices | Where-Object { $_.Kind -eq 'CUDA' }).Count -gt 0) { 'CUDA' }
                elseif ($devices.Count -gt 0) { 'Vulkan' } else { 'CPU' }
            $found.Add([pscustomobject]@{
                Root = $candidateRoot
                Model = $candidateModel
                Server = $serverFile.FullName
                Backend = $kind
                Devices = $devices
            })
        }
    }
    return $found.ToArray()
}

# Already running? Leave it alone — the background watcher owns any
# later step-up, and a manual restart is the user's call.
$existing = $null
try {
    $existing = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/v1/models" -TimeoutSec 3
}
catch {
}
if ($null -ne $existing) {
    if (@($existing.data.id) -contains $Alias) {
        Write-Output "DSAI is already running on port $Port."
        return
    }
    throw "Port $Port is used by another server. Nothing was stopped."
}

# Free RAM right now decides what can start. If the probe fails,
# treat RAM as unknown and keep the largest installed model rather
# than silently downgrading anyone.
$freeGiB = $null
try {
    $os = Get-CimInstance Win32_OperatingSystem -ErrorAction Stop
    $freeGiB = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
}
catch {
}
$freeGiBText = if ($null -eq $freeGiB) { 'unknown' } else { "$freeGiB" }

$autoSwitch = (-not $NoAutoSwitch) -and ($env:DSAI_AUTO_SWITCH -ne '0')
$manualKey = $null
$customModelFile = $null
if ($ModelFile) {
    $catalogMatch = $modelCatalog | Where-Object { $_.File -eq $ModelFile } | Select-Object -First 1
    if ($catalogMatch) { $manualKey = $catalogMatch.Key } else { $customModelFile = $ModelFile }
}
elseif ($Model -ne 'Auto') {
    $manualKey = $Model
}
elseif (-not $autoSwitch) {
    # Opted out: legacy behaviour, the 8B or nothing.
    $manualKey = '8b'
}
$isManual = ($null -ne $manualKey -or $null -ne $customModelFile) -and (-not $AutoSwitchManaged)

function Find-InstalledCatalogModels {
    $found = @{}
    foreach ($catalogModel in $modelCatalog) {
        $modelCandidates = @(Find-ServerCandidates -Roots $candidates -RequestedModel $catalogModel.File)
        if ($modelCandidates.Count -gt 0) {
            $found[$catalogModel.Key] = $modelCandidates
        }
    }
    return $found
}

$installedByKey = Find-InstalledCatalogModels
if ($installedByKey.Count -eq 0 -and -not $customModelFile) {
    Write-Host 'No DSAI model found in primary search paths.' -ForegroundColor Yellow
    $linkScript = Join-Path $PSScriptRoot 'link-runtime.ps1'
    if (Test-Path -LiteralPath $linkScript) {
        Write-Host 'Attempting to link the installed local runtime...' -ForegroundColor Cyan
        if ($DryRun) { & $linkScript -DryRun } else { & $linkScript }
        if (-not $DryRun) { $installedByKey = Find-InstalledCatalogModels }
    }
}
$installedKeys = @($modelCatalog | Where-Object { $installedByKey.ContainsKey($_.Key) } |
    ForEach-Object { $_.Key })

function Get-BestFreeVramMiB {
    param([string]$Key)
    if ($Backend -eq 'CPU' -or -not $installedByKey.ContainsKey($Key)) { return 0 }
    $best = 0
    foreach ($candidate in $installedByKey[$Key]) {
        foreach ($device in @($candidate.Devices | Where-Object { $_.Kind -eq 'CUDA' })) {
            if ($device.FreeMiB -gt $best) { $best = $device.FreeMiB }
        }
    }
    return $best
}

$chosen = $null
$selectionReason = $null
$selectionRequiredGiB = $null
$selectionFailure = $null
$desiredKey = $null

if ($customModelFile) {
    $customCandidates = @(Find-ServerCandidates -Roots $candidates -RequestedModel $customModelFile)
    if ($customCandidates.Count -eq 0) {
        $selectionFailure = "Model '$customModelFile' or llama-server.exe not found. Looked in: $($candidates -join '; ')"
    }
    else {
        $customGiB = (Get-Item -LiteralPath $customCandidates[0].Model).Length / 1GB
        $selectionRequiredGiB = if ($null -ne $minFreeOverride) { $minFreeOverride }
            else { [math]::Max(4, [math]::Min(8, [math]::Ceiling($customGiB) + 3)) }
        if ($null -ne $freeGiB -and $freeGiB -lt $selectionRequiredGiB) {
            $selectionFailure = "You asked for '$customModelFile', which needs $selectionRequiredGiB GiB free RAM; $freeGiB GiB is free. Close some apps, or start with -Model Auto."
        }
        else {
            $chosen = [pscustomobject]@{ Key = 'custom'; Label = $customModelFile; File = $customModelFile }
            $serverCandidates = $customCandidates
            $selectionReason = "Using '$customModelFile' because you asked for it (-ModelFile); $freeGiBText GiB RAM free."
        }
    }
}
elseif ($manualKey) {
    $desiredKey = $manualKey
    $manualModel = $modelCatalog | Where-Object { $_.Key -eq $manualKey } | Select-Object -First 1
    if (-not $installedByKey.ContainsKey($manualKey)) {
        $selectionFailure = "You asked for the $($manualModel.Label), but it is not installed. Install it beside any existing model with: $($manualModel.SetupCommand)"
    }
    else {
        $selectionRequiredGiB = Get-RequiredFreeRamGiB -CatalogModel $manualModel `
            -FreeVramMiB (Get-BestFreeVramMiB -Key $manualKey)
        if ($null -ne $freeGiB -and $freeGiB -lt $selectionRequiredGiB) {
            $selectionFailure = "You asked for the $($manualModel.Label), which needs $selectionRequiredGiB GiB free RAM; $freeGiB GiB is free. Close some apps, or start with -Model Auto to use a smaller installed model."
        }
        else {
            $chosen = $manualModel
            $serverCandidates = $installedByKey[$manualKey]
            $selectionReason = if ($AutoSwitchManaged) {
                "Stepping up to the $($manualModel.Label); $freeGiBText GiB RAM free."
            } else {
                "Using the $($manualModel.Label) because you asked for it (-Model $manualKey); $freeGiBText GiB RAM free."
            }
        }
    }
}
else {
    # Auto: largest installed model that fits the memory available
    # right now. Never hard-fail while a smaller installed model fits.
    foreach ($catalogModel in $modelCatalog) {
        if (-not $installedByKey.ContainsKey($catalogModel.Key)) { continue }
        $required = Get-RequiredFreeRamGiB -CatalogModel $catalogModel `
            -FreeVramMiB (Get-BestFreeVramMiB -Key $catalogModel.Key)
        if ($null -eq $freeGiB -or $freeGiB -ge $required) {
            $chosen = $catalogModel
            $serverCandidates = $installedByKey[$catalogModel.Key]
            $selectionRequiredGiB = $required
            break
        }
    }
    if (-not $chosen -and $installedKeys.Count -eq 0) {
        $otherModels = @()
        foreach ($candidateRoot in $candidates) {
            $modelsFolder = Join-Path $candidateRoot 'models'
            if (Test-Path -LiteralPath $modelsFolder -PathType Container) {
                $otherModels += @(Get-ChildItem -LiteralPath $modelsFolder -File -Filter '*.gguf' -ErrorAction SilentlyContinue)
            }
        }
        $preferredOther = $otherModels |
            Sort-Object @{ Expression = { $_.Length }; Descending = $true } |
            Select-Object -First 1
        if ($preferredOther) {
            $otherCandidates = @(Find-ServerCandidates -Roots $candidates -RequestedModel $preferredOther.Name)
            if ($otherCandidates.Count -gt 0) {
                $otherGiB = $preferredOther.Length / 1GB
                $otherRequired = if ($null -ne $minFreeOverride) { $minFreeOverride }
                    else { [math]::Max(4, [math]::Min(8, [math]::Ceiling($otherGiB) + 3)) }
                if ($null -eq $freeGiB -or $freeGiB -ge $otherRequired) {
                    $chosen = [pscustomobject]@{
                        Key = 'custom'; Label = $preferredOther.Name; File = $preferredOther.Name
                    }
                    $serverCandidates = $otherCandidates
                    $selectionRequiredGiB = $otherRequired
                    $selectionReason = "Using installed model '$($preferredOther.Name)'; $freeGiBText GiB RAM free. Auto-switching applies to the catalog ladder models (0.6B/1.7B/4B/8B)."
                    $autoSwitch = $false
                }
            }
        }
    }
    if ($chosen -and $chosen.Key -eq 'custom') {
        # Reason already set by the fallback above.
    }
    elseif ($chosen) {
        $skipped = @()
        foreach ($catalogModel in $modelCatalog) {
            if ($catalogModel.FileGiB -le $chosen.FileGiB) { continue }
            if ($installedByKey.ContainsKey($catalogModel.Key)) {
                $biggerRequired = Get-RequiredFreeRamGiB -CatalogModel $catalogModel `
                    -FreeVramMiB (Get-BestFreeVramMiB -Key $catalogModel.Key)
                $skipped += "the $($catalogModel.Label) needs $biggerRequired GiB free"
            }
            else {
                $skipped += "the $($catalogModel.Label) is not installed"
            }
        }
        $smallNote = if ($chosen.Fallback) {
            ' This is a small keep-it-alive model while RAM is tight - noticeably weaker, and tool use may be shaky.'
        } else { '' }
        $selectionReason = if ($null -eq $freeGiB) {
            "Could not read free RAM, so DSAI is starting the $($chosen.Label).$smallNote"
        } elseif ($skipped.Count -gt 0) {
            "$freeGiB GiB RAM free, so DSAI is starting the $($chosen.Label) for now ($($skipped -join '; ')).$smallNote It will step up automatically if more RAM frees up."
        } else {
            "$freeGiB GiB RAM free, so DSAI is starting the $($chosen.Label).$smallNote"
        }
    }
    else {
        # Nothing installed fits. If a smaller catalog model would fit
        # but is not installed, that one setup command is the fix.
        foreach ($catalogModel in $modelCatalog) {
            if ($installedByKey.ContainsKey($catalogModel.Key)) { continue }
            $required = Get-RequiredFreeRamGiB -CatalogModel $catalogModel -FreeVramMiB 0
            if ($null -ne $freeGiB -and $freeGiB -ge $required) {
                $desiredKey = $catalogModel.Key
                $selectionRequiredGiB = $required
                $selectionFailure = "$freeGiB GiB RAM free: the installed model needs more, but the $($catalogModel.Label) would fit. It is not installed yet - install it beside the existing model with: $($catalogModel.SetupCommand) Then run the shortcut again."
                break
            }
        }
        if (-not $selectionFailure) {
            if ($installedKeys.Count -eq 0) {
                $selectionFailure = "No DSAI model is installed yet. Install the full ladder so DSAI can always pick what fits: powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1 -Model All"
            }
            else {
                $smallest = $modelCatalog[$modelCatalog.Count - 1]
                $selectionRequiredGiB = Get-RequiredFreeRamGiB -CatalogModel $smallest -FreeVramMiB 0
                $selectionFailure = "Only $freeGiBText GiB RAM is free; even the smallest model ($($smallest.Label)) needs $selectionRequiredGiB GiB free. The chat page stays open and DSAI will start the model by itself when enough RAM frees up - closing some apps speeds that up."
            }
        }
    }
}

if ($selectionFailure) {
    if (-not $DryRun) {
        Write-ModelState @{
            state = 'not-running'; modelKey = $desiredKey; modelLabel = $null
            modelFile = $null; pid = $null; backend = $null
            freeRamGiB = $freeGiB; requiredGiB = $selectionRequiredGiB
            installedKeys = $installedKeys; autoSwitch = [bool]($autoSwitch -and -not $isManual)
            manual = [bool]$isManual; message = $selectionFailure
        }
    }
    throw $selectionFailure
}

$ModelFile = $chosen.File
Write-Output $selectionReason
Write-Output "Model: $($serverCandidates[0].Model)"

$portProbe = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try {
    $portProbe.Start()
}
finally {
    $portProbe.Stop()
}

$modelMiB = [math]::Ceiling((Get-Item -LiteralPath $serverCandidates[0].Model).Length / 1MB)
$selected = $null
$selectedDevice = $null
$useGpu = $false
if ($Backend -in @('Auto', 'CUDA')) {
    # Best CUDA device across every installed build: most free VRAM
    # wins. Below ~2 GiB free, partial offload is not worth the risk,
    # so Auto stays on CPU (Vulkan devices are never auto-selected:
    # inference on the tested Adreno device timed out / corrupted).
    $best = $null
    foreach ($candidate in $serverCandidates | Where-Object { $_.Backend -eq 'CUDA' }) {
        foreach ($device in @($candidate.Devices | Where-Object {
            $_.Kind -eq 'CUDA' -and $_.FreeMiB -ge 2048
        })) {
            if ($null -eq $best -or $device.FreeMiB -gt $best.Device.FreeMiB) {
                $best = [pscustomobject]@{ Candidate = $candidate; Device = $device }
            }
        }
    }
    if ($null -ne $best) {
        $selected = $best.Candidate
        $selectedDevice = $best.Device
        $useGpu = $true
    }
    elseif ($Backend -eq 'CUDA') {
        throw 'No usable NVIDIA CUDA device found (need a CUDA llama-server build and a device with at least 2048 MiB free). Run tools\setup-dsai.ps1 to install the CUDA build, or start with -Backend CPU.'
    }
    else {
        Write-Output 'No usable NVIDIA CUDA device found; using CPU.'
    }
}
if ($null -eq $selected) {
    $selected = $serverCandidates | Where-Object { $_.Backend -eq 'CPU' } | Select-Object -First 1
    if ($null -eq $selected) {
        # Only a GPU build is installed: it still runs on CPU with
        # --gpu-layers 0, which beats refusing to start at all.
        $selected = $serverCandidates[0]
        Write-Output "Only a $($selected.Backend) llama-server build is installed; running it on CPU (--gpu-layers 0)."
    }
}
$backendLabel = if ($useGpu) { 'CUDA' } else { 'CPU' }
# The free-RAM gate was already enforced during model selection,
# including the VRAM-fit relaxation and any explicit -MinFreeGiB.
$requiredGiB = $selectionRequiredGiB

# Thread count: physical cores are the sweet spot for CPU inference;
# hyperthreads mostly add contention. -Threads 0 (default) = auto.
if ($Threads -le 0) {
    try {
        $physicalCores = (Get-CimInstance Win32_Processor | Measure-Object -Property NumberOfCores -Sum).Sum
        $Threads = [math]::Max(4, [math]::Min(16, [int]$physicalCores))
    } catch {
        $Threads = 8
    }
}
Write-Output "Inference threads: $Threads"

# Prompt-prefix caching: reuse the slot KV cache for the stable
# system-prompt/lessons prefix instead of re-processing it every turn.
# --cache-reuse lets llama.cpp also salvage unchanged chunks after a
# mid-prompt change (e.g. new lessons) via KV shifting. Both flags are
# gated on the selected build's --help output (see Get-ServerHelp), so
# an older llama-server still starts instead of rejecting unknown flags.
$serverHelp = Get-ServerHelp -Executable $selected.Server
$cacheArgs = @()
if ($serverHelp -match '--cache-prompt') {
    $cacheArgs += '--cache-prompt'
}
if ($serverHelp -match '--cache-reuse') {
    $cacheArgs += @('--cache-reuse', '256')
}
if ($cacheArgs.Count -gt 0) {
    Write-Output "Prompt-prefix caching flags: $($cacheArgs -join ' ')"
}
else {
    Write-Output 'This llama-server build does not advertise prompt-prefix caching flags; starting without them.'
}

# Speculative decoding (roadmap 3): the 0.6B rung drafts tokens and
# the main model verifies them in one pass — identical output.
# Measured before defaulting (2026-12-22, slow CPU VM): 1.7B alone
# 6.16 tok/s vs 1.7B+0.6B draft 2.62 tok/s (34% acceptance, ratio
# too small); 8B alone 2.65 tok/s and 8B+0.6B draft crawled (draft
# and main contend for the same few CPU cores). So on CPU this is
# opt-in only (-Speculative or DSAI_SPECULATIVE=1) for many-core
# machines to try; on GPU, where the draft also offloads to VRAM,
# it defaults on. Only the 8B/4B mains get a draft either way.
# Gates: draft file installed beside the main model, free RAM beyond
# the main gate for the draft + its KV, build advertises the flags.
# Any gate failing starts plain — never a failed start.
$specArgs = @()
$speculativeWanted = -not $NoSpeculative -and $env:DSAI_SPECULATIVE -ne '0' -and
    ($useGpu -or $Speculative -or $env:DSAI_SPECULATIVE -eq '1')
if ($speculativeWanted -and $chosen.Key -in @('8b', '4b')) {
    $draftFile = Join-Path (Split-Path -Parent $selected.Model) 'Qwen3-0.6B-Q8_0.gguf'
    $draftHeadroomGiB = $requiredGiB + 1.5
    if ((Test-Path -LiteralPath $draftFile) -and
        ($useGpu -or $freeGiB -ge $draftHeadroomGiB) -and
        $serverHelp -match '--spec-draft-model|--model-draft') {
        if ($serverHelp -match '--spec-type') {
            $specArgs += @('--spec-type', 'draft-simple')
        }
        $draftFlag = if ($serverHelp -match '--spec-draft-model') { '--spec-draft-model' } else { '--model-draft' }
        $specArgs += @($draftFlag, ('"' + $draftFile + '"'))
        if ($serverHelp -match '--spec-draft-n-max') {
            $specArgs += @('--spec-draft-n-max', '3')
        }
        Write-Output "Speculative decoding: Qwen3-0.6B drafts for $($chosen.Label) (identical output, faster generation; -NoSpeculative to disable)."
    }
    elseif (Test-Path -LiteralPath $draftFile) {
        Write-Output 'Speculative decoding skipped: not enough free RAM headroom or this llama-server build does not advertise draft flags.'
    }
}

if ($useGpu) {
    # Current builds size the offload to free VRAM themselves
    # (--gpu-layers auto, with --fit on by default). Older builds only
    # accept a number, so estimate layers from the share of the model
    # that fits after the reserve (Qwen3 4B/8B have 36 layers, the
    # 1.7B/0.6B have 28; unknown custom models assume 36).
    if ($serverHelp -match "'auto', or 'all'") {
        $gpuLayers = 'auto'
    }
    else {
        $usableMiB = [math]::Max(0, $selectedDevice.FreeMiB - $GpuReserveMiB)
        $layerCount = if ($chosen.PSObject.Properties['Layers']) { $chosen.Layers } else { 36 }
        $gpuLayers = if ($usableMiB -ge $modelMiB) { '99' }
            else { [string][math]::Max(1, [math]::Floor($layerCount * $usableMiB / $modelMiB)) }
    }
    $deviceArgs = @('--device', $selectedDevice.Id, '--gpu-layers', $gpuLayers)
    Write-Output "GPU: $($selectedDevice.Name) ($($selectedDevice.FreeMiB) MiB free of $($selectedDevice.TotalMiB) MiB), gpu-layers: $gpuLayers"
}
else {
    $deviceArgs = @('--gpu-layers', '0')
}

$arguments = @(
    '-m', ('"' + $selected.Model + '"'), '--alias', $Alias,
    '--host', '127.0.0.1', '--port', "$Port",
    '--ctx-size', "$ContextSize", '--parallel', '1',
    '--threads', "$Threads", '--cache-type-k', 'q8_0', '--cache-type-v', 'q8_0'
) + $cacheArgs + $specArgs + @(
    '--flash-attn', 'on', '--jinja', '--reasoning', 'off'
) + $deviceArgs + @('--offline', '--no-webui')
Write-Output "Selected backend: $backendLabel"
Write-Output "Free system RAM: $freeGiBText GiB (gate: $requiredGiB GiB)"
Write-Output "Server: $($selected.Server)"
if ($DryRun) {
    Write-Output "DryRun: would start $($selected.Server) $($arguments -join ' ')"
    return
}

$logs = Join-Path $repo 'private\logs'
if (!(Test-Path -LiteralPath $logs -PathType Container)) {
    New-Item -ItemType Directory -Path $logs | Out-Null
}
$stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
$stdoutLog = Join-Path $logs "server-$stamp.out.log"
$stderrLog = Join-Path $logs "server-$stamp.err.log"
$process = Start-Process -FilePath $selected.Server -ArgumentList $arguments `
    -WorkingDirectory (Split-Path -Parent $selected.Server) -WindowStyle Hidden -PassThru `
    -RedirectStandardOutput $stdoutLog -RedirectStandardError $stderrLog
Write-Output "Started DSAI server, PID $($process.Id)."

function Write-RunningModelState {
    param([string]$StateName, [string]$Message)
    Write-ModelState @{
        state = $StateName; modelKey = $chosen.Key; modelLabel = $chosen.Label
        modelFile = $chosen.File; pid = $process.Id; backend = $backendLabel
        freeRamGiB = $freeGiB; requiredGiB = $requiredGiB
        installedKeys = $installedKeys; speculative = [bool]($specArgs.Count -gt 0); autoSwitch = [bool]($autoSwitch -and -not $isManual)
        manual = [bool]$isManual; message = $Message
    }
}
Write-RunningModelState -StateName 'starting' -Message $selectionReason

$deadline = [datetime]::UtcNow.AddSeconds($ReadinessTimeoutSeconds)
while ([datetime]::UtcNow -lt $deadline) {
    $process.Refresh()
    if ($process.HasExited) {
        $exitMessage = "DSAI server exited with code $($process.ExitCode). See '$stderrLog'."
        Write-RunningModelState -StateName 'failed' -Message $exitMessage
        throw $exitMessage
    }
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/v1/models" -TimeoutSec 3
        if (@($response.data.id) -contains $Alias) {
            Write-RunningModelState -StateName 'running' -Message $selectionReason
            Write-Output "Verified DSAI server on 127.0.0.1:$Port."
            return
        }
    }
    catch {
    }
    Start-Sleep -Seconds 2
}

Write-RunningModelState -StateName 'starting' -Message "The $($chosen.Label) is still loading."
Write-Warning "DSAI server is still loading (PID $($process.Id)). Check '$stderrLog' for progress."
