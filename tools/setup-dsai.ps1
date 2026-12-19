<#
.SYNOPSIS
    One-command DSAI Ultra setup for Windows: downloads everything it needs.
.DESCRIPTION
    Run this once from the DSAI folder:

        powershell -ExecutionPolicy Bypass -File .\tools\setup-dsai.ps1

    It fetches, into %USERPROFILE%\.continue\local-llm (the folder the
    launcher already searches):
      1. The latest llama.cpp Windows CPU release (llama-server.exe).
      2. The Qwen3 model (8B by default, ~5 GB; -Model 4b for the
         smaller/faster 4B, ~2.5 GB, better on modest hardware).
      3. With -WithVoice: whisper.cpp + the ggml-small.en model for
         offline voice dictation (~200 MB extra).
    Then it runs tools\install-dsai.ps1 to write the Continue config.

    Everything is idempotent: files already present with the right size
    are skipped, downloads resume where possible, and sizes (and SHA-256
    where the release provides one) are verified before anything is put
    in place. If a download fails, the manual fallback steps are printed
    and nothing half-installed is left behind.
.PARAMETER Model
    8b (default, best quality) or 4b (about half the size, noticeably
    faster on CPU-only machines, somewhat weaker reasoning/tool use).
.PARAMETER WithVoice
    Also download whisper.cpp and its model for voice dictation.
.PARAMETER Force
    Re-download even if files already exist.
.PARAMETER DryRun
    Print what would be downloaded and where, without downloading.
#>
[CmdletBinding()]
param(
    [ValidateSet('8b', '4b')]
    [string]$Model = '8b',
    [switch]$WithVoice,
    [switch]$Force,
    [switch]$DryRun,
    [string]$InstallDir = (Join-Path $env:USERPROFILE '.continue\local-llm')
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }
$ProgressPreference = 'SilentlyContinue'

$arch = if ($env:PROCESSOR_ARCHITECTURE -eq 'ARM64') { 'arm64' } else { 'x64' }
$modelsDir = Join-Path $InstallDir 'models'
$whisperDir = Join-Path $InstallDir 'whisper'

$modelChoices = @{
    '8b' = @{ File = 'Qwen3-8B-Q4_K_M.gguf'; Url = 'https://huggingface.co/Qwen/Qwen3-8B-GGUF/resolve/main/Qwen3-8B-Q4_K_M.gguf'; MinBytes = 4GB; Label = 'Qwen3-8B Q4_K_M (~5 GB)' }
    '4b' = @{ File = 'Qwen3-4B-Q4_K_M.gguf'; Url = 'https://huggingface.co/Qwen/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf'; MinBytes = 2GB; Label = 'Qwen3-4B Q4_K_M (~2.5 GB, faster, weaker)' }
}
$chosenModel = $modelChoices[$Model]

function Write-Step([string]$Text) { Write-Host $Text -ForegroundColor Cyan }
function Write-Ok([string]$Text) { Write-Host "[OK] $Text" -ForegroundColor Green }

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
    $existing = Get-ChildItem -LiteralPath $TargetDir -Recurse -File -Filter $ExeName -ErrorAction SilentlyContinue | Select-Object -First 1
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
    Write-Host "  2. Download $($chosenModel.Label) from $($chosenModel.Url)"
    Write-Host "     and save it as $(Join-Path $modelsDir $chosenModel.File)"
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
Write-Host "Model          : $($chosenModel.Label)"
Write-Host "Architecture   : $arch"
if ($WithVoice) { Write-Host 'Voice dictation: yes (whisper.cpp)' }
Write-Host ''

try {
    # 1. llama.cpp runtime (llama-server.exe + DLLs).
    Install-ZipTool -Repo 'ggml-org/llama.cpp' -NamePattern "^llama-.*-bin-win-cpu-$arch\.zip$" `
        -TargetDir $InstallDir -ExeName 'llama-server.exe' -Label 'llama.cpp'

    # 2. The model itself.
    Download-File -Url $chosenModel.Url -Destination (Join-Path $modelsDir $chosenModel.File) `
        -MinBytes $chosenModel.MinBytes -Label $chosenModel.Label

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
Write-Host 'Start the model : powershell -ExecutionPolicy Bypass -File .\tools\start-dsai.ps1'
Write-Host 'Start the chat  : powershell -ExecutionPolicy Bypass -File .\tools\start-dsai-web.ps1'
Write-Host 'Then open       : http://127.0.0.1:8765'
if ($Model -eq '4b') {
    Write-Host 'Note: you picked the 4B model. The launcher finds it automatically;'
    Write-Host '      it is faster on CPU and uses less RAM, with weaker reasoning.'
}
if ($WithVoice) {
    Write-Host 'Voice dictation : node .\tools\dsai-voice-cli.js <voice-note.wav> --project <project-folder>'
}
