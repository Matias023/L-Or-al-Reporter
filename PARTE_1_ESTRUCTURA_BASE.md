# REPORTER - RECONSTRUCCIÓN COMPLETA DEL PROYECTO

## PARTE 1: ESTRUCTURA BASE + CONFIGURACIONES ROOT

---

### 1.1 ESTRUCTURA COMPLETA DE CARPETAS

```
reporter/
├── backend/
│   ├── data/
│   ├── db/
│   │   └── init/
│   └── tests/
├── electron/
├── frontend/
│   ├── public/
│   ├── plugins/
│   │   └── health-check/
│   └── src/
│       ├── components/
│       │   └── ui/
│       ├── hooks/
│       ├── lib/
│       ├── locales/
│       ├── pages/
│       ├── services/
│       └── types/
├── memory/
├── test_reports/
│   └── pytest/
├── tests/
├── build/
└── release/
```

---

### 1.2 ARCHIVO: `.gitignore`
**Ruta:** `reporter/.gitignore`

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

### 1.3 ARCHIVO: `package.json` (ROOT)
**Ruta:** `reporter/package.json`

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
    "desktop:dev": "concurrently -k \"npm run frontend:dev\" \"wait-on http://localhost:5173 && cross-env ELECTRON_DEV_URL=http://localhost:5173 electron .\"",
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

### 1.4 ARCHIVO: `vercel.json`
**Ruta:** `reporter/vercel.json`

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

### 1.5 ARCHIVO: `memory/test_credentials.md`
**Ruta:** `reporter/memory/test_credentials.md`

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

### 1.6 ARCHIVO: `.gitkeep` (para carpetas vacías)
**Ruta:** `reporter/memory/.gitkeep`
**Contenido:** (archivo vacío)

**Ruta:** `reporter/test_reports/pytest/.gitkeep`
**Contenido:** (archivo vacío)

**Ruta:** `reporter/tests/.gitkeep`
**Contenido:** (archivo vacío)

**Ruta:** `reporter/build/.gitkeep`
**Contenido:** (archivo vacío)

---

## ✅ PARTE 1 COMPLETA

Archivos creados:
- `.gitignore`
- `package.json` (root)
- `vercel.json`
- `memory/test_credentials.md`
- `.gitkeep` files

**SIGUIENTE:** PARTE 2 - BACKEND COMPLETO
