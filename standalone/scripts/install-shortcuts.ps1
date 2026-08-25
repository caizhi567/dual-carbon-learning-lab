param(
  [string]$Root = (Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path))
)

$ErrorActionPreference = "Stop"
$Root = [System.IO.Path]::GetFullPath($Root)
$Desktop = [Environment]::GetFolderPath("Desktop")
$PowerShell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$StartScript = Join-Path $Root "scripts\start.ps1"
$StopScript = Join-Path $Root "scripts\stop.ps1"
$Shell = New-Object -ComObject WScript.Shell

$chromeCandidates = @(
  @(
    (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
    (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"),
    (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe")
  ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
)

$startShortcut = $Shell.CreateShortcut((Join-Path $Desktop "学习双碳.lnk"))
$startShortcut.TargetPath = $PowerShell
$startShortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$StartScript`""
$startShortcut.WorkingDirectory = $Root
$startShortcut.Description = "启动学习双碳本机网页"
$startShortcut.IconLocation = if ($chromeCandidates.Count -gt 0) { "$($chromeCandidates[0]),0" } else { "$env:SystemRoot\System32\shell32.dll,220" }
$startShortcut.Save()

$stopShortcut = $Shell.CreateShortcut((Join-Path $Desktop "关闭学习双碳.lnk"))
$stopShortcut.TargetPath = $PowerShell
$stopShortcut.Arguments = "-NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File `"$StopScript`""
$stopShortcut.WorkingDirectory = $Root
$stopShortcut.Description = "关闭学习双碳本机网页服务"
$stopShortcut.IconLocation = "$env:SystemRoot\System32\shell32.dll,27"
$stopShortcut.Save()

Write-Output (Join-Path $Desktop "学习双碳.lnk")
Write-Output (Join-Path $Desktop "关闭学习双碳.lnk")
