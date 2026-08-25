$ErrorActionPreference = "Stop"

$Root = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$NodePath = Join-Path $Root "runtime\node.exe"
$ServerPath = Join-Path $Root "server.mjs"
$WebPath = Join-Path $Root "web\index.html"
$DataPath = Join-Path $Root "data"
$LogsPath = Join-Path $Root "logs"
$PidPath = Join-Path $DataPath "server.pid"
$LauncherLog = Join-Path $LogsPath "launcher.log"
$OutputLog = Join-Path $LogsPath "server-output.log"
$ErrorLog = Join-Path $LogsPath "server-error.log"
$HealthUrl = "http://127.0.0.1:8792/health"
$SiteUrl = "http://127.0.0.1:8792/"
$Distribution = "dual-carbon-standalone-local-v1"

function Write-LauncherLog([string]$Message) {
  $line = "{0} {1}" -f (Get-Date -Format "yyyy-MM-dd HH:mm:ss"), $Message
  try {
    $encoding = New-Object System.Text.UTF8Encoding($true)
    [System.IO.File]::AppendAllText($LauncherLog, "$line$([Environment]::NewLine)", $encoding)
  } catch {
    # Logging must never prevent the local site from starting.
  }
}

function Show-Error([string]$Message) {
  try {
    $shell = New-Object -ComObject WScript.Shell
    $null = $shell.Popup($Message, 0, "学习双碳", 16)
  } catch {
    Write-LauncherLog "Unable to display error dialog: $($_.Exception.Message)"
  }
}

function Get-StandaloneHealth {
  try {
    return Invoke-RestMethod -Uri $HealthUrl -TimeoutSec 1
  } catch {
    return $null
  }
}

function Test-LocalPort {
  $client = New-Object System.Net.Sockets.TcpClient
  try {
    $attempt = $client.BeginConnect("127.0.0.1", 8792, $null, $null)
    if (-not $attempt.AsyncWaitHandle.WaitOne(500)) { return $false }
    $client.EndConnect($attempt)
    return $client.Connected
  } catch {
    return $false
  } finally {
    $client.Close()
  }
}

function Test-StandaloneProcess([int]$ProcessId) {
  $processInfo = Get-CimInstance Win32_Process -Filter "ProcessId = $ProcessId" -ErrorAction SilentlyContinue
  if (-not $processInfo -or -not $processInfo.ExecutablePath) { return $false }
  $actualExecutable = [System.IO.Path]::GetFullPath($processInfo.ExecutablePath)
  $expectedExecutable = [System.IO.Path]::GetFullPath($NodePath)
  return $actualExecutable.Equals($expectedExecutable, [System.StringComparison]::OrdinalIgnoreCase)
}

function Save-VerifiedPid($Health) {
  if (-not $Health -or $Health.distribution -ne $Distribution -or "$($Health.pid)" -notmatch "^\d+$") {
    return $false
  }
  $healthPid = [int]$Health.pid
  if (-not (Test-StandaloneProcess $healthPid)) { return $false }
  Set-Content -LiteralPath $PidPath -Value $healthPid -Encoding ASCII
  return $true
}

function Open-LearningSite {
  $chromeCandidates = @(
    @(
      (Join-Path $env:ProgramFiles "Google\Chrome\Application\chrome.exe"),
      (Join-Path ${env:ProgramFiles(x86)} "Google\Chrome\Application\chrome.exe"),
      (Join-Path $env:LOCALAPPDATA "Google\Chrome\Application\chrome.exe")
    ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) }
  )

  if ($chromeCandidates.Count -gt 0) {
    Start-Process -FilePath $chromeCandidates[0] -ArgumentList @("--new-tab", $SiteUrl)
  } else {
    Start-Process $SiteUrl
  }
}

try {
  New-Item -ItemType Directory -Path $DataPath, $LogsPath -Force | Out-Null

  foreach ($required in @($NodePath, $ServerPath, $WebPath)) {
    if (-not (Test-Path -LiteralPath $required)) {
      throw "独立版文件缺失：$required"
    }
  }

  $health = Get-StandaloneHealth
  if ($health -and $health.distribution -eq $Distribution) {
    if (-not (Save-VerifiedPid $health)) {
      throw "检测到服务响应，但进程身份核验失败。"
    }
    Write-LauncherLog "Existing standalone service is healthy."
    Open-LearningSite
    exit 0
  }

  if ($health -or (Test-LocalPort)) {
    throw "8792 端口已被其他程序占用，请关闭占用程序后重试。"
  }

  if (Test-Path -LiteralPath $PidPath) {
    Remove-Item -LiteralPath $PidPath -Force
  }

  $process = Start-Process -FilePath $NodePath `
    -ArgumentList @($ServerPath) `
    -WorkingDirectory $Root `
    -WindowStyle Hidden `
    -RedirectStandardOutput $OutputLog `
    -RedirectStandardError $ErrorLog `
    -PassThru
  Write-LauncherLog "Started standalone service with PID $($process.Id)."

  for ($attempt = 0; $attempt -lt 40; $attempt++) {
    Start-Sleep -Milliseconds 250
    $health = Get-StandaloneHealth
    if (Save-VerifiedPid $health) {
      if ([int]$health.pid -ne $process.Id -and -not $process.HasExited) {
        Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
        Write-LauncherLog "Concurrent launcher kept verified PID $($health.pid) and stopped PID $($process.Id)."
      }
      Open-LearningSite
      exit 0
    }
    if ($process.HasExited) { break }
  }

  if (-not $process.HasExited) {
    Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue
  }
  Remove-Item -LiteralPath $PidPath -Force -ErrorAction SilentlyContinue
  throw "学习双碳服务启动失败，请查看 logs\server-error.log。"
} catch {
  Write-LauncherLog "ERROR $($_.Exception.Message)"
  Show-Error $_.Exception.Message
  exit 1
}
