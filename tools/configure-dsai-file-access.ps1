[CmdletBinding()]
param(
    [string[]]$ApprovedRoots
)

$ErrorActionPreference = 'Stop'
$candidates = New-Object System.Collections.Generic.List[string]
foreach ($name in @('OneDrive', 'OneDriveCommercial', 'OneDriveConsumer')) {
    $value = [Environment]::GetEnvironmentVariable($name)
    if ($value) { $candidates.Add($value) }
}
foreach ($relative in @('Dropbox', 'OneDrive', 'iCloudDrive', 'iCloud Drive')) {
    $candidates.Add((Join-Path $env:USERPROFILE $relative))
}

$dropboxConfig = Join-Path $env:APPDATA 'Dropbox\info.json'
if (Test-Path -LiteralPath $dropboxConfig -PathType Leaf) {
    $config = Get-Content -LiteralPath $dropboxConfig -Raw | ConvertFrom-Json
    foreach ($property in @('personal', 'business')) {
        $entry = $config.PSObject.Properties[$property]
        if ($entry -and $entry.Value.path) {
            $candidates.Add([string]$entry.Value.path)
        }
    }
}

$detectedRoots = New-Object System.Collections.Generic.List[string]
$seen = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
foreach ($candidate in $candidates) {
    if ([string]::IsNullOrWhiteSpace($candidate)) { continue }
    try {
        $resolved = Resolve-Path -LiteralPath $candidate -ErrorAction Stop
        $item = Get-Item -LiteralPath $resolved.Path -ErrorAction Stop
        if ($item.PSIsContainer -and $seen.Add($item.FullName)) {
            $detectedRoots.Add($item.FullName)
        }
    }
    catch {
    }
}

if (!$detectedRoots.Count) {
    throw 'No standard sync folders were found. No file-access configuration was written.'
}

if (!$PSBoundParameters.ContainsKey('ApprovedRoots')) {
    Write-Output 'Detected sync folders (paths only):'
    for ($index = 0; $index -lt $detectedRoots.Count; $index++) {
        Write-Output "[$index] $($detectedRoots[$index])"
    }
    $selection = Read-Host 'Enter the numbers to approve, separated by commas; press Enter to cancel'
    if ([string]::IsNullOrWhiteSpace($selection)) {
        Write-Output 'No folders were approved. No configuration was written.'
        return
    }
    $ApprovedRoots = @()
    foreach ($value in $selection.Split(',')) {
        $index = -1
        if (-not [int]::TryParse($value.Trim(), [ref]$index) -or
            $index -lt 0 -or $index -ge $detectedRoots.Count) {
            throw "Invalid folder selection: $value"
        }
        $ApprovedRoots += $detectedRoots[$index]
    }
}

$approved = New-Object System.Collections.Generic.List[string]
foreach ($root in $ApprovedRoots) {
    $resolved = Resolve-Path -LiteralPath $root -ErrorAction Stop
    $item = Get-Item -LiteralPath $resolved.Path -ErrorAction Stop
    if (!$item.PSIsContainer) {
        throw "Approved path is not a directory: $root"
    }
    if (-not $seen.Contains($item.FullName)) {
        throw "Path is not a detected sync folder: $root"
    }
    if (-not $approved.Contains($item.FullName)) {
        $approved.Add($item.FullName)
    }
}
if (!$approved.Count) {
    throw 'No valid folders were approved. No configuration was written.'
}

$settingsDirectory = Join-Path $env:LOCALAPPDATA 'DSAI'
$settingsPath = Join-Path $settingsDirectory 'allowed-folders.json'
if (!(Test-Path -LiteralPath $settingsDirectory -PathType Container)) {
    New-Item -ItemType Directory -Path $settingsDirectory -Force | Out-Null
}

$existing = @()
if (Test-Path -LiteralPath $settingsPath -PathType Leaf) {
    $existingConfig = Get-Content -LiteralPath $settingsPath -Raw | ConvertFrom-Json
    if ($existingConfig.allowedRoots) {
        $existing = @($existingConfig.allowedRoots)
    }
}
$merged = New-Object System.Collections.Generic.List[string]
foreach ($root in @($existing) + @($approved)) {
    if ($root -is [string] -and !$merged.Contains($root)) {
        $merged.Add($root)
    }
}

$payload = [pscustomobject]@{
    version = 1
    allowedRoots = @($merged)
}
$temporaryPath = "$settingsPath.tmp"
$json = ConvertTo-Json -InputObject $payload -Depth 4
[System.IO.File]::WriteAllText(
    $temporaryPath,
    $json + [Environment]::NewLine,
    (New-Object System.Text.UTF8Encoding($false))
)
Move-Item -LiteralPath $temporaryPath -Destination $settingsPath -Force
Write-Output "Approved $($approved.Count) sync folder(s) for local DSAI file access."
