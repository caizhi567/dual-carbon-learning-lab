param(
  [Parameter(Mandatory = $true)]
  [string]$RuntimeSource,
  [string]$TargetRoot = "D:\学习双碳"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$BuildRoot = Join-Path $ProjectRoot "standalone-dist"
$ExpectedTarget = [System.IO.Path]::GetFullPath("D:\学习双碳").TrimEnd("\")
$TargetRoot = [System.IO.Path]::GetFullPath($TargetRoot).TrimEnd("\")
$RuntimeSource = [System.IO.Path]::GetFullPath($RuntimeSource).TrimEnd("\")
$StageRoot = Join-Path (Split-Path -Parent $TargetRoot) "学习双碳.install-$([Guid]::NewGuid().ToString('N'))"

if (-not $TargetRoot.Equals($ExpectedTarget, [System.StringComparison]::OrdinalIgnoreCase)) {
  throw "安装目标必须是 D:\学习双碳。"
}
if (Test-Path -LiteralPath $TargetRoot) {
  throw "安装目标已存在：$TargetRoot。为避免覆盖数据，安装已停止。"
}

$requiredSources = @(
  (Join-Path $BuildRoot "index.html"),
  (Join-Path $BuildRoot "assets"),
  (Join-Path $BuildRoot "templates\enterprise-ghg-process-and-report-template.docx"),
  (Join-Path $BuildRoot "templates\enterprise-ghg-accounting-workbook.xlsx"),
  (Join-Path $BuildRoot "templates\enterprise-ghg-report-presentation.pptx"),
  (Join-Path $ProjectRoot "standalone\server.mjs"),
  (Join-Path $ProjectRoot "standalone\scripts\start.ps1"),
  (Join-Path $ProjectRoot "standalone\scripts\stop.ps1"),
  (Join-Path $ProjectRoot "standalone\scripts\install-shortcuts.ps1"),
  (Join-Path $ProjectRoot "standalone\独立版使用说明.txt"),
  (Join-Path $RuntimeSource "node.exe"),
  (Join-Path $RuntimeSource "LICENSE")
)
foreach ($required in $requiredSources) {
  if (-not (Test-Path -LiteralPath $required)) {
    throw "安装源文件缺失：$required"
  }
}

$targetCreatedByThisRun = $false
try {
  New-Item -ItemType Directory -Path $StageRoot | Out-Null
  New-Item -ItemType Directory -Path `
    (Join-Path $StageRoot "web"), `
    (Join-Path $StageRoot "runtime"), `
    (Join-Path $StageRoot "scripts"), `
    (Join-Path $StageRoot "logs"), `
    (Join-Path $StageRoot "data") | Out-Null

  Copy-Item -Path (Join-Path $BuildRoot "*") -Destination (Join-Path $StageRoot "web") -Recurse -Force
  Copy-Item -LiteralPath (Join-Path $ProjectRoot "standalone\server.mjs") -Destination (Join-Path $StageRoot "server.mjs")
  Copy-Item -LiteralPath (Join-Path $ProjectRoot "standalone\独立版使用说明.txt") -Destination (Join-Path $StageRoot "独立版使用说明.txt")
  Copy-Item -LiteralPath (Join-Path $ProjectRoot "standalone\scripts\start.ps1") -Destination (Join-Path $StageRoot "scripts\start.ps1")
  Copy-Item -LiteralPath (Join-Path $ProjectRoot "standalone\scripts\stop.ps1") -Destination (Join-Path $StageRoot "scripts\stop.ps1")
  Copy-Item -LiteralPath (Join-Path $ProjectRoot "standalone\scripts\install-shortcuts.ps1") -Destination (Join-Path $StageRoot "scripts\install-shortcuts.ps1")
  Copy-Item -LiteralPath (Join-Path $RuntimeSource "node.exe") -Destination (Join-Path $StageRoot "runtime\node.exe")
  Copy-Item -LiteralPath (Join-Path $RuntimeSource "LICENSE") -Destination (Join-Path $StageRoot "runtime\LICENSE")

  Move-Item -LiteralPath $StageRoot -Destination $TargetRoot
  $targetCreatedByThisRun = $true
  & (Join-Path $TargetRoot "scripts\install-shortcuts.ps1") -Root $TargetRoot
  Write-Output "INSTALLED=$TargetRoot"
} catch {
  $originalError = $_
  if (Test-Path -LiteralPath $StageRoot) {
    $resolvedStage = [System.IO.Path]::GetFullPath($StageRoot)
    $expectedStagePrefix = "$([System.IO.Path]::GetFullPath((Split-Path -Parent $TargetRoot)).TrimEnd('\'))\学习双碳.install-"
    if (-not $resolvedStage.StartsWith($expectedStagePrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
      throw "拒绝清理非预期安装暂存目录：$resolvedStage"
    }
    Remove-Item -LiteralPath $resolvedStage -Recurse -Force
  }
  if ($targetCreatedByThisRun -and (Test-Path -LiteralPath $TargetRoot)) {
    $resolvedTarget = [System.IO.Path]::GetFullPath($TargetRoot).TrimEnd("\")
    if (-not $resolvedTarget.Equals($ExpectedTarget, [System.StringComparison]::OrdinalIgnoreCase)) {
      throw "拒绝清理非预期安装目标：$resolvedTarget"
    }
    Remove-Item -LiteralPath $resolvedTarget -Recurse -Force
  }
  throw $originalError
}
