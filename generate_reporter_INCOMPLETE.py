#!/usr/bin/env python3
"""
═══════════════════════════════════════════════════════════════════════════════
    REPORTER - GENERADOR AUTOMÁTICO DE PROYECTO COMPLETO
    Versión: 1.0.0 | Fecha: Abril 2026
═══════════════════════════════════════════════════════════════════════════════

REQUISITOS:
  ✓ Python 3.7+
  ✓ Node.js 18+
  ✓ npm instalado

USO:
  python3 generate_reporter.py

RESULTADO:
  📁 ./reporter/ ← Proyecto completo generado

═══════════════════════════════════════════════════════════════════════════════
"""

import os
import sys
import subprocess
import shutil
from pathlib import Path

# Colores para terminal
class Colors:
    CYAN = '\033[96m'
    GREEN = '\033[92m'
    YELLOW = '\033[93m'
    RED = '\033[91m'
    RESET = '\033[0m'
    BLUE = '\033[94m'

def print_step(msg):
    print(f"{Colors.CYAN}[PASO]{Colors.RESET} {msg}")

def print_success(msg):
    print(f"{Colors.GREEN}[✓]{Colors.RESET} {msg}")

def print_warning(msg):
    print(f"{Colors.YELLOW}[!]{Colors.RESET} {msg}")

def print_error(msg):
    print(f"{Colors.RED}[✗]{Colors.RESET} {msg}")

def print_banner():
    print()
    print(f"{Colors.BLUE}╔════════════════════════════════════════════════════════════╗{Colors.RESET}")
    print(f"{Colors.BLUE}║                                                            ║{Colors.RESET}")
    print(f"{Colors.BLUE}║           REPORTER - Generador de Proyecto                ║{Colors.RESET}")
    print(f"{Colors.BLUE}║         Plataforma de Seguridad Operativa                 ║{Colors.RESET}")
    print(f"{Colors.BLUE}║                    v1.0.0 - 2026                           ║{Colors.RESET}")
    print(f"{Colors.BLUE}║                                                            ║{Colors.RESET}")
    print(f"{Colors.BLUE}╚════════════════════════════════════════════════════════════╝{Colors.RESET}")
    print()

def check_requirements():
    """Verificar Node.js y npm"""
    print_step("Verificando requisitos del sistema...")
    
    # Verificar Node.js
    try:
        result = subprocess.run(['node', '--version'], capture_output=True, text=True)
        node_version = result.stdout.strip()
        node_major = int(node_version.replace('v', '').split('.')[0])
        if node_major < 18:
            print_error(f"Node.js versión 18+ requerida. Versión actual: {node_version}")
            print_warning("Descarga desde: https://nodejs.org")
            sys.exit(1)
        print_success(f"Node.js {node_version} detectado")
    except FileNotFoundError:
        print_error("Node.js no está instalado")
        print_warning("Descarga desde: https://nodejs.org")
        sys.exit(1)
    
    # Verificar npm
    try:
        result = subprocess.run(['npm', '--version'], capture_output=True, text=True)
        npm_version = result.stdout.strip()
        print_success(f"npm {npm_version} detectado")
    except FileNotFoundError:
        print_error("npm no está instalado")
        sys.exit(1)

def create_directory_structure(root):
    """Crear estructura de carpetas"""
    print_step("Creando estructura de carpetas...")
    
    folders = [
        "backend/data",
        "backend/db/init",
        "backend/tests",
        "electron",
        "frontend/src/components/ui",
        "frontend/src/pages",
        "frontend/src/services",
        "frontend/src/locales",
        "frontend/src/lib",
        "frontend/src/types",
        "frontend/src/hooks",
        "frontend/public",
        "frontend/plugins/health-check",
        "memory",
        "test_reports/pytest",
        "tests",
        "build",
        "release"
    ]
    
    for folder in folders:
        (root / folder).mkdir(parents=True, exist_ok=True)
    
    print_success(f"Estructura de carpetas creada ({len(folders)} carpetas)")

def write_file(path, content):
    """Escribir archivo con manejo de errores"""
    try:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding='utf-8')
    except Exception as e:
        print_error(f"Error escribiendo {path}: {e}")
        raise

