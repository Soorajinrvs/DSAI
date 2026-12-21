# Train together: launch the DSAI-profile Chrome so DSAI's browser
# work happens in a visible window you can watch and share.
#
# Since Chrome 136, --remote-debugging-port is silently ignored on
# Chrome's default data directory (security change), so this uses a
# dedicated DSAI profile under %LOCALAPPDATA%\DSAI\ChromeProfile.
# Your main Chrome profile, logins, and tabs are never attached to
# or touched, and this window can run alongside your normal Chrome.
# Nothing is closed or killed. First run is a fresh profile;
# sign-in is optional.
[CmdletBinding()]
param(
    [int]$Port = 9222,
    [string]$Url = 'http://127.0.0.1:8765/'
)

$ErrorActionPreference = 'Stop'

$candidates = @(
    (Join-Path $env:ProgramFiles 'Google\Chrome\Application\chrome.exe'),
    (Join-Path ${env:ProgramFiles(x86)} 'Google\Chrome\Application\chrome.exe'),
    (Join-Path $env:LOCALAPPDATA 'Google\Chrome\Application\chrome.exe')
)
$chrome = $candidates | Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
if (-not $chrome) {
    Write-Host 'Chrome was not found in the usual places. Install Google Chrome, then run this again.'
    exit 1
}

$profileDir = Join-Path $env:LOCALAPPDATA 'DSAI\ChromeProfile'
New-Item -ItemType Directory -Force -Path $profileDir | Out-Null

Write-Host "Opening the DSAI Chrome profile (debugging on 127.0.0.1:$Port)..."
Write-Host 'Your main Chrome profile is untouched. Turn on "Use my Chrome" in the DSAI Browser panel, then ask DSAI again.'
& $chrome "--remote-debugging-port=$Port" "--user-data-dir=$profileDir" $Url
