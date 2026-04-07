# REPORTER - PARTE 2: BACKEND COMPLETO

## ARCHIVOS BACKEND

### 2.1 `backend/package.json`
**Ruta:** `reporter/backend/package.json`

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

### 2.2 `backend/.env`
**Ruta:** `reporter/backend/.env`

```bash
# OpenAI Configuration
OPENAI_API_KEY=sk-REEMPLAZAR-CON-TU-API-KEY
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

**⚠️ IMPORTANTE:** Reemplaza `sk-REEMPLAZAR-CON-TU-API-KEY` con tu OpenAI API Key real

---

### 2.3 `backend/.env.example`
**Ruta:** `reporter/backend/.env.example`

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

### 2.4 `backend/Procfile`
**Ruta:** `reporter/backend/Procfile`

```
web: node desktop-server.js
```

---

### 2.5 `backend/railway.json`
**Ruta:** `reporter/backend/railway.json`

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

### 2.6 `backend/authMiddleware.js`
**Ruta:** `reporter/backend/authMiddleware.js`

**Ver archivo:** `02_BACKEND_MIDDLEWARES.md` (ya creado anteriormente)

---

### 2.7 `backend/errorMiddleware.js`
**Ruta:** `reporter/backend/errorMiddleware.js`

**Ver archivo:** `02_BACKEND_MIDDLEWARES.md` (ya creado anteriormente)

---

### 2.8 `backend/bella-tools.js`
**Ruta:** `reporter/backend/bella-tools.js`

**Ver archivo:** `02_BACKEND_MIDDLEWARES.md` (ya creado anteriormente)

---

### 2.9 `backend/desktop-server.js` (ARCHIVO PRINCIPAL - 2458 LÍNEAS)
**Ruta:** `reporter/backend/desktop-server.js`

⚠️ **Este archivo es demasiado grande para incluir inline. Ver archivo separado: `PARTE_2B_DESKTOP_SERVER.txt`**

El archivo `desktop-server.js` será generado por el script PowerShell desde el proyecto fuente.

**Contenido:** Servidor Express completo con:
- PGlite database initialization
- Authentication endpoints (`/api/auth/login`)
- BELLA chat endpoint (`/api/chat/bella`)
- Incidents CRUD (`/api/incidents/*`)
- Corrective actions CRUD (`/api/actions/*`)
- Analytics endpoints (`/api/analytics/*`)
- Sites/regions endpoints (`/api/sites/*`)
- Health check (`/api/health`)

---

### 2.10 Archivos de datos (backend/data/)

#### `backend/data/chile_admin_2018.json`
**Tamaño:** ~200KB  
**Contenido:** Regiones, provincias y comunas de Chile

**Este archivo debe ser copiado desde el proyecto fuente o generado manualmente**

Estructura básica:
```json
{
  "regions": [...],
  "provinces": [...],
  "comunas": [...]
}
```

#### `backend/data/barrios_manual.json`
**Tamaño:** ~5KB  
**Contenido:** Barrios manuales por comuna

```json
{
  "13101": ["Centro Histórico", "Barrio Lastarria", "Barrio Bellas Artes"],
  "13102": ["Patronato", "Recoleta", "Cementerios"]
}
```

---

## ✅ PARTE 2 COMPLETA

**Archivos backend creados:**
- `package.json`
- `.env` y `.env.example`
- `Procfile` y `railway.json`
- `authMiddleware.js`
- `errorMiddleware.js`
- `bella-tools.js`
- `desktop-server.js` (pendiente de copiar)
- `data/chile_admin_2018.json` (pendiente de copiar)
- `data/barrios_manual.json` (pendiente de copiar)

**SIGUIENTE:** PARTE 3 - FRONTEND COMPLETO
