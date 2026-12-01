$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$scriptPath = Join-Path $repoRoot "tools\new-task.ps1"
$taskId = [guid]::NewGuid().ToString("N")
$title = "Task Template Test $taskId"
$slug = "task-template-test-$taskId"
$filename = "$(Get-Date -Format 'yyyy-MM-dd')-$slug.md"
$taskPath = Join-Path (Join-Path $repoRoot "inbox") $filename

try {
    & $scriptPath -Title $title | Out-Null
    if (-not (Test-Path -LiteralPath $taskPath -PathType Leaf)) {
        throw "Task file was not created at the expected path."
    }

    $content = Get-Content -LiteralPath $taskPath -Raw -Encoding UTF8
    foreach ($section in @("**Steps / milestones:**", "**Dependencies / blockers:**", "**Validation:**", "**What stays online:**")) {
        if ($content -notmatch [regex]::Escape($section)) {
            throw "Task template is missing section: $section"
        }
    }

    if ($content -notmatch '(?m)^- \[ \] \[First step\]$' -or
        $content -notmatch '(?m)^- \[ \] \[None / prerequisite\]$' -or
        $content -notmatch '(?m)^- \[ \] \[How will the result be verified\?\]$') {
        throw "Task template is missing its step or validation checklist."
    }
}
finally {
    if (Test-Path -LiteralPath $taskPath -PathType Leaf) {
        Remove-Item -LiteralPath $taskPath -Force
    }
}

Write-Output "Multi-step task template checks passed."
