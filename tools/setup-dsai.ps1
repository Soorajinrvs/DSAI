<#
.SYNOPSIS
    One-command DSAI Ultra setup for Windows: downloads everything it needs.
.DESCRIPTION
    Run this once from the DSAI folder:

        powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1

    It fetches, into %USERPROFILE%\.continue\local-llm (the folder the
    launcher already searches):
      1. The latest llama.cpp Windows CPU release (llama-server.exe),
         plus the NVIDIA CUDA build (with its CUDA runtime DLLs, in a
         cuda subfolder) when a suitable NVIDIA GPU is detected.
      2. The Qwen3 model, picked for this PC by default (-Model Auto):
         the 8B (~5 GB, best quality) when RAM/VRAM can carry it, the
         smaller/faster 4B (~2.5 GB) on modest hardware. Force any
         rung of the ladder (8b/4b/1.7b/0.6b), install the top two
         with -Model Both, or the whole ladder with -Model All so
         runtime auto-switching can always start something.
      3. With -WithVoice: whisper.cpp + the ggml-small.en model for
         offline voice dictation (~200 MB extra).
    Then it runs tools\install-dsai.ps1 to write the Continue config.

    Everything is idempotent: files already present with the right size
    are skipped, downloads resume where possible, and sizes (and SHA-256
    where the release provides one) are verified before anything is put
    in place. If a download fails, the manual fallback steps are printed
    and nothing half-installed is left behind.
.PARAMETER Backend
    Auto (default: install the CUDA build too when an NVIDIA GPU with
    at least 4 GiB VRAM is detected), CPU (never download CUDA), or
    CUDA (download the CUDA build even if no GPU is detected yet, e.g.
    before installing the driver). The CPU build is always installed
    as the safe fallback; a failed CUDA download only warns.
.PARAMETER Model
    Auto (default: reads total RAM, physical cores, and NVIDIA VRAM and
    picks the 8B when the hardware can carry it, the 4B when it cannot;
    an already-installed model is kept rather than downloading another),
    8b (best quality), 4b (about half the size, noticeably faster on
    CPU-only machines, somewhat weaker reasoning/tool use), 1.7b or
    0.6b (the small keep-it-alive rungs: noticeably weaker and tool
    use may be shaky, but they start at 2 GiB / 1 GiB free RAM),
    Both (install the 8B and 4B side by side, ~7.5 GB total), or All
    (the whole ladder 8B+4B+1.7B+0.6B side by side, ~10 GB total, so
    runtime auto-switching can always pick the model that fits free
    RAM — something starts even at ~3 GiB free — and step up later
    without downloading anything at click time).
.PARAMETER WithVoice
    Also download whisper.cpp and its model for voice dictation.
.PARAMETER Force
    Re-download even if files already exist.
.PARAMETER DryRun
    Print what would be downloaded and where, without downloading.
#>
[CmdletBinding()]
param(
    [ValidateSet('Auto', 'CPU', 'CUDA')]
    [string]$Backend = 'Auto',
    [ValidateSet('Auto', '8b', '4b', '1.7b', '0.6b', 'Both', 'All')]
    [string]$Model = 'Auto',
    [switch]$WithVoice,
    [switch]$Force,
    [switch]$DryRun,
    [string]$InstallDir = (Join-Path $env:USERPROFILE '.continue\local-llm')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }
$ProgressPreference = 'SilentlyContinue'

# Node.js runs the chat page and tools. Check FIRST, before any
# multi-GB download, so a clean PC fails in seconds with clear
# instructions instead of after gigabytes (v681).
if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) {
    Write-Host 'Node.js is not installed yet, and DSAI needs it for the chat page.' -ForegroundColor Yellow
    Write-Host 'Install the free LTS version one of these ways, then re-run setup:'
    Write-Host '  winget install OpenJS.NodeJS.LTS'
    Write-Host '  or download it from https://nodejs.org (LTS button)'
    Write-Host 'Nothing has been downloaded yet, so no time or data was wasted.'
    exit 1
}

$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
$modelsDir = Join-Path $InstallDir 'models'
$whisperDir = Join-Path $InstallDir 'whisper'
$cudaDir = Join-Path $InstallDir 'cuda'

