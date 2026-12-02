$ErrorActionPreference = 'Stop'
$launcher = Join-Path $PSScriptRoot 'start-dsai-web.ps1'
if (!(Test-Path -LiteralPath $launcher -PathType Leaf)) {
    throw "DSAI web launcher not found: $launcher"
}

$desktop = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktop 'DSAI Ultra Chat.lnk'
$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = Join-Path $PSHOME 'powershell.exe'
$shortcut.Arguments = '-NoProfile -ExecutionPolicy Bypass -File "' + $launcher + '"'
$shortcut.WorkingDirectory = Split-Path -Parent $PSScriptRoot
$shortcut.Description = 'Start the local DSAI Ultra chat without opening VS Code.'
$shortcut.Save()

Write-Output "Created desktop shortcut: $shortcutPath"
