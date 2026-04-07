# 📦 LISTA DE ARCHIVOS PARA DESCARGAR - PROYECTO REPORTER

## 🎯 OPCIÓN RECOMENDADA: ZIP COMPLETO

**Archivo:** `/app/reporter-v1.0.0-source.tar.gz`  
**Tamaño:** 5.0 MB  
**Incluye:** Todo el proyecto (código + documentación)  
**Excluye:** node_modules (para reducir tamaño)

### Cómo descargar:
1. Descargar `reporter-v1.0.0-source.tar.gz`
2. Extraer: `tar -xzf reporter-v1.0.0-source.tar.gz`
3. O en Windows: usar 7-Zip o WinRAR

---

## 📂 ESTRUCTURA DE ARCHIVOS (Archivos individuales si prefieres)

### 📝 DOCUMENTACIÓN (Root)
```
/app/
├── README.md                        ⭐ LEER PRIMERO - Guía principal
├── DESKTOP_LIMITATIONS.md           ⭐ Limitaciones del .exe
├── DEPLOY_GUIDE.md                  📖 Guía de deploy (Vercel/Railway)
├── DEPLOY_VALIDATION_REPORT.md      📊 Validación práctica
├── DEPLOY_CHECKLIST.md              ✅ Checklist de deploy
├── .gitignore                       🔒 Protección de archivos sensibles
├── package.json                     📦 Config Electron + scripts
├── vercel.json                      ☁️ Config Vercel
└── build.sh                         🔧 Script de build local
```

---

### 🔧 BACKEND (Node.js + Express + PGlite)

#### Archivos principales
```
backend/
├── desktop-server.js                ⭐ API principal (2400+ líneas)
├── authMiddleware.js                🔐 Middleware JWT
├── errorMiddleware.js               ⚠️ Manejo de errores
├── bella-tools.js                   🤖 Herramientas BELLA (OpenAI)
├── package.json                     📦 Dependencias
├── package-lock.json                🔒 Lockfile
├── .env                            🔑 Variables de entorno (DESARROLLO)
├── .env.production                  🔑 Variables de entorno (PRODUCCIÓN)
├── .env.production.example          📄 Template de variables
├── Procfile                         🚀 Config Railway/Heroku
└── railway.json                     🚂 Config Railway
```

#### Base de datos (PGlite - opcional, se regenera)
```
backend/reporter.db/                 💾 Base de datos embebida
└── (archivos internos de PGlite)
```

---

### 🎨 FRONTEND (React + Vite + TypeScript)

#### Configuración
```
frontend/
├── package.json                     📦 Dependencias
├── package-lock.json                🔒 Lockfile
├── vite.config.ts                   ⚙️ Config Vite
├── tsconfig.json                    📘 Config TypeScript
├── tsconfig.app.json                📘 Config TypeScript App
├── tsconfig.node.json               📘 Config TypeScript Node
├── tailwind.config.js               🎨 Config TailwindCSS
├── postcss.config.js                🎨 Config PostCSS
├── eslint.config.js                 ✅ Config ESLint
├── index.html                       🌐 HTML principal
├── .env                            🔑 Variables dev
└── .env.production                  🔑 Variables producción
```

