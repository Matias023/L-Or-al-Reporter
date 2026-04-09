<#
═══════════════════════════════════════════════════════════════════════════════
    REPORTER - GENERADOR AUTOMÁTICO COMPLETO
    Versión: 1.0.0 | Abril 2026
═══════════════════════════════════════════════════════════════════════════════

ESTE SCRIPT CREA EL PROYECTO COMPLETO REPORTER EN TU PC

REQUISITOS:
  ✓ Windows 10/11
  ✓ Node.js 18+ instalado
  ✓ PowerShell 5.1+
  ✓ 2GB espacio libre

USO:
  1. Guarda este archivo como: generate_reporter.ps1
  2. Abre PowerShell como Administrador
  3. Ejecuta: Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
  4. Ejecuta: .\generate_reporter.ps1
  5. Espera 5-10 minutos (instala ~500MB de dependencias)

RESULTADO:
  📁 ./reporter/  ← Proyecto completo listo
  
DESPUÉS:
  cd reporter
  cd backend && node desktop-server.js    # Terminal 1
  cd frontend && npm run dev              # Terminal 2
  http://localhost:5173
  Login: admin@reporter.cl / Admin123

═══════════════════════════════════════════════════════════════════════════════
#>

$ErrorActionPreference = "Stop"
$ProgressPreference = 'SilentlyContinue'

# ═══════════════════════════════════════════════════════════════════════════
# FUNCIONES DE UTILIDAD
# ═══════════════════════════════════════════════════════════════════════════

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

# ═══════════════════════════════════════════════════════════════════════════
# BANNER Y VERIFICACIÓN
# ═══════════════════════════════════════════════════════════════════════════

Clear-Host
Write-Host ""
Write-Host "╔════════════════════════════════════════════════════════════╗" -ForegroundColor Blue
Write-Host "║                                                            ║" -ForegroundColor Blue
Write-Host "║         REPORTER - Generador Automático v1.0              ║" -ForegroundColor Blue
Write-Host "║            Plataforma de Seguridad Operativa               ║" -ForegroundColor Blue
Write-Host "║                                                            ║" -ForegroundColor Blue
Write-Host "╚════════════════════════════════════════════════════════════╝" -ForegroundColor Blue
Write-Host ""

# Verificar Node.js
Write-Step "Verificando Node.js..."
try {
    $nodeVersion = node --version
    $nodeMajor = [int]($nodeVersion -replace 'v(\d+)\..*', '$1')
    if ($nodeMajor -lt 18) {
        Write-ErrorMsg "Node.js 18+ requerido. Actual: $nodeVersion"
        Write-Warning "Descarga desde: https://nodejs.org"
        exit 1
    }
    Write-Success "Node.js $nodeVersion ✓"
} catch {
    Write-ErrorMsg "Node.js no instalado"
    Write-Warning "Descarga desde: https://nodejs.org"
    exit 1
}

# Verificar npm
try {
    $npmVersion = npm --version
    Write-Success "npm $npmVersion ✓"
} catch {
    Write-ErrorMsg "npm no instalado"
    exit 1
}

# Directorio del proyecto
Write-Host ""
$PROJECT_ROOT = Join-Path $PWD "reporter"

if (Test-Path $PROJECT_ROOT) {
    Write-Warning "La carpeta 'reporter' ya existe"
    $response = Read-Host "¿Eliminar y recrear? (S/N)"
    if ($response -ne 'S' -and $response -ne 's') {
        Write-ErrorMsg "Cancelado"
        exit 1
    }
    Remove-Item -Path $PROJECT_ROOT -Recurse -Force
}

New-Item -Path $PROJECT_ROOT -ItemType Directory | Out-Null
Set-Location $PROJECT_ROOT
Write-Success "Proyecto: $PROJECT_ROOT"

# ═══════════════════════════════════════════════════════════════════════════
# ESTRUCTURA DE CARPETAS
# ═══════════════════════════════════════════════════════════════════════════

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
    "memory",
    "build"
)

foreach ($folder in $folders) {
    New-Item -Path $folder -ItemType Directory -Force | Out-Null
}
Write-Success "$($folders.Count) carpetas creadas"

# ═══════════════════════════════════════════════════════════════════════════
# ARCHIVOS ROOT
# ═══════════════════════════════════════════════════════════════════════════

Write-Step "Generando archivos root..."

# .gitignore
@'
node_modules/
dist/
build/
release/
*.tar.gz
*.zip
.env
.env.local
.env.production
backend/reporter.db/
*.db
*.log
.vscode/
.idea/
.DS_Store
Thumbs.db
__pycache__/
.cache/
.emergent/
'@ | Out-File -FilePath ".gitignore" -Encoding UTF8

