# 📦 REPORTER - INSTRUCCIONES DE INSTALACIÓN COMPLETA

## 🎯 ÍNDICE DE ARCHIVOS GENERADORES

Este proyecto se divide en 6 partes para facilitar la creación:

| Archivo | Contenido | Tamaño aprox. |
|---------|-----------|---------------|
| **`01_ESTRUCTURA_Y_CONFIGS.md`** | Estructura de carpetas + package.json | ~300 líneas |
| **`02_BACKEND_PRINCIPAL.md`** | desktop-server.js + middlewares + tools | ~2500 líneas |
| **`03_FRONTEND_CORE.md`** | App.tsx, main.tsx, páginas, servicios | ~800 líneas |
| **`04_FRONTEND_COMPONENTS.md`** | Dashboards, BELLA, Analytics | ~1500 líneas |
| **`05_FRONTEND_UI.md`** | Componentes shadcn/ui | ~2000 líneas |
| **`06_EXTRAS_Y_DOCS.md`** | Electron, README, docs | ~500 líneas |

---

## 🚀 PROCESO DE INSTALACIÓN (3 OPCIONES)

### ⭐ OPCIÓN A: Copiar/Pegar Manual (15-20 minutos)

1. **Crear carpeta del proyecto**
   ```bash
   mkdir reporter
   cd reporter
   ```

2. **Seguir CADA archivo en orden:**
   - Abrir `01_ESTRUCTURA_Y_CONFIGS.md`
   - Copiar y pegar cada bloque de código en su archivo correspondiente
   - Repetir con archivos 02, 03, 04, 05, 06

3. **Instalar dependencias**
   ```bash
   cd backend && npm install && cd ..
   cd frontend && npm install && cd ..
   npm install
   ```

4. **Ejecutar**
   ```bash
   cd backend && node desktop-server.js  # Terminal 1
   cd frontend && npm run dev            # Terminal 2
   ```

---

### ⭐ OPCIÓN B: Script Automatizado PowerShell (5 minutos)

1. **Descargar el generador:**
   - Copiar el contenido de `GENERADOR_AUTOMATICO.ps1` (próximo archivo)
   - Guardar como `generate.ps1`

2. **Ejecutar:**
   ```powershell
   Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
   .\generate.ps1
   ```

3. **El script hará todo automáticamente:**
   - Crear estructura
   - Generar todos los archivos
   - Instalar dependencias
   - Dejar el proyecto listo

---

### ⭐ OPCIÓN C: Script Python Multiplataforma (5 minutos)

1. **Descargar el generador:**
   - Copiar el contenido de `GENERADOR_AUTOMATICO.py` (próximo archivo)
   - Guardar como `generate.py`

2. **Ejecutar:**
   ```bash
   python3 generate.py
   ```

---

## 📋 REQUISITOS PREVIOS

Antes de comenzar con cualquier opción:

✅ **Node.js 18+** instalado → https://nodejs.org  
✅ **npm** instalado (viene con Node.js)  
✅ **4GB RAM** mínimo  
✅ **1GB espacio** en disco  
✅ **(Opcional)** OpenAI API Key para BELLA

---

## 🔐 CREDENCIALES DE PRUEBA

Después de instalar, usa estas credenciales:

- **Email:** admin@reporter.cl
- **Password:** Admin123

---

## 📁 ESTRUCTURA FINAL DEL PROYECTO

```
reporter/
├── backend/
│   ├── desktop-server.js       ← API principal (2458 líneas)
│   ├── authMiddleware.js       ← JWT auth
│   ├── errorMiddleware.js      ← Error handling
│   ├── bella-tools.js          ← OpenAI integration
│   ├── package.json
│   ├── .env
│   └── data/
│       ├── barrios_manual.json
│       └── chile_admin_2018.json
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   ├── i18n.ts
│   │   ├── components/
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── LanguageToggle.tsx
│   │   │   ├── PrivateRoute.tsx
│   │   │   ├── BellaWorkspace.tsx
│   │   │   ├── SantiagoSecurityHub.tsx
│   │   │   ├── AnalyticsDashboard.tsx
│   │   │   ├── ExecutiveDashboard.tsx
│   │   │   ├── HistoricalReports.tsx
│   │   │   ├── ExpansionModulesPanel.tsx
│   │   │   └── ui/             ← 40+ componentes shadcn
│   │   ├── pages/
│   │   │   └── Login.tsx
│   │   ├── services/
│   │   │   ├── apiService.ts
│   │   │   ├── pdfService.ts
│   │   │   └── stopReportService.ts
│   │   ├── locales/
│   │   │   ├── es.json
│   │   │   └── en.json
│   │   └── lib/
│   │       └── database.types.ts
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   └── .env
│
├── electron/
│   └── main.mjs
│
├── package.json
├── vercel.json
├── README.md
└── memory/
    └── test_credentials.md
```

---

## 🎯 DESPUÉS DE INSTALAR

### Modo Desarrollo
```bash
# Terminal 1: Backend
cd backend
node desktop-server.js

# Terminal 2: Frontend
cd frontend
npm run dev

# Abrir: http://localhost:5173
# Login: admin@reporter.cl / Admin123
```

### Generar .exe (Solo Windows)
```bash
npm run electron:build
# Resultado: release/Reporter Setup.exe
```

### Deploy a Producción
```bash
# Vercel (Frontend)
cd frontend
npm run build
# Subir carpeta dist/ a Vercel

# Railway (Backend)
# Conectar repositorio Git
# Railway detectará automáticamente el backend
```

---

## 🆘 SOPORTE

Si encuentras problemas:

1. **Verificar Node.js:** `node --version` (debe ser 18+)
2. **Verificar dependencias instaladas:** Revisa que existan las carpetas `node_modules`
3. **Revisar logs del backend:** El servidor muestra errores en consola
4. **Verificar puerto 3001 libre:** `netstat -ano | findstr :3001` (Windows)
5. **OpenAI API Key:** Si BELLA no funciona, verifica la key en `backend/.env`

---

## 📖 DOCUMENTACIÓN ADICIONAL

Dentro del proyecto encontrarás:

- `README.md` - Guía principal
- `DEPLOY_GUIDE.md` - Guía de deploy (Vercel/Railway)
- `DESKTOP_LIMITATIONS.md` - Limitaciones del .exe
- `DEPLOY_CHECKLIST.md` - Checklist de producción

---

**🎉 ¡COMENCEMOS!**

Abre el siguiente archivo: **`01_ESTRUCTURA_Y_CONFIGS.md`**

O si prefieres el script automatizado: **`GENERADOR_AUTOMATICO.ps1`** o **`GENERADOR_AUTOMATICO.py`**

---

**Versión:** 1.0.0  
**Fecha:** Abril 2026  
**Proyecto:** REPORTER - Plataforma de Seguridad Operativa
