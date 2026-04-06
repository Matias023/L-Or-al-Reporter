$ErrorActionPreference = "Stop"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir  = Join-Path $ProjectRoot "backend"
$FrontendDir = Join-Path $ProjectRoot "frontend"

$ApiPort = 3001
$FrontendPortPrimary = 5173
$FrontendPortFallback = 5174

$ApiHealth = "http://localhost:$ApiPort/api/health"
$FrontendUrlPrimary = "http://localhost:$FrontendPortPrimary"
$FrontendUrlFallback = "http://localhost:$FrontendPortFallback"

function Write-Step($msg) {
  Write-Host "`n=== $msg ===" -ForegroundColor Cyan
}

function Find-ComposeFile {
  $candidates = @(
    (Join-Path $ProjectRoot "docker-compose.yml"),
    (Join-Path $ProjectRoot "docker-compose.yaml"),
    (Join-Path $ProjectRoot "compose.yml"),
    (Join-Path $ProjectRoot "compose.yaml"),
    (Join-Path $BackendDir  "docker-compose.yml"),
    (Join-Path $BackendDir  "docker-compose.yaml"),
    (Join-Path $BackendDir  "compose.yml"),
    (Join-Path $BackendDir  "compose.yaml")
  )
  foreach ($p in $candidates) { if (Test-Path $p) { return $p } }
  return $null
}

function Assert-DockerRunning {
  try { docker info | Out-Null } catch {
    Write-Host "Docker NO está corriendo. Abre Docker Desktop y espera 'Engine running'." -ForegroundColor Red
    throw "Docker not running"
  }
}

function Get-ListenerPid([int]$Port) {
  $line = (netstat -ano | findstr (":" + $Port) | findstr "LISTENING" | Select-Object -First 1)
  if (!$line) { return $null }
  $parts = ($line -split "\s+") | Where-Object { $_ -ne "" }
  if ($parts.Count -lt 5) { return $null }
  return $parts[-1]
}

function Check-Port([int]$Port) {
  $pid = Get-ListenerPid -Port $Port
  if ($pid) {
    try { $p = Get-Process -Id $pid -ErrorAction Stop; Write-Host ("Puerto {0} ocupado por PID {1} ({2})." -f $Port,$pid,$p.ProcessName) -ForegroundColor Yellow }
    catch { Write-Host ("Puerto {0} ocupado por PID {1}." -f $Port,$pid) -ForegroundColor Yellow }
    return $true
  }
  return $false
}

function Wait-HttpOk($Url, [int]$Seconds) {
  $deadline = (Get-Date).AddSeconds($Seconds)
  while ((Get-Date) -lt $deadline) {
    try { $r = Invoke-RestMethod -Uri $Url -TimeoutSec 2; if ($r) { return $true } } catch {}
    Start-Sleep -Seconds 1
  }
  return $false
}

Write-Host "`nEHS Launcher (Docker + Backend + Frontend)`n" -ForegroundColor Green

Write-Step "1) Validaciones"
if (!(Test-Path $BackendDir)) { throw "No existe carpeta backend en $ProjectRoot" }
if (!(Test-Path $FrontendDir)) { throw "No existe carpeta frontend en $ProjectRoot" }

Assert-DockerRunning

$composeFile = Find-ComposeFile
if (!$composeFile) { throw "No encontré docker-compose.yml ni en raíz ni en backend." }
$composeDir = Split-Path -Parent $composeFile
Write-Host ("Compose: {0}" -f $composeFile) -ForegroundColor Gray

Write-Host "Chequeo de puertos (info):" -ForegroundColor Gray
$null = Check-Port -Port $ApiPort
$null = Check-Port -Port $FrontendPortPrimary
$null = Check-Port -Port $FrontendPortFallback

Write-Step "2) Levantar DB (Docker)"
Set-Location $composeDir
docker compose up -d | Out-Null

Write-Step "3) Backend"
Set-Location $BackendDir
if (!(Test-Path (Join-Path $BackendDir "node_modules"))) { npm install | Out-Null }
Start-Process powershell -ArgumentList "-NoExit","-Command",("cd `"{0}`"; npm run dev" -f $BackendDir) | Out-Null

Write-Host "Esperando API..." -ForegroundColor Gray
$apiOk = Wait-HttpOk -Url $ApiHealth -Seconds 45
if (!$apiOk) {
  Write-Host "No respondió /api/health en 45s. Revisa la ventana del backend." -ForegroundColor Red
  exit 1
}

Write-Step "4) Frontend"
Set-Location $FrontendDir
if (!(Test-Path (Join-Path $FrontendDir "node_modules"))) { npm install | Out-Null }
Start-Process powershell -ArgumentList "-NoExit","-Command",("cd `"{0}`"; npm run dev" -f $FrontendDir) | Out-Null

Write-Host "Abriendo navegador..." -ForegroundColor Gray
Start-Process $FrontendUrlPrimary | Out-Null
Start-Sleep -Seconds 2
Start-Process $FrontendUrlFallback | Out-Null

Write-Host "`nListo." -ForegroundColor Green