$modelChoices = @{
    '8b' = @{ File = 'Qwen3-8B-Q4_K_M.gguf'; Url = 'https://huggingface.co/Qwen/Qwen3-8B-GGUF/resolve/main/Qwen3-8B-Q4_K_M.gguf'; MinBytes = 4GB; Label = 'Qwen3-8B Q4_K_M (~5 GB)' }
    '4b' = @{ File = 'Qwen3-4B-Q4_K_M.gguf'; Url = 'https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf'; MinBytes = 2GB; Label = 'Qwen3-4B Q4_K_M (~2.5 GB, faster, weaker)' }
    # The official Qwen GGUF repos publish only Q8_0 for the small
    # rungs; at these sizes Q8_0 is still small and keeps quality up.
    '1.7b' = @{ File = 'Qwen3-1.7B-Q8_0.gguf'; Url = 'https://huggingface.co/Qwen/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q8_0.gguf'; MinBytes = 1500MB; Label = 'Qwen3-1.7B Q8_0 (~1.8 GB, small keep-it-alive rung)' }
    '0.6b' = @{ File = 'Qwen3-0.6B-Q8_0.gguf'; Url = 'https://huggingface.co/Qwen/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q8_0.gguf'; MinBytes = 500MB; Label = 'Qwen3-0.6B Q8_0 (~0.6 GB, smallest keep-it-alive rung)' }
}

function Write-Step([string]$Text) { Write-Host $Text -ForegroundColor Cyan }
function Write-Ok([string]$Text) { Write-Host "[OK] $Text" -ForegroundColor Green }

function Get-NvidiaGpu {
    # nvidia-smi ships with the NVIDIA driver. No nvidia-smi usually
    # means no usable NVIDIA driver, so CUDA would not run anyway.
    $smiCommand = Get-Command nvidia-smi.exe -ErrorAction SilentlyContinue
    $smiPath = if ($smiCommand) { $smiCommand.Source }
        else { Join-Path $env:SystemRoot 'System32\nvidia-smi.exe' }
    if (-not (Test-Path -LiteralPath $smiPath -PathType Leaf)) { return $null }
    try {
        $lines = & $smiPath --query-gpu=name,memory.total,driver_version --format=csv,noheader,nounits 2>$null
        $best = $null
        foreach ($line in @($lines)) {
            $parts = @($line -split ',' | ForEach-Object { $_.Trim() })
            if ($parts.Count -ge 2 -and $parts[1] -match '^\d+$') {
                $gpu = [pscustomobject]@{
                    Name = $parts[0]
                    VramMiB = [int]$parts[1]
                    Driver = if ($parts.Count -ge 3) { $parts[2] } else { '' }
                }
                if ($null -eq $best -or $gpu.VramMiB -gt $best.VramMiB) { $best = $gpu }
            }
        }
        return $best
    } catch {
        return $null
    }
}

function Get-HardwareProfile {
    # Total RAM and physical cores via CIM; either may come back 0 on
    # locked-down machines, which the selection treats as "unknown"
    # rather than "tiny" so a probe failure never downgrades anyone.
    $ramGiB = 0.0
    $cores = 0
    try {
        $computer = Get-CimInstance Win32_ComputerSystem -ErrorAction Stop
        if ($computer.TotalPhysicalMemory) {
            $ramGiB = [math]::Round($computer.TotalPhysicalMemory / 1GB, 1)
        }
    } catch { }
    try {
        $processors = @(Get-CimInstance Win32_Processor -ErrorAction Stop)
        $cores = [int](($processors | Measure-Object -Property NumberOfCores -Sum).Sum)
    } catch { }
    return [pscustomobject]@{ RamGiB = $ramGiB; Cores = $cores }
}

