$ErrorActionPreference = "SilentlyContinue"

$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir  = Join-Path $ProjectRoot "backend"

function Get-ListenerPid([int]$Port) {
  $line = (netstat -ano | findstr (":" + $Port) | findstr "LISTENING" | Select-Object -First 1)
  if (!$line) { return $null }
  $parts = ($line -split "\s+") | Where-Object { $_ -ne "" }
  if ($parts.Count -lt 5) { return $null }
  return $parts[-1]
}

function Kill-Port([int]$Port) {
  $pid = Get-ListenerPid -Port $Port
  if ($pid) { try { taskkill /PID $pid /F | Out-Null } catch {} }
}

Write-Host "Cerrando frontend/backend por puertos..." -ForegroundColor Cyan
Kill-Port -Port 5173
Kill-Port -Port 5174
Kill-Port -Port 3001

Write-Host "Bajando Docker (docker compose down)..." -ForegroundColor Cyan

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

$composeFile = Find-ComposeFile
if ($composeFile) {
  $composeDir = Split-Path -Parent $composeFile
  Set-Location $composeDir
  docker compose down | Out-Null
}

Write-Host "Listo." -ForegroundColor Green
