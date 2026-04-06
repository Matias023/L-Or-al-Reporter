$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectRoot
Write-Host "`nEste proyecto ya viene normalizado (backend/ + frontend/).`n" -ForegroundColor Green
Write-Host "Si quieres re-ejecutar una normalización manual, borra frontend/ y vuelve a extraer el zip." -ForegroundColor Gray