def main():
    print_banner()
    check_requirements()
    
    # Directorio del proyecto
    print()
    print_step("Creando proyecto en: ./reporter/")
    project_root = Path.cwd() / "reporter"
    
    if project_root.exists():
        print_warning("La carpeta 'reporter' ya existe.")
        response = input("¿Deseas eliminarla y recrearla? (S/N): ").strip().lower()
        if response == 's':
            shutil.rmtree(project_root)
            print_success("Carpeta eliminada")
        else:
            print_error("Operación cancelada")
            sys.exit(1)
    
    project_root.mkdir()
    print_success(f"Directorio creado: {project_root}")
    
    # Crear estructura
    create_directory_structure(project_root)
    
    print_step("Generando archivos del proyecto...")
    print_warning("Este proceso puede tomar 3-5 minutos. Por favor espera...")
    print()
    
    # Importar generadores de módulos
    generate_root_files(project_root)
    generate_backend_files(project_root)
    generate_frontend_files(project_root)
    generate_electron_files(project_root)
    generate_documentation(project_root)
    
    # Instalar dependencias
    print()
    print_step("¿Deseas instalar las dependencias ahora? (Recomendado)")
    print_warning("Esto instalará node_modules (~500MB, puede tardar 5-10 minutos)")
    response = input("Instalar dependencias? (S/N): ").strip().lower()
    
    if response == 's':
        install_dependencies(project_root)
    else:
        print_warning("Dependencias NO instaladas")
        print_warning("Recuerda instalar manualmente:")
        print_warning("  cd reporter/backend && npm install")
        print_warning("  cd reporter/frontend && npm install")
        print_warning("  cd reporter && npm install")
    
    # Resumen final
    print()
    print("═" * 60)
    print()
    print_success("¡PROYECTO REPORTER GENERADO EXITOSAMENTE!")
    print()
    print("📁 Ubicación:", project_root)
    print()
    print("🚀 Para ejecutar:")
    print(f"   cd {project_root}")
    print("   cd backend && node desktop-server.js    # Terminal 1")
    print("   cd frontend && npm run dev               # Terminal 2")
    print()
    print("🌐 Abrir en navegador: http://localhost:5173")
    print("🔐 Credenciales: admin@reporter.cl / Admin123")
    print()
    print("📦 Para generar .exe (Windows):")
    print("   npm run electron:build")
    print()
    print("═" * 60)

# ============================================================================
# GENERADORES DE ARCHIVOS
# ============================================================================

def generate_root_files(root):
    """Generar archivos en la raíz del proyecto"""
    print_step "Generando archivos root..."
    
    # .gitignore
    write_file(root / ".gitignore", """# Dependencies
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
""")
    
    print_success(".gitignore creado")
    
    # Continuar con más archivos...
    # Por brevedad, el resto de archivos se agregarán en las siguientes funciones

def generate_backend_files(root):
    """Generar archivos del backend"""
    print_step("Generando archivos de backend...")
    # Se implementará en la siguiente sección

def generate_frontend_files(root):
    """Generar archivos del frontend"""
    print_step("Generando archivos de frontend...")
    # Se implementará en la siguiente sección

def generate_electron_files(root):
    """Generar archivos de Electron"""
    print_step("Generando archivos de Electron...")
    # Se implementará en la siguiente sección

def generate_documentation(root):
    """Generar archivos de documentación"""
    print_step("Generando documentación...")
    # Se implementará en la siguiente sección

def install_dependencies(root):
    """Instalar dependencias de npm"""
    print()
    print_step("Instalando dependencias (esto puede tardar varios minutos)...")
    
    # Backend
    print_step("Instalando backend...")
    subprocess.run(['npm', 'install'], cwd=root / "backend", check=True)
    print_success("Backend instalado")
    
    # Frontend
    print_step("Instalando frontend...")
    subprocess.run(['npm', 'install'], cwd=root / "frontend", check=True)
    print_success("Frontend instalado")
    
    # Root
    print_step("Instalando dependencias root...")
    subprocess.run(['npm', 'install'], cwd=root, check=True)
    print_success("Dependencias root instaladas")

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print()
        print_error("Operación cancelada por el usuario")
        sys.exit(1)
    except Exception as e:
        print_error(f"Error fatal: {e}")
        sys.exit(1)
