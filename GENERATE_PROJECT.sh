#!/bin/bash

###############################################################################
# REPORTER - GENERADOR AUTOMÁTICO DE PROYECTO COMPLETO
# Versión: 1.0.0
# Fecha: Abril 2026
# 
# Este script recrea la estructura completa del proyecto REPORTER
# incluyendo todos los archivos, configuraciones y dependencias.
#
# Requisitos:
# - Node.js 18+ instalado
# - npm o yarn instalado
# - Conexión a internet para instalar dependencias
#
# Uso:
#   chmod +x GENERATE_PROJECT.sh
#   ./GENERATE_PROJECT.sh
###############################################################################

set -e  # Detener en caso de error

# Colores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Función para imprimir con color
print_step() {
    echo -e "${BLUE}[PASO]${NC} $1"
}

print_success() {
    echo -e "${GREEN}[✓]${NC} $1"
}

print_warning() {
    echo -e "${YELLOW}[!]${NC} $1"
}

print_error() {
    echo -e "${RED}[✗]${NC} $1"
}

# Banner
echo "╔════════════════════════════════════════════════════════════╗"
echo "║                                                            ║"
echo "║           REPORTER - Generador de Proyecto                ║"
echo "║              Plataforma de Seguridad Operativa            ║"
echo "║                                                            ║"
echo "╚════════════════════════════════════════════════════════════╝"
echo ""

# Verificar requisitos
print_step "Verificando requisitos del sistema..."

if ! command -v node &> /dev/null; then
    print_error "Node.js no está instalado. Por favor instala Node.js 18+ desde https://nodejs.org"
    exit 1
fi

NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
if [ "$NODE_VERSION" -lt 18 ]; then
    print_error "Node.js versión 18+ requerida. Versión actual: $(node -v)"
    exit 1
fi

print_success "Node.js $(node -v) detectado"

# Verificar npm
if ! command -v npm &> /dev/null; then
    print_error "npm no está instalado"
    exit 1
fi
print_success "npm $(npm -v) detectado"

# Preguntar directorio de destino
echo ""
print_step "¿Dónde quieres crear el proyecto?"
read -p "Ruta (dejar vacío para usar ./reporter): " PROJECT_DIR
PROJECT_DIR=${PROJECT_DIR:-./reporter}

# Crear directorio del proyecto
print_step "Creando directorio del proyecto: $PROJECT_DIR"
mkdir -p "$PROJECT_DIR"
cd "$PROJECT_DIR"
print_success "Directorio creado"

# Crear estructura de carpetas
print_step "Creando estructura de carpetas..."
mkdir -p backend/data
mkdir -p backend/db/init
mkdir -p backend/tests
mkdir -p electron
mkdir -p frontend/src/components/ui
mkdir -p frontend/src/pages
mkdir -p frontend/src/services
mkdir -p frontend/src/locales
mkdir -p frontend/src/lib
mkdir -p frontend/src/types
mkdir -p frontend/src/hooks
mkdir -p frontend/public
mkdir -p frontend/plugins/health-check
mkdir -p memory
mkdir -p test_reports/pytest
mkdir -p tests
mkdir -p build
mkdir -p release
print_success "Estructura de carpetas creada"

# Ahora vamos a crear cada archivo
# Dividiremos esto en funciones para mejor organización

###############################################################################
# ARCHIVOS ROOT
###############################################################################

create_root_files() {
    print_step "Creando archivos root..."
    
    # .gitignore
    cat > .gitignore << 'EOF'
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
EOF

    print_success ".gitignore creado"
}

###############################################################################
# MAIN EXECUTION
###############################################################################

print_step "Iniciando generación de archivos..."
create_root_files

print_success "Archivos root creados correctamente"

echo ""
echo "════════════════════════════════════════════════════════════"
echo ""
print_success "PARTE 1 COMPLETADA"
echo ""
print_warning "Este script es PARTE 1 de 5"
print_warning "Ejecuta los siguientes scripts en orden:"
echo "  1. ✓ GENERATE_PROJECT.sh (este script)"
echo "  2. → GENERATE_PROJECT_PART2.sh (archivos backend)"
echo "  3. → GENERATE_PROJECT_PART3.sh (archivos frontend)"
echo "  4. → GENERATE_PROJECT_PART4.sh (configuraciones)"
echo "  5. → GENERATE_PROJECT_PART5.sh (instalación dependencias)"
echo ""
echo "════════════════════════════════════════════════════════════"
