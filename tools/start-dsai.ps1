# Finds the model and llama.cpp runtime by relative path. Backend Auto
# (the default) uses an NVIDIA CUDA build when one is installed and a
# CUDA device has enough free VRAM, and falls back to CPU otherwise.
# Vulkan stays disabled until inference is verified on this device.
[CmdletBinding()]
param(
    [string]$LlmRoot = '',
    [string]$ModelFile = 'Qwen3-8B-Q4_K_M.gguf',
    [string]$Alias = 'cst-qwen3-8b',
    [int]$Port = 8081,
    [ValidateSet('Auto', 'CUDA', 'CPU', 'Vulkan')]
    [string]$Backend = 'Auto',
    [int]$MinFreeGiB = 8,
    [int]$GpuReserveMiB = 1024,
    [int]$ContextSize = 8192,
    [int]$Threads = 0,
    [int]$ReadinessTimeoutSeconds = 180,
    [switch]$DryRun
)

$ErrorActionPreference = 'Stop'
if ($Backend -eq 'Vulkan') {
    throw 'Vulkan is disabled: Adreno inference timed out or returned corrupted text. No server was started.'
}

$repo = Split-Path -Parent $PSScriptRoot
$candidates = @()
if ($LlmRoot) { $candidates += $LlmRoot }
$candidates += (Join-Path $repo 'runtime')
$candidates += $repo
$candidates += (Join-Path $env:USERPROFILE '.continue\local-llm')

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
            $devices = @(Get-GpuDevices -Executable $serverFile.FullName)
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

$serverCandidates = @(Find-ServerCandidates -Roots $candidates -RequestedModel $ModelFile)
if ($serverCandidates.Count -eq 0) {
    # Zero-config: if the default model is absent but another GGUF model
    # is installed (e.g. the smaller/faster 4B from setup-dsai.ps1
    # -Model 4b), use it instead of failing. Prefer larger Qwen3 models.
    $installedModels = @()
    foreach ($candidateRoot in $candidates) {
        $modelsFolder = Join-Path $candidateRoot 'models'
        if (Test-Path -LiteralPath $modelsFolder -PathType Container) {
            $installedModels += @(Get-ChildItem -LiteralPath $modelsFolder -File -Filter '*.gguf' -ErrorAction SilentlyContinue)
        }
    }
    $preferred = $installedModels |
        Sort-Object @{ Expression = {
            if ($_.Name -match 'Qwen3-8B') { 0 }
            elseif ($_.Name -match 'Qwen3-4B') { 1 }
            elseif ($_.Name -match 'Qwen3') { 2 }
            else { 3 }
        } }, @{ Expression = { $_.Length }; Descending = $true } |
        Select-Object -First 1
    if ($preferred) {
        Write-Output "Model '$ModelFile' not installed; using installed model '$($preferred.Name)' instead."
        $ModelFile = $preferred.Name
        $serverCandidates = @(Find-ServerCandidates -Roots $candidates -RequestedModel $ModelFile)
    }
}
if ($serverCandidates.Count -eq 0) {
    Write-Host "Model '$ModelFile' or llama-server.exe not found in primary search paths." -ForegroundColor Yellow
    $linkScript = Join-Path $PSScriptRoot 'link-runtime.ps1'
    if (Test-Path -LiteralPath $linkScript) {
        Write-Host 'Attempting to link the installed local runtime...' -ForegroundColor Cyan
        if ($DryRun) {
            & $linkScript -DryRun
        }
        else {
            & $linkScript
        }
        $runtimeRoot = Join-Path $repo 'runtime'
        if (-not $DryRun) {
            $serverCandidates = @(Find-ServerCandidates -Roots @($runtimeRoot) -RequestedModel $ModelFile)
        }
    }
}
if ($serverCandidates.Count -eq 0) {
    throw "Model '$ModelFile' or llama-server.exe not found. Looked in: $($candidates -join '; ')"
}

Write-Output "Model: $($serverCandidates[0].Model)"
# Free-RAM gate scales with the model: the 8B wants ~8 GiB free, the
# smaller 4B runs happily with less. An explicit -MinFreeGiB wins.
if (-not $PSBoundParameters.ContainsKey('MinFreeGiB')) {
    $modelGiB = (Get-Item -LiteralPath $serverCandidates[0].Model).Length / 1GB
    $MinFreeGiB = [math]::Max(4, [math]::Min(8, [math]::Ceiling($modelGiB) + 3))
}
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

$portProbe = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $Port)
try {
    $portProbe.Start()
}
finally {
    $portProbe.Stop()
}

$os = Get-CimInstance Win32_OperatingSystem
$freeGiB = [math]::Round($os.FreePhysicalMemory / 1MB, 2)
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
# When the whole model fits in VRAM, system RAM only holds the KV
# cache and runtime, so the free-RAM gate can relax (an explicit
# -MinFreeGiB always wins).
$requiredGiB = $MinFreeGiB
if ($useGpu -and -not $PSBoundParameters.ContainsKey('MinFreeGiB') -and
    $selectedDevice.FreeMiB -ge ($modelMiB + $GpuReserveMiB)) {
    $requiredGiB = [math]::Min($MinFreeGiB, 4)
}
if ($freeGiB -lt $requiredGiB) {
    throw "$backendLabel startup requires $requiredGiB GiB free system RAM. Available: $freeGiB GiB."
}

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

if ($useGpu) {
    # Current builds size the offload to free VRAM themselves
    # (--gpu-layers auto, with --fit on by default). Older builds only
    # accept a number, so estimate layers from the share of the model
    # that fits after the reserve (Qwen3 4B/8B both have 36 layers).
    if ($serverHelp -match "'auto', or 'all'") {
        $gpuLayers = 'auto'
    }
    else {
        $usableMiB = [math]::Max(0, $selectedDevice.FreeMiB - $GpuReserveMiB)
        $gpuLayers = if ($usableMiB -ge $modelMiB) { '99' }
            else { [string][math]::Max(1, [math]::Floor(36 * $usableMiB / $modelMiB)) }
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
) + $cacheArgs + @(
    '--flash-attn', 'on', '--jinja', '--reasoning', 'off'
) + $deviceArgs + @('--offline', '--no-webui')
Write-Output "Selected backend: $backendLabel"
Write-Output "Free system RAM: $freeGiB GiB"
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

$deadline = [datetime]::UtcNow.AddSeconds($ReadinessTimeoutSeconds)
while ([datetime]::UtcNow -lt $deadline) {
    $process.Refresh()
    if ($process.HasExited) {
        throw "DSAI server exited with code $($process.ExitCode). See '$stderrLog'."
    }
    try {
        $response = Invoke-RestMethod -Uri "http://127.0.0.1:$Port/v1/models" -TimeoutSec 3
        if (@($response.data.id) -contains $Alias) {
            Write-Output "Verified DSAI server on 127.0.0.1:$Port."
            return
        }
    }
    catch {
    }
    Start-Sleep -Seconds 2
}

Write-Warning "DSAI server is still loading (PID $($process.Id)). Check '$stderrLog' for progress."
