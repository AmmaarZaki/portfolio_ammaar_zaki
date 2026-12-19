# Exports the Public CV (cv/Ammaar_Zaki_CV_Public.docx, not in git) to web/public/Ammaar_Zaki_CV.pdf.
# Needs Microsoft Word on Windows. Close the .docx in Word first.
# Document properties (author, title, edit history) are left out of the PDF.
$ErrorActionPreference = 'Stop'
$root = Resolve-Path "$PSScriptRoot\..\.."
$source = [IO.Path]::GetFullPath((Join-Path $root 'cv\Ammaar_Zaki_CV_Public.docx'))  # a plain string: Word's COM calls can hang on PowerShell-wrapped ones
$target = [IO.Path]::GetFullPath((Join-Path $root 'web\public\Ammaar_Zaki_CV.pdf'))  # a plain string: Word's COM calls can hang on PowerShell-wrapped ones

$word = New-Object -ComObject Word.Application
$word.Visible = $false
$word.DisplayAlerts = 0  # no hidden prompts (e.g. document recovery) that would hang the script
try {
  $doc = $word.Documents.Open($source, $false, $true)  # read-only
  # Arguments: file, PDF, don't open, print quality, whole document, -, -, content only,
  # no document properties, no IRM, no bookmarks, tagged for screen readers, bitmap missing fonts, not PDF/A.
  $doc.ExportAsFixedFormat($target, 17, $false, 0, 0, 0, 0, 0, $false, $false, 0, $true, $true, $false)
  $doc.Close($false)
} finally {
  $word.Quit()
  [void][Runtime.InteropServices.Marshal]::ReleaseComObject($word)
}
Write-Output "Wrote $target"