#### Código fuente
```
frontend/src/
├── main.tsx                         🚪 Entry point
├── App.tsx                          📱 Componente principal
├── index.css                        🎨 Estilos globales
├── vite-env.d.ts                    📘 Types Vite
│
├── pages/                           📄 Páginas
│   └── Login.tsx                    🔐 Página de login
│
├── components/                      🧩 Componentes React
│   ├── ErrorBoundary.tsx            ⚠️ Captura de errores
│   ├── LanguageToggle.tsx           🌍 Toggle de idioma
│   ├── PrivateRoute.tsx             🔒 Protección de rutas
│   ├── AnalyticsDashboard.tsx       📊 Dashboard analytics
│   ├── BellaWorkspace.tsx           🤖 Workspace BELLA
│   ├── ExecutiveDashboard.tsx       📈 Dashboard ejecutivo
│   ├── SantiagoSecurityHub.tsx      🗺️ Mesa Operativa
│   ├── HistoricalReports.tsx        📜 Historial
│   ├── ExpansionModulesPanel.tsx    🔄 Módulos expansión
│   ├── ReportModal.tsx              📝 Modal reportes
│   ├── MetricChart.tsx              📊 Gráficos
│   └── StatPanel.tsx                📊 Paneles de stats
│
├── components/ui/                   🎨 Componentes UI (shadcn)
│   └── (componentes shadcn)
│
├── services/                        🔌 Servicios API
│   ├── apiService.ts                🌐 Cliente API
│   ├── pdfService.ts                📄 Generación PDF
│   └── stopReportService.ts         🛑 Servicio de reportes
│
├── locales/                         🌍 Traducciones
│   ├── es.json                      🇪🇸 Español
│   └── en.json                      🇬🇧 Inglés
│
├── i18n.ts                          🌍 Config i18next
│
├── lib/                             📚 Utilidades
│   └── database.types.ts            📘 Types de BD
│
└── types/                           📘 Types TypeScript
    ├── jspdf-autotable.d.ts         📄 Types jsPDF
    └── leaflet-global.d.ts          🗺️ Types Leaflet
```

#### Build (generado, opcional descargar)
```
frontend/dist/                       📦 Build de producción (1.6MB)
├── index.html
└── assets/
    ├── index.css
    └── index.js
```

---

### 🖥️ ELECTRON (Desktop wrapper)

```
electron/
└── main.mjs                         💻 Entry point Electron
```

---

### 📝 MEMORIA Y CREDENCIALES

```
memory/
└── test_credentials.md              🔑 Credenciales de prueba
```

---

## ⚙️ ARCHIVOS ESENCIALES PARA EMPEZAR

Si solo quieres lo mínimo para ejecutar:

### Backend (5 archivos críticos)
1. `backend/desktop-server.js` - API principal
2. `backend/authMiddleware.js` - JWT auth
3. `backend/errorMiddleware.js` - Error handling
4. `backend/bella-tools.js` - OpenAI integration
5. `backend/.env` - Variables de entorno

### Frontend (3 archivos críticos)
1. `frontend/src/main.tsx` - Entry point
2. `frontend/src/App.tsx` - App principal
3. `frontend/.env` - Variables de entorno

### Documentación (2 archivos críticos)
1. `README.md` - Guía principal
2. `DESKTOP_LIMITATIONS.md` - Limitaciones

---

## 📋 RESUMEN DE TAMAÑOS

| Categoría | Archivos | Tamaño aprox. |
|-----------|----------|---------------|
| **ZIP completo** | 1 archivo | **5.0 MB** ⭐ |
| Backend (código) | ~10 archivos | 500 KB |
| Frontend (código) | ~40 archivos | 1.5 MB |
| Frontend (build) | dist/ | 1.6 MB |
| Documentación | ~10 archivos | 500 KB |
| Electron | 1 archivo | 10 KB |
| Configs | ~10 archivos | 50 KB |

---

## 🚀 DESPUÉS DE DESCARGAR

### 1. Extraer el ZIP
```bash
tar -xzf reporter-v1.0.0-source.tar.gz
cd reporter
```

### 2. Instalar dependencias
```bash
# Backend
cd backend
npm install

# Frontend
cd ../frontend
npm install
```

### 3. Ejecutar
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

---

## ⚠️ ARCHIVOS QUE NO NECESITAS DESCARGAR

- `node_modules/` - Se regeneran con `npm install`
- `frontend/dist/` - Se regenera con `npm run build`
- `backend/reporter.db/` - Base de datos, se regenera automáticamente
- Archivos `.log` - Logs temporales
- Carpeta `.git/` - Control de versiones

---

## 📞 AYUDA

Si tienes problemas descargando o instalando:
1. Descarga el ZIP completo (opción más fácil)
2. Lee `README.md` después de extraer
3. Revisa `DESKTOP_LIMITATIONS.md` para limitaciones del .exe

---

**Preparado:** 7 Abril 2026  
**Versión:** 1.0.0  
**Proyecto:** REPORTER - Operational Security Platform
