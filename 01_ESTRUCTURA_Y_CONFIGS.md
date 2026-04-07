# 01 - ESTRUCTURA Y CONFIGURACIONES BASE

## 📋 INSTRUCCIONES

Sigue estos pasos en orden:

### PASO 1: Crear estructura de carpetas

```bash
mkdir -p reporter/backend/data
mkdir -p reporter/backend/db/init
mkdir -p reporter/backend/tests
mkdir -p reporter/electron
mkdir -p reporter/frontend/src/components/ui
mkdir -p reporter/frontend/src/pages
mkdir -p reporter/frontend/src/services
mkdir -p reporter/frontend/src/locales
mkdir -p reporter/frontend/src/lib
mkdir -p reporter/frontend/src/types
mkdir -p reporter/frontend/src/hooks
mkdir -p reporter/frontend/public
mkdir -p reporter/frontend/plugins/health-check
mkdir -p reporter/memory
mkdir -p reporter/test_reports/pytest
mkdir -p reporter/tests
mkdir -p reporter/build
mkdir -p reporter/release

cd reporter
```

---

## ARCHIVO: `.gitignore`

```gitignore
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
```

---

## ARCHIVO: `package.json` (ROOT)

```json
{
  "name": "reporter-desktop",
  "private": true,
  "version": "0.9.0",
  "main": "electron/main.mjs",
  "description": "Reporter Desktop con Electron + PGlite para operación local y evolución multiusuario.",
  "scripts": {
    "frontend:dev": "npm run dev --prefix frontend",
    "frontend:build": "npm run build --prefix frontend",
    "desktop:dev": "concurrently -k \\"npm run frontend:dev\\" \\"wait-on http://localhost:5173 && cross-env ELECTRON_DEV_URL=http://localhost:5173 electron .\\"",
    "desktop:start": "electron .",
    "dist:win": "npm run frontend:build && electron-builder --win nsis",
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
      "backend/data/**/*",
      "backend/package.json",
      "backend/node_modules/**/*"
    ],
    "extraResources": [],
    "asar": false,
    "asarUnpack": [
      "backend/node_modules/@electric-sql/pglite/**/*"
    ],
    "win": {
      "target": [
        {
          "target": "nsis",
          "arch": [
            "x64"
          ]
        }
      ],
      "sign": null,
      "verifyUpdateCodeSignature": false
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
```

---

## ARCHIVO: `vercel.json`

```json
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
```

---

## ARCHIVO: `backend/package.json`

```json
{
  "name": "reporter-backend",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "node --watch server.js",
    "start": "node server.js",
    "start:desktop": "node desktop-server.js"
  },
  "dependencies": {
    "@electric-sql/pglite": "^0.2.17",
    "bcryptjs": "^3.0.3",
    "cors": "^2.8.5",
    "dotenv": "^17.4.1",
    "express": "^4.19.2",
    "jsonwebtoken": "^9.0.3",
    "openai": "^6.33.0",
    "pg": "^8.12.0",
    "reporter-desktop": "file:..",
    "zod": "^3.23.8"
  }
}
```

---

## ARCHIVO: `backend/.env` (CREAR Y EDITAR)

```bash
# OpenAI Configuration
OPENAI_API_KEY=sk-tu-api-key-aqui
OPENAI_MODEL=gpt-4o
BELLA_MAX_TOKENS=1500
BELLA_TEMPERATURE=0.7

# Server Configuration
PORT=3001
NODE_ENV=development

# CORS
CORS_ORIGIN=*

# JWT
JWT_SECRET=reporter-secret-key-change-in-production-2026

# OSM Configuration
OSM_BARRIOS_ENABLED=true
GEO_CACHE_TTL_HOURS=720
OSM_OVERPASS_URL=https://overpass-api.de/api/interpreter
OSM_USER_AGENT=reporter-local/1.0 (local dev)
```

**⚠️ IMPORTANTE:** Reemplaza `sk-tu-api-key-aqui` con tu OpenAI API Key real

---

## ARCHIVO: `backend/.env.example`

```bash
PORT=3001
DATABASE_URL=postgres://ehs_user:ehs_pass@localhost:5432/ehs_security
CORS_ORIGIN=http://localhost:5173

# Barrios (Opción C)
# Manual + OSM (Overpass) con cache en Postgres
OSM_BARRIOS_ENABLED=true
GEO_CACHE_TTL_HOURS=720
OSM_OVERPASS_URL=https://overpass-api.de/api/interpreter
OSM_USER_AGENT=loreal-ehs-security-local/1.0 (local dev)
```

---

## ARCHIVO: `backend/railway.json`

```json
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
```

---

## ARCHIVO: `backend/Procfile`

```
web: node desktop-server.js
```

---

## ARCHIVO: `frontend/package.json`

```json
{
  "name": "reporter-frontend",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "start": "vite --host 0.0.0.0 --port 3000",
    "build": "vite build",
    "lint": "eslint .",
    "preview": "vite preview",
    "typecheck": "tsc --noEmit -p tsconfig.app.json"
  },
  "dependencies": {
    "date-fns": "^4.1.0",
    "http-proxy": "^1.18.1",
    "i18next": "^26.0.3",
    "i18next-browser-languagedetector": "^8.2.1",
    "jspdf": "^4.1.0",
    "jspdf-autotable": "^5.0.7",
    "lucide-react": "^0.344.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "react-hot-toast": "^2.6.0",
    "react-i18next": "^17.0.2",
    "react-is": "^19.2.4",
    "react-router-dom": "^7.14.0",
    "recharts": "^3.7.0",
    "reporter-desktop": "file:.."
  },
  "devDependencies": {
    "@eslint/js": "^9.9.1",
    "@types/react": "^18.3.5",
    "@types/react-dom": "^18.3.0",
    "@vitejs/plugin-react": "^4.3.1",
    "autoprefixer": "^10.4.18",
    "eslint": "^9.9.1",
    "eslint-plugin-react-hooks": "^5.1.0-rc.0",
    "eslint-plugin-react-refresh": "^0.4.11",
    "globals": "^15.9.0",
    "postcss": "^8.4.35",
    "tailwindcss": "^3.4.1",
    "typescript": "^5.5.3",
    "typescript-eslint": "^8.3.0",
    "vite": "^5.4.2"
  }
}
```

---

## ARCHIVO: `frontend/.env`

```bash
VITE_API_BASE_URL=http://localhost:3001
```

---

## ARCHIVO: `frontend/.env.production`

```bash
VITE_API_BASE_URL=http://localhost:3001
```

---

## ARCHIVO: `frontend/.env.production.example`

```bash
# Frontend Environment Variables - Production Template
# Copy this file and fill in your actual values

# Backend API URL
# This should point to your Railway backend URL
VITE_API_BASE_URL=https://your-backend-name.up.railway.app
```

---

## ARCHIVO: `memory/test_credentials.md`

```markdown
# Test Credentials

## Admin Account
- **Email:** admin@reporter.cl
- **Password:** Admin123
- **Role:** admin

## Notes
- This account is created automatically when the backend starts
- Password is hashed with bcrypt
- JWT token expires after 7 days
```

---

## ✅ PASO 2: Instalar Dependencias ROOT

Después de crear todos los archivos de configuración:

```bash
cd reporter
npm install
```

---

## 📌 SIGUIENTE ARCHIVO

Continúa con: **`02_BACKEND_MIDDLEWARES.md`**

Este archivo contiene los middlewares de autenticación y error handling del backend.