# package.json (root)
@'
{
  "name": "reporter-desktop",
  "private": true,
  "version": "0.9.0",
  "main": "electron/main.mjs",
  "description": "Reporter Desktop - Plataforma de Seguridad Operativa",
  "scripts": {
    "frontend:dev": "npm run dev --prefix frontend",
    "frontend:build": "npm run build --prefix frontend",
    "desktop:dev": "concurrently -k \"npm run frontend:dev\" \"wait-on http://localhost:5173 && cross-env ELECTRON_DEV_URL=http://localhost:5173 electron .\"",
    "desktop:start": "electron .",
    "electron:build": "npm run frontend:build && electron-builder --win --x64",
    "install:all": "npm install --prefix backend && npm install --prefix frontend && npm install"
  },
  "build": {
    "appId": "com.reporter.desktop",
    "productName": "Reporter",
    "directories": {
      "output": "release"
    },
    "files": [
      "electron/**/*",
      "frontend/dist/**/*",
      "backend/desktop-server.js",
      "backend/authMiddleware.js",
      "backend/errorMiddleware.js",
      "backend/bella-tools.js",
      "backend/data/**/*",
      "backend/package.json",
      "backend/node_modules/**/*"
    ],
    "asar": false,
    "asarUnpack": [
      "backend/node_modules/@electric-sql/pglite/**/*"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": ["x64"]
        }
      ],
      "sign": null
    },
    "nsis": {
      "oneClick": false,
      "allowToChangeInstallationDirectory": true,
      "perMachine": false
    }
  },
  "devDependencies": {
    "concurrently": "^9.0.1",
    "cross-env": "^7.0.3",
    "electron": "^31.7.7",
    "electron-builder": "^24.13.3",
    "wait-on": "^7.2.0"
  },
  "dependencies": {
    "@electric-sql/pglite": "^0.4.0",
    "cors": "^2.8.6",
    "express": "^5.2.1",
    "zod": "^4.3.6"
  }
}
'@ | Out-File -FilePath "package.json" -Encoding UTF8

# vercel.json
@'
{
  "version": 2,
  "builds": [
    {
      "src": "frontend/package.json",
      "use": "@vercel/static-build",
      "config": {
        "distDir": "frontend/dist"
      }
    }
  ],
  "routes": [
    {
      "src": "/assets/(.*)",
      "dest": "/assets/$1"
    },
    {
      "src": "/(.*)",
      "dest": "/index.html"
    }
  ]
}
'@ | Out-File -FilePath "vercel.json" -Encoding UTF8

Write-Success "Archivos root creados"

# ═══════════════════════════════════════════════════════════════════════════
# MEMORIA
# ═══════════════════════════════════════════════════════════════════════════

@'
# Test Credentials

## Admin Account
- **Email:** admin@reporter.cl
- **Password:** Admin123
- **Role:** admin

## Notes
- Created automatically on backend start
- Password hashed with bcrypt
- JWT expires after 7 days
'@ | Out-File -FilePath "memory\test_credentials.md" -Encoding UTF8

Write-Success "Memoria configurada"

Write-Host ""
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host "  GENERANDO BACKEND (esto tomará un momento...)" -ForegroundColor Cyan
Write-Host "════════════════════════════════════════════════════════════" -ForegroundColor Cyan
Write-Host ""

# ═══════════════════════════════════════════════════════════════════════════
# BACKEND: package.json
# ═══════════════════════════════════════════════════════════════════════════

Write-Step "Backend: package.json..."
@'
{
  "name": "reporter-backend",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch desktop-server.js",
    "start": "node desktop-server.js"
  },
  "dependencies": {
    "@electric-sql/pglite": "^0.2.17",
    "bcryptjs": "^3.0.3",
    "cors": "^2.8.5",
    "dotenv": "^17.4.1",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.3",
    "openai": "^6.33.0",
    "zod": "^3.23.8"
  }
}
'@ | Out-File -FilePath "backend\package.json" -Encoding UTF8

# ═══════════════════════════════════════════════════════════════════════════
# BACKEND: .env
# ═══════════════════════════════════════════════════════════════════════════

Write-Step "Backend: .env..."
@'
OPENAI_API_KEY=sk-REEMPLAZAR-CON-TU-API-KEY
OPENAI_MODEL=gpt-4o
BELLA_MAX_TOKENS=1500
BELLA_TEMPERATURE=0.7
PORT=3001
NODE_ENV=development
CORS_ORIGIN=*
JWT_SECRET=reporter-secret-key-change-in-production-2026
OSM_BARRIOS_ENABLED=true
GEO_CACHE_TTL_HOURS=720
OSM_OVERPASS_URL=https://overpass-api.de/api/interpreter
OSM_USER_AGENT=reporter-local/1.0
'@ | Out-File -FilePath "backend\.env" -Encoding UTF8

# ═══════════════════════════════════════════════════════════════════════════
# BACKEND: Procfile & railway.json
# ═══════════════════════════════════════════════════════════════════════════

"web: node desktop-server.js" | Out-File -FilePath "backend\Procfile" -Encoding UTF8

@'
{
  "$schema": "https://railway.app/railway.schema.json",
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "npm install"
  },
  "deploy": {
    "startCommand": "node desktop-server.js",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
'@ | Out-File -FilePath "backend\railway.json" -Encoding UTF8

Write-Success "Configs backend creados"

# ═══════════════════════════════════════════════════════════════════════════
# NOTA: El resto del script continuará en la siguiente parte
# Este es solo el esqueleto inicial
# ═══════════════════════════════════════════════════════════════════════════

Write-Host ""
Write-Warning "SCRIPT PARTE 1 COMPLETADO"
Write-Warning "Continuando con archivos backend principales..."
Write-Host ""