function Select-DsaiModel {
    # Pure decision, kept separate from the probes so the thresholds
    # are readable in one place. Returns the model key plus the
    # one-line reason setup prints, so the choice is never a mystery.
    param(
        [double]$RamGiB,
        [int]$Cores,
        [int]$VramMiB,
        [string]$InstalledModel
    )
    if ($InstalledModel) {
        return [pscustomobject]@{ Key = $InstalledModel
            Reason = "the $InstalledModel model is already installed, so setup keeps it instead of downloading another" }
    }
    if ($VramMiB -ge 6144) {
        return [pscustomobject]@{ Key = '8b'
            Reason = "your GPU has $VramMiB MiB VRAM, enough to run the 8B mostly on the GPU" }
    }
    if ($RamGiB -gt 0 -and $RamGiB -lt 12) {
        return [pscustomobject]@{ Key = '4b'
            Reason = "this PC has $RamGiB GiB RAM; the 8B plus Windows and your apps would swap, so the 4B will feel faster" }
    }
    if ($VramMiB -lt 4096 -and $Cores -gt 0 -and $Cores -lt 4) {
        return [pscustomobject]@{ Key = '4b'
            Reason = "this PC has $Cores physical cores and no usable GPU offload; the 4B answers much faster on few cores" }
    }
    if ($RamGiB -le 0) {
        return [pscustomobject]@{ Key = '8b'
            Reason = "setup could not read this PC's RAM, so it kept the previous 8B default (use -Model 4b if replies feel slow)" }
    }
    return [pscustomobject]@{ Key = '8b'
        Reason = "this PC has $RamGiB GiB RAM and $Cores physical cores, enough for the 8B" }
}

function Get-InstalledModelKey {
    # A complete model file already in the models folder wins under
    # Auto: re-running setup must never trigger a second multi-GB
    # download just because the hardware verdict changed.
    foreach ($key in @('8b', '4b', '1.7b', '0.6b')) {
        $path = Join-Path $modelsDir $modelChoices[$key].File
        if ((Test-Path -LiteralPath $path -PathType Leaf) -and
            (Get-Item -LiteralPath $path).Length -ge $modelChoices[$key].MinBytes) {
            return $key
        }
    }
    return $null
}

function Get-GitHubAsset {
    param([string]$Repo, [string]$NamePattern)
    # Version-numbered releases sometimes carry no files; scan recent
    # releases and take the first asset that matches.
    $headers = @{ 'User-Agent' = 'DSAI-Ultra-setup'; 'Accept' = 'application/vnd.github+json' }
    $releases = Invoke-RestMethod -Uri "https://api.github.com/repos/$Repo/releases?per_page=10" -Headers $headers -TimeoutSec 60
    foreach ($release in $releases) {
        foreach ($asset in @($release.assets)) {
            if ($asset.name -match $NamePattern) {
                $sha = $null
                if ($asset.PSObject.Properties['digest'] -and $asset.digest -match '^sha256:(.+)$') { $sha = $Matches[1] }
                return [pscustomobject]@{
                    Name = $asset.name
                    Url = $asset.browser_download_url
                    Size = [int64]$asset.size
                    Sha256 = $sha
                    Tag = $release.tag_name
                }
            }
        }
    }
    throw "No asset matching '$NamePattern' found in recent $Repo releases."
}

function Test-ExistingFile {
    param([string]$Path, [int64]$ExpectedSize, [int64]$MinBytes)
    if ($Force -or -not (Test-Path -LiteralPath $Path -PathType Leaf)) { return $false }
    $length = (Get-Item -LiteralPath $Path).Length
    if ($ExpectedSize -gt 0) { return ($length -eq $ExpectedSize) }
    return ($length -ge $MinBytes)
}

