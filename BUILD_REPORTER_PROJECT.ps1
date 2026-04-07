<#
═══════════════════════════════════════════════════════════════════════════════
    REPORTER - GENERADOR AUTOMÁTICO DE PROYECTO COMPLETO
    Versión: 1.0.0 | Fecha: Abril 2026
═══════════════════════════════════════════════════════════════════════════════

Este script de PowerShell recrea la estructura COMPLETA del proyecto REPORTER
incluyendo TODOS los archivos, configuraciones y dependencias necesarias.

REQUISITOS:
  ✓ Windows 10/11
  ✓ Node.js 18+ instalado (https://nodejs.org)
  ✓ PowerShell 5.1+ (incluido en Windows)
  ✓ Conexión a internet para instalar dependencias

USO:
  1. Copia este script a una carpeta vacía
  2. Abre PowerShell como Administrador
  3. Ejecuta: Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  4. Ejecuta: .\BUILD_REPORTER_PROJECT.ps1

RESULTADO:
  📁 ./reporter/          ← Proyecto completo listo para usar
     - Backend funcional (Node.js + Express + PGlite)
     - Frontend funcional (React + Vite + TypeScript)
     - Electron configurado para generar .exe
     - Todas las dependencias instaladas
     - Credenciales de prueba configuradas

DESPUÉS DE EJECUTAR:
  cd reporter
  cd backend && node desktop-server.js      # Terminal 1
  cd frontend && npm run dev                # Terminal 2
  Abrir: http://localhost:5173
  Login: admin@reporter.cl / Admin123

═══════════════════════════════════════════════════════════════════════════════
#>

# Configuración estricta
$ErrorActionPreference = "Stop"
$ProgressPreference = 'SilentlyContinue'

# Colores
function Write-ColorOutput($ForegroundColor, $Message) {
    $fc = $host.UI.RawUI.ForegroundColor
    $host.UI.RawUI.ForegroundColor = $ForegroundColor
    Write-Output $Message
    $host.UI.RawUI.ForegroundColor = $fc
}

function Write-Step($msg) { Write-ColorOutput Cyan "[PASO] $msg" }
function Write-Success($msg) { Write-ColorOutput Green "[✓] $msg" }
function Write-Warning($msg) { Write-ColorOutput Yellow "[!] $msg" }
function Write-ErrorMsg($msg) { Write-ColorOutput Red "[✗] $msg" }

# Banner
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Blue
Write-Host "║                                                            ║" -ForegroundColor Blue
Write-Host "║           REPORTER - Generador de Proyecto                ║" -ForegroundColor Blue
Write-Host "║         Plataforma de Seguridad Operativa                 ║" -ForegroundColor Blue
Write-Host "║                    v1.0.0 - 2026                           ║" -ForegroundColor Blue
Write-Host "║                                                            ║" -ForegroundColor Blue
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Blue
Write-Host ""

# Verificar Node.js
Write-Step "Verificando requisitos del sistema..."
try {
    $nodeVersion = node --version
    $nodeMajor = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($nodeMajor -lt 18) {
        Write-ErrorMsg "Node.js versión 18+ requerida. Versión actual: $nodeVersion"
        Write-Warning "Descarga desde: https://nodejs.org"
        exit 1
    }
    Write-Success "Node.js $nodeVersion detectado"
} catch {
    Write-ErrorMsg "Node.js no está instalado"
    Write-Warning "Descarga desde: https://nodejs.org"
    exit 1
}

# Verificar npm
try {
    $npmVersion = npm --version
    Write-Success "npm $npmVersion detectado"
} catch {
    Write-ErrorMsg "npm no está instalado"
    exit 1
}

# Crear directorio del proyecto
Write-Host ""
Write-Step "Creando proyecto en: .\reporter\"
$PROJECT_ROOT = Join-Path $PWD "reporter"

if (Test-Path $PROJECT_ROOT) {
    Write-Warning "La carpeta 'reporter' ya existe."
    $response = Read-Host "¿Deseas eliminarla y recrearla? (S/N)"
    if ($response -eq 'S' -or $response -eq 's') {
        Remove-Item -Path $PROJECT_ROOT -Recurse -Force
        Write-Success "Carpeta eliminada"
    } else {
        Write-ErrorMsg "Operación cancelada"
        exit 1
    }
}

New-Item -Path $PROJECT_ROOT -ItemType Directory | Out-Null
Set-Location $PROJECT_ROOT
Write-Success "Directorio creado: $PROJECT_ROOT"

# Crear estructura de carpetas
Write-Step "Creando estructura de carpetas..."
$folders = @(
    "backend\data",
    "backend\db\init",
    "backend\tests",
    "electron",
    "frontend\src\components\ui",
    "frontend\src\pages",
    "frontend\src\services",
    "frontend\src\locales",
    "frontend\src\lib",
    "frontend\src\types",
    "frontend\src\hooks",
    "frontend\public",
    "frontend\plugins\health-check",
    "memory",
    "test_reports\pytest",
    "tests",
    "build",
    "release"
)

foreach ($folder in $folders) {
    New-Item -Path $folder -ItemType Directory -Force | Out-Null
}
Write-Success "Estructura de carpetas creada ($($folders.Count) carpetas)"

Write-Step "Generando archivos del proyecto..."
Write-Host "Este proceso puede tomar 2-3 minutos. Por favor espera..." -ForegroundColor Yellow
Write-Host ""

# ============================================================================
# ARCHIVOS ROOT
# ============================================================================

Write-Step "Creando archivos root..."

# .gitignore
@'
# Dependencies
node_modules/
package-lock.json
yarn.lock

# Environment variables
.env
.env.local
.env.production

# Build outputs
dist/
build/
release/
*.tar.gz
*.zip

# Database
backend/reporter.db/
*.db

# Logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*

# IDE
.vscode/
.idea/
*.swp
*.swo
*~

# OS
.DS_Store
Thumbs.db

# Python
__pycache__/
*.py[cod]
*$py.class
*.so
.Python
.ruff_cache/

# Temporary files
*.tmp
.cache/
.emergent/
'@ | Out-File -FilePath ".gitignore" -Encoding UTF8

Write-Success ".gitignore creado"

# README.md
Write-Step "Generando README.md..."
