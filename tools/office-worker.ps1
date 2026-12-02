$ErrorActionPreference = 'Stop'
$utf8 = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8
[Console]::OutputEncoding = $utf8

function Send-Result {
    param([Parameter(Mandatory = $true)][object]$Value)
    [Console]::Out.WriteLine((ConvertTo-Json -InputObject $Value -Depth 20 -Compress))
    [Console]::Out.Flush()
}

function Release-ComObject {
    param([object]$Value)
    if ($null -ne $Value -and [Runtime.InteropServices.Marshal]::IsComObject($Value)) {
        [void][Runtime.InteropServices.Marshal]::FinalReleaseComObject($Value)
    }
}

$payload = $null
$application = $null
$workbook = $null
$worksheet = $null
$document = $null
$result = $null
$word = $false
$excel = $false

try {
    $payload = [Console]::In.ReadToEnd() | ConvertFrom-Json -ErrorAction Stop
    $action = [string]$payload.action
    $filePath = [string]$payload.path

    if ($action -in @('read_word_document', 'create_word_document', 'replace_word_document_text')) {
        $word = $true
        $application = New-Object -ComObject Word.Application
        $application.Visible = $false
        $application.DisplayAlerts = 0
        $application.AutomationSecurity = 3

        if ($action -eq 'create_word_document') {
            if (Test-Path -LiteralPath $filePath) { throw 'A file already exists at that path.' }
            $document = $application.Documents.Add()
            $document.Content.Text = [string]$payload.text
            $document.SaveAs2($filePath, 16)
            $result = @{ path = $filePath; created = $true }
        }
        else {
            $readOnly = $action -eq 'read_word_document'
            $document = $application.Documents.Open($filePath, $false, $readOnly, $false)
            if ($readOnly) {
                $text = [string]$document.Content.Text
                $maxChars = [int]$payload.maxChars
                $result = @{
                    path = $filePath
                    text = $text.Substring(0, [Math]::Min($text.Length, $maxChars))
                    truncated = ($text.Length -gt $maxChars)
                }
            }
            else {
                $document.Content.Text = [string]$payload.text
                $document.Save()
                $result = @{ path = $filePath; edited = $true }
            }
        }
    }
    elseif ($action -in @('read_excel_workbook', 'create_excel_workbook', 'edit_excel_workbook')) {
        $excel = $true
        $application = New-Object -ComObject Excel.Application
        $application.Visible = $false
        $application.DisplayAlerts = $false
        $application.EnableEvents = $false
        $application.AskToUpdateLinks = $false
        $application.AutomationSecurity = 3
        $application.Calculation = -4135

        if ($action -eq 'create_excel_workbook') {
            if (Test-Path -LiteralPath $filePath) { throw 'A file already exists at that path.' }
            $workbook = $application.Workbooks.Add()
            $worksheet = $workbook.Worksheets.Item(1)
            $worksheet.Name = [string]$payload.sheetName
            $rowIndex = 0
            foreach ($row in $payload.data) {
                $rowIndex++
                $columnIndex = 0
                foreach ($value in $row) {
                    $columnIndex++
                    $worksheet.Cells.Item($rowIndex, $columnIndex).Value2 = $value
                }
            }
            $workbook.SaveAs($filePath, 51)
            $result = @{ path = $filePath; created = $true; sheetName = [string]$payload.sheetName }
        }
        else {
            $readOnly = $action -eq 'read_excel_workbook'
            $workbook = $application.Workbooks.Open($filePath, 0, $readOnly)
            if ($null -ne $payload.sheetName) {
                $worksheet = $workbook.Worksheets.Item([string]$payload.sheetName)
            }
            else {
                $worksheet = $workbook.Worksheets.Item(1)
            }

            if ($readOnly) {
                $usedRange = $worksheet.UsedRange
                $rowCount = [Math]::Min([int]$payload.maxRows, [int]$usedRange.Rows.Count)
                $columnCount = [Math]::Min([int]$payload.maxColumns, [int]$usedRange.Columns.Count)
                $rows = New-Object System.Collections.Generic.List[object]
                for ($rowIndex = 1; $rowIndex -le $rowCount; $rowIndex++) {
                    $rowValues = New-Object System.Collections.Generic.List[object]
                    for ($columnIndex = 1; $columnIndex -le $columnCount; $columnIndex++) {
                        $cellText = [string]$usedRange.Cells.Item($rowIndex, $columnIndex).Text
                        $rowValues.Add($cellText)
                    }
                    $rows.Add(@($rowValues))
                }
                $result = @{
                    path = $filePath
                    sheetName = [string]$worksheet.Name
                    rows = @($rows)
                    truncated = ($usedRange.Rows.Count -gt $rowCount -or $usedRange.Columns.Count -gt $columnCount)
                }
            }
            else {
                $cellAddress = [string]$payload.startCell
                $startMatch = [regex]::Match($cellAddress, '^([A-Z]+)(\d+)$')
                if (!$startMatch.Success) { throw 'Invalid startCell address.' }
                $startColumn = 0
                foreach ($letter in $startMatch.Groups[1].Value.ToCharArray()) {
                    $startColumn = ($startColumn * 26) + ([int][char]$letter - [int][char]'A' + 1)
                }
                $startRow = [int]$startMatch.Groups[2].Value
                $rowOffset = 0
                foreach ($row in $payload.data) {
                    $columnOffset = 0
                    foreach ($value in $row) {
                        $worksheet.Cells.Item($startRow + $rowOffset, $startColumn + $columnOffset).Value2 = $value
                        $columnOffset++
                    }
                    $rowOffset++
                }
                $workbook.Save()
                $result = @{ path = $filePath; edited = $true; sheetName = [string]$worksheet.Name }
            }
        }
    }
    else {
        throw 'Unknown Office operation.'
    }

    Send-Result @{ ok = $true; value = $result }
}
catch {
    Send-Result @{ ok = $false; error = $_.Exception.Message }
    exit 1
}
finally {
    if ($null -ne $document) {
        try { $document.Close($false) } catch {}
        Release-ComObject $document
    }
    if ($null -ne $workbook) {
        try { $workbook.Close($false) } catch {}
        Release-ComObject $workbook
    }
    if ($null -ne $application) {
        try {
            if ($word) { $application.Quit($false) }
            elseif ($excel) { $application.Quit() }
        } catch {}
        Release-ComObject $application
    }
    if ($null -ne $worksheet) { Release-ComObject $worksheet }
    [GC]::Collect()
    [GC]::WaitForPendingFinalizers()
}