function Download-File {
    param(
        [string]$Url,
        [string]$Destination,
        [int64]$ExpectedSize = 0,
        [int64]$MinBytes = 0,
        [string]$Sha256 = $null,
        [string]$Label = ''
    )
    if (Test-ExistingFile -Path $Destination -ExpectedSize $ExpectedSize -MinBytes $MinBytes) {
        Write-Ok "$Label already present: $Destination (skipping download)"
        return
    }
    if ($DryRun) {
        Write-Host "[DRY-RUN] Would download $Label from $Url to $Destination" -ForegroundColor Yellow
        return
    }
    $destDir = Split-Path -Parent $Destination
    if (-not (Test-Path -LiteralPath $destDir)) { New-Item -ItemType Directory -Force -Path $destDir | Out-Null }
    $part = "$Destination.part"
    # A previous run may have finished downloading but died before the
    # move. Adopt a complete .part instead of resuming into a 416.
    if (Test-Path -LiteralPath $part -PathType Leaf) {
        $partLength = (Get-Item -LiteralPath $part).Length
        $partComplete = ($ExpectedSize -gt 0 -and $partLength -eq $ExpectedSize) -or
            ($ExpectedSize -eq 0 -and $MinBytes -gt 0 -and $partLength -ge $MinBytes)
        if ($partComplete) {
            if ($Sha256) {
                $partHash = (Get-FileHash -LiteralPath $part -Algorithm SHA256).Hash.ToLowerInvariant()
                $partComplete = ($partHash -eq $Sha256.ToLowerInvariant())
            }
            if ($partComplete) {
                Move-Item -LiteralPath $part -Destination $Destination -Force
                Write-Ok "$Label already downloaded: $Destination"
                return
            }
        }
    }
    $sizeText = if ($ExpectedSize -gt 0) { " ($([math]::Round($ExpectedSize / 1MB)) MB)" } else { '' }
    Write-Step "Downloading $Label$sizeText ..."
    Write-Host "  $Url"
    $curl = Get-Command curl.exe -ErrorAction SilentlyContinue
    if ($curl) {
        # curl ships with Windows 10/11: progress bar + resume support.
        & $curl.Source -L --fail --retry 3 -C - -o $part $Url
        if ($LASTEXITCODE -ne 0) { throw "Download failed (curl exit $LASTEXITCODE): $Url" }
    } else {
        Invoke-WebRequest -Uri $Url -OutFile $part -TimeoutSec 0 -UseBasicParsing
    }
    $downloaded = (Get-Item -LiteralPath $part).Length
    if ($ExpectedSize -gt 0 -and $downloaded -ne $ExpectedSize) {
        throw "Downloaded $Label is $downloaded bytes, expected $ExpectedSize. The partial file was kept at $part; re-run setup to resume."
    }
    if ($MinBytes -gt 0 -and $downloaded -lt $MinBytes) {
        throw "Downloaded $Label is only $downloaded bytes (expected at least $MinBytes). The partial file was kept at $part; re-run setup to resume."
    }
    if ($Sha256) {
        $actual = (Get-FileHash -LiteralPath $part -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($actual -ne $Sha256.ToLowerInvariant()) {
            throw "SHA-256 mismatch for $Label (got $actual). The file was kept at $part for inspection and NOT installed."
        }
        Write-Ok "$Label SHA-256 verified."
    }
    Move-Item -LiteralPath $part -Destination $Destination -Force
    Write-Ok "$Label installed: $Destination"
}

function Install-ZipTool {
    param(
        [string]$Repo,
        [string]$NamePattern,
        [string]$TargetDir,
        [string]$ExeName,
        [string]$Label
    )
    # ExeName is the marker file that proves the tool is installed;
    # for the CUDA runtime zip that is a DLL, not an exe.
    $existing = Get-ChildItem -LiteralPath $TargetDir -Recurse -File -Filter $ExeName -ErrorAction SilentlyContinue |
        Where-Object { $_.DirectoryName -eq $TargetDir.TrimEnd('\') } | Select-Object -First 1
    if ($existing -and -not $Force) {
        Write-Ok "$Label already present: $($existing.FullName) (skipping download)"
        return
    }
    $asset = Get-GitHubAsset -Repo $Repo -NamePattern $NamePattern
    Write-Host "$Label release: $($asset.Tag) / $($asset.Name)"
    $zipPath = Join-Path ([IO.Path]::GetTempPath()) $asset.Name
    Download-File -Url $asset.Url -Destination $zipPath -ExpectedSize $asset.Size -Sha256 $asset.Sha256 -Label $Label
    if ($DryRun) { return }
    $extractDir = Join-Path ([IO.Path]::GetTempPath()) ("dsai-setup-" + [IO.Path]::GetFileNameWithoutExtension($asset.Name))
    if (Test-Path -LiteralPath $extractDir) { Remove-Item -LiteralPath $extractDir -Recurse -Force }
    Expand-Archive -LiteralPath $zipPath -DestinationPath $extractDir -Force
    $exe = Get-ChildItem -LiteralPath $extractDir -Recurse -File -Filter $ExeName | Select-Object -First 1
    if (-not $exe) { throw "$Label archive did not contain $ExeName; nothing was installed from it." }
    # Copy from the marker file's folder so DLLs beside it come too.
    if (-not (Test-Path -LiteralPath $TargetDir)) { New-Item -ItemType Directory -Force -Path $TargetDir | Out-Null }
    Copy-Item -Path (Join-Path $exe.DirectoryName '*') -Destination $TargetDir -Recurse -Force
    Remove-Item -LiteralPath $extractDir -Recurse -Force -ErrorAction SilentlyContinue
    Write-Ok "$Label installed into $TargetDir"
}

function Show-ManualFallback {
    Write-Host ''
    Write-Host 'Setup did not finish. Manual fallback (same result, by hand):' -ForegroundColor Yellow
    Write-Host "  1. Download the Windows CPU zip from https://github.com/ggml-org/llama.cpp/releases"
    Write-Host "     (llama-...-bin-win-cpu-$arch.zip) and extract it into $InstallDir"
    Write-Host "     NVIDIA GPU? Also extract llama-...-bin-win-cuda-12.4-x64.zip and"
    Write-Host "     cudart-llama-bin-win-cuda-12.4-x64.zip into $cudaDir for GPU speed."
    Write-Host "  2. Download $($chosenModel.Label) from $($chosenModel.Url)"
    Write-Host "     and save it as $(Join-Path $modelsDir $chosenModel.File)"
    if ($resolvedModel -eq 'Both' -or $resolvedModel -eq 'All') {
        foreach ($extraKey in $modelKeysToInstall | Select-Object -Skip 1) {
            Write-Host "     Also download $($modelChoices[$extraKey].Label) from $($modelChoices[$extraKey].Url)"
            Write-Host "     and save it as $(Join-Path $modelsDir $modelChoices[$extraKey].File)"
        }
    }
    if ($WithVoice) {
        Write-Host '  3. For voice: whisper-bin-x64.zip from https://github.com/ggml-org/whisper.cpp/releases'
        Write-Host "     extracted into $whisperDir, plus ggml-small.en-q5_1.bin from"
        Write-Host '     https://huggingface.co/ggerganov/whisper.cpp in the same folder.'
    }
    Write-Host '  Then run: powershell -ExecutionPolicy Bypass -File .\tools\install-dsai.ps1'
    Write-Host '  Re-running this setup script is safe: finished downloads are skipped.'
}

Write-Host '=== DSAI Ultra one-command setup ===' -ForegroundColor Cyan
Write-Host "Install folder : $InstallDir"
$gpu = Get-NvidiaGpu
$hardware = Get-HardwareProfile
if ($Model -eq 'Auto') {
    $selection = Select-DsaiModel -RamGiB $hardware.RamGiB -Cores $hardware.Cores `
        -VramMiB $(if ($gpu) { $gpu.VramMiB } else { 0 }) `
        -InstalledModel (Get-InstalledModelKey)
    $resolvedModel = $selection.Key
    $modelReason = "auto: $($selection.Reason)"
} elseif ($Model -eq 'Both') {
    $resolvedModel = 'Both'
    $modelReason = 'you asked for -Model Both, so auto-switching never needs a download at click time'
} elseif ($Model -eq 'All') {
    $resolvedModel = 'All'
    $modelReason = 'you asked for -Model All, the whole ladder, so something always starts and auto-switching never needs a download at click time'
} else {
    $resolvedModel = $Model
    $modelReason = "you asked for -Model $Model"
}
$modelKeysToInstall = if ($resolvedModel -eq 'Both') { @('8b', '4b') }
    elseif ($resolvedModel -eq 'All') { @('8b', '4b', '1.7b', '0.6b') }
    else { @($resolvedModel) }
$chosenModel = $modelChoices[$modelKeysToInstall[0]]
$modelLabel = if ($resolvedModel -eq 'Both') {
    'Qwen3-8B Q4_K_M + Qwen3-4B Q4_K_M (~7.5 GB total)'
} elseif ($resolvedModel -eq 'All') {
    'Qwen3-8B + 4B + 1.7B + 0.6B, the whole ladder (~10 GB total)'
} else { $chosenModel.Label }
Write-Host "Model          : $modelLabel ($modelReason)"
Write-Host "Hardware       : $($hardware.RamGiB) GiB RAM, $($hardware.Cores) physical cores$(if ($gpu) { ", $($gpu.Name) $($gpu.VramMiB) MiB VRAM" })"
Write-Host "Architecture   : $arch"
$wantCuda = $false
if ($Backend -eq 'CPU') {
    Write-Host 'Backend        : CPU only (-Backend CPU)'
} elseif ($arch -ne 'x64') {
    Write-Host "Backend        : CPU only (llama.cpp CUDA builds are x64; this PC is $arch)"
} elseif ($Backend -eq 'CUDA') {
    $wantCuda = $true
    Write-Host 'Backend        : CPU + CUDA (-Backend CUDA)'
} elseif ($gpu -and $gpu.VramMiB -ge 4096) {
    $wantCuda = $true
    Write-Host "Backend        : CPU + CUDA (detected $($gpu.Name), $($gpu.VramMiB) MiB VRAM, driver $($gpu.Driver))"
} elseif ($gpu) {
    Write-Host "Backend        : CPU only (detected $($gpu.Name) with $($gpu.VramMiB) MiB VRAM; CUDA needs at least 4096 MiB to be worthwhile)"
} else {
    Write-Host 'Backend        : CPU only (no NVIDIA GPU detected via nvidia-smi)'
}
if ($WithVoice) { Write-Host 'Voice dictation: yes (whisper.cpp)' }
Write-Host ''

try {
    # 1. llama.cpp runtime (llama-server.exe + DLLs).
    Install-ZipTool -Repo 'ggml-org/llama.cpp' -NamePattern "^llama-.*-bin-win-cpu-$arch\.zip$" `
        -TargetDir $InstallDir -ExeName 'llama-server.exe' -Label 'llama.cpp (CPU)'

    # 1b. NVIDIA CUDA build + runtime DLLs into a cuda subfolder, so
    # the CPU build stays untouched as the fallback. CUDA 12.4 is the
    # widest-compatibility build (older drivers than CUDA 13 needs).
    # Best-effort: any failure warns and setup continues on CPU.
    $cudaInstalled = $false
    if ($wantCuda) {
        try {
            Install-ZipTool -Repo 'ggml-org/llama.cpp' -NamePattern '^llama-.*-bin-win-cuda-12\.4-x64\.zip$' `
                -TargetDir $cudaDir -ExeName 'llama-server.exe' -Label 'llama.cpp (CUDA)'
            Install-ZipTool -Repo 'ggml-org/llama.cpp' -NamePattern '^cudart-llama-bin-win-cuda-12\.4-x64\.zip$' `
                -TargetDir $cudaDir -ExeName 'cudart64_12.dll' -Label 'CUDA runtime DLLs'
            $cudaInstalled = (-not $DryRun)
        } catch {
            Write-Host "[WARN] CUDA build not installed ($($_.Exception.Message))." -ForegroundColor Yellow
            Write-Host '       DSAI will run on CPU. Re-run setup to retry the CUDA download.' -ForegroundColor Yellow
        }
    }

    # 2. The model itself (every ladder rung side by side with
    # -Model All, the top two with -Model Both; an explicit
    # -Model 8b/4b/1.7b/0.6b likewise installs beside any existing
    # model instead of replacing it).
    foreach ($modelKey in $modelKeysToInstall) {
        $modelToInstall = $modelChoices[$modelKey]
        Download-File -Url $modelToInstall.Url -Destination (Join-Path $modelsDir $modelToInstall.File) `
            -MinBytes $modelToInstall.MinBytes -Label $modelToInstall.Label
    }

    # 3. Optional voice dictation (whisper.cpp + model).
    if ($WithVoice) {
        if ($arch -ne 'x64') {
            Write-Host '[WARN] whisper.cpp publishes x64 Windows builds only; skipping voice on ARM64.' -ForegroundColor Yellow
        } else {
            Install-ZipTool -Repo 'ggml-org/whisper.cpp' -NamePattern '^whisper-bin-x64\.zip$' `
                -TargetDir $whisperDir -ExeName 'whisper-cli.exe' -Label 'whisper.cpp'
            Download-File -Url 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-small.en-q5_1.bin' `
                -Destination (Join-Path $whisperDir 'ggml-small.en-q5_1.bin') -MinBytes 100MB `
                -Label 'whisper model ggml-small.en-q5_1 (~190 MB)'
        }
    }
} catch {
    Write-Host "[ERROR] $($_.Exception.Message)" -ForegroundColor Red
    Show-ManualFallback
    exit 1
}

# 4. Continue config, projects folder, rules (existing installer).
if ($DryRun) {
    Write-Host '[DRY-RUN] Would run tools\install-dsai.ps1 -DryRun' -ForegroundColor Yellow
    & (Join-Path $PSScriptRoot 'install-dsai.ps1') -DryRun
} else {
    & (Join-Path $PSScriptRoot 'install-dsai.ps1')
}

Write-Host ''
Write-Host '=== DSAI Ultra is set up ===' -ForegroundColor Green
if ($cudaInstalled) {
    Write-Host 'GPU             : CUDA build installed; the launcher uses it automatically'
    Write-Host '                  (force CPU any time with start-dsai.ps1 -Backend CPU).'
}
Write-Host 'Start DSAI      : powershell -ExecutionPolicy Bypass -File .\tools\start-dsai-web.ps1'
Write-Host '                  (opens the chat page first, model loads behind it)'
Write-Host 'Desktop shortcut: powershell -ExecutionPolicy Bypass -File .\tools\install-dsai-web-shortcut.ps1'
if ($resolvedModel -eq '4b') {
    Write-Host 'Note: the 4B model is installed. The launcher finds it automatically;'
    Write-Host '      it is faster on CPU and uses less RAM, with weaker reasoning.'
    Write-Host '      Want the bigger brain later? Re-run setup with -Model 8b.'
}
if ($resolvedModel -eq 'All') {
    Write-Host 'Models          : the whole ladder (8B + 4B + 1.7B + 0.6B) installed'
    Write-Host '                  side by side. At click time DSAI starts the largest'
    Write-Host '                  model that fits free RAM (8B needs 8 GiB free, 4B'
    Write-Host '                  4 GiB, 1.7B 2 GiB, 0.6B 1 GiB), so something always'
    Write-Host '                  starts, and it steps up one rung at a time by itself'
    Write-Host '                  when more RAM frees up and stays free. The small'
    Write-Host '                  rungs are a keep-it-alive fallback: noticeably weaker,'
    Write-Host '                  tool use may be shaky, until the step-up lands.'
} elseif ($resolvedModel -eq 'Both') {
    Write-Host 'Models          : 8B + 4B installed side by side. At click time DSAI'
    Write-Host '                  starts the largest model that fits free RAM (8B needs'
    Write-Host '                  8 GiB free, 4B needs 4 GiB) and steps up by itself'
    Write-Host '                  when more RAM frees up and stays free. Add the small'
    Write-Host '                  rungs too (-Model All) so something starts even at'
    Write-Host '                  ~3 GiB free RAM.'
} else {
    Write-Host 'Auto-switching  : DSAI checks free RAM at click time and starts the'
    Write-Host '                  largest installed model that fits. Install the whole'
    Write-Host '                  ladder (-Model All) so something always starts and it'
    Write-Host '                  can step up without downloading anything.'
}
if ($resolvedModel -eq '1.7b' -or $resolvedModel -eq '0.6b') {
    Write-Host 'Note: that is a small keep-it-alive rung - noticeably weaker, tool'
    Write-Host '      use may be shaky. It starts on very little free RAM; install'
    Write-Host '      the whole ladder (-Model All) and DSAI steps up by itself'
    Write-Host '      when more RAM frees up.'
}
if ($WithVoice) {
    Write-Host 'Voice dictation : node .\tools\dsai-voice-cli.js <voice-note.wav> --project <project-folder>'
}
