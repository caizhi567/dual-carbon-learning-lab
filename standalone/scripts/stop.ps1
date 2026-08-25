$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$NodePath = [System.IO.Path]::GetFullPath((Join-Path $Root "runtime\node.exe"))
$PidPath = Join-Path $Root "data\server.pid"
$LauncherLog = Join-Path $Root "logs\launcher.log"
$HealthUrl = "http://127.0.0.1:8792/health"
$Distribution = "dual-carbon-standalone-local-v1"

function Write-LauncherLog([string]$Message) {
  $line = "{0} {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
  try {
    $encoding = New-Object System.Text.UTF8Encoding($true)
    [System.IO.File]::AppendAllText($LauncherLog, "$line$([Environment]::NewLine)", $encoding)
  } catch {
    # Logging must never prevent a verified process from stopping.
  }
}

function Show-Error([string]$Message) {
  try {
    $shell = New-Object -ComObject WScript.Shell
    $null = $shell.Popup($Message, 0, "关闭学习双碳", 16)
  } catch {
    Write-LauncherLog "Unable to display error dialog: $($_.Exception.Message)"
  }
}

try {
  if (-not (Test-Path -LiteralPath $PidPath)) {
    Write-LauncherLog "No PID file; standalone service is already stopped."
    exit 0
  }

  $pidValue = (Get-Content -LiteralPath $PidPath -Raw).Trim()
  if ($pidValue -notmatch "^\d+$") {
    throw "服务 PID 文件无效，未结束任何进程。"
  }

  $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $pidValue" -ErrorAction SilentlyContinue
  if (-not $processInfo) {
    Remove-Item -LiteralPath $PidPath -Force
    Write-LauncherLog "Recorded process no longer exists."
    exit 0
  }

  $actualExecutable = [System.IO.Path]::GetFullPath($processInfo.ExecutablePath)
  if (-not $actualExecutable.Equals($NodePath, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "PID 对应的程序不是学习双碳运行环境，未结束任何进程。"
  }

  try {
    $health = Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 1
  } catch {
    $health = $null
  }
  if (-not $health -or $health.distribution -ne $Distribution -or "$($health.pid)" -ne "$pidValue") {
    throw "服务身份核验失败，未结束任何进程。"
  }

  Stop-Process -Id ([int]$pidValue) -Force
  Remove-Item -LiteralPath $PidPath -Force
  Write-LauncherLog "Stopped standalone service with PID $pidValue."
} catch {
  Write-LauncherLog "ERROR $($_.Exception.Message)"
  Show-Error $_.Exception.Message
  exit 1
}
