$ErrorActionPreference = 'Stop'
$root = Join-Path ([IO.Path]::GetTempPath()) ([guid]::NewGuid().ToString())
try {
    $null = New-Item -Type Directory -Path "$root\private", "$root\tools"
    Copy-Item "$PSScriptRoot\..\tools\expense-log.ps1" "$root\tools"
    Set-Content "$root\private\TRACKER-RULES.md" 'Supplies: $50'
    $date = Get-Date -Format yyyy-MM-dd
    Set-Content "$root\private\LIVE-SNAPSHOT.csv" @('Date,Category,Merchant,Amount,Notes', "$date,Supplies,Example Store,-12,Sample")
    $output = & "$root\tools\expense-log.ps1" -Action leftovers 6>&1 | Out-String
    if ($output -notmatch 'Supplies: cap 50[.,]00 \| spent 12[.,]00 \| remaining 38[.,]00') {
        throw "Unexpected summary: $output"
    }
} finally {
    if (Test-Path $root) { Remove-Item -LiteralPath $root -Recurse -Force }
}
