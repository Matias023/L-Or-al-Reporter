# 📦 GUÍA DE DEPLOY - REPORTER

Esta guía contiene los pasos exactos para desplegar REPORTER en producción usando **Vercel (Frontend)** y **Railway (Backend)**.

---

## 🎯 Arquitectura de Deploy

```
┌─────────────────────────────────────────┐
│         USUARIO FINAL                    │
└──────────────┬──────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────┐
│   FRONTEND (Vercel)                      │
│   https://tu-app.vercel.app              │
│   - React + Vite build estático          │
│   - Routing SPA                          │
└──────────────┬───────────────────────────┘
               │ API Calls
               ▼
┌──────────────────────────────────────────┐
│   BACKEND (Railway)                      │
│   https://tu-backend.up.railway.app      │
│   - Node.js + Express                    │
│   - PGlite (embedded DB)                 │
│   - OpenAI API                           │
└──────────────────────────────────────────┘
```

---

## ⚙️ VARIABLES DE ENTORNO

### **Backend (Railway)**

Configurar en el panel de Railway > Variables:

```bash
# OpenAI API (BELLA 2.0)
OPENAI_API_KEY=sk-proj-tu-api-key-aqui

# Modelo OpenAI
OPENAI_MODEL=gpt-4o

# BELLA Configuration
BELLA_MAX_TOKENS=1500
BELLA_TEMPERATURE=0.7

# Puerto (Railway lo asigna automáticamente)
PORT=3001

# JWT Secret (generar uno fuerte en producción)
JWT_SECRET=tu-secret-jwt-ultra-seguro-aqui-cambiar-en-produccion

# CORS Origin (IMPORTANTE: Restringir en producción)
# Opción 1 (DESARROLLO): Aceptar todos los orígenes
CORS_ORIGIN=*

# Opción 2 (PRODUCCIÓN RECOMENDADA): Especificar dominio exacto
CORS_ORIGIN=https://tu-app.vercel.app

# MongoDB (no usado actualmente, pero presente en config)
MONGO_URL=mongodb://localhost:27017/reporter
```

**⚠️ IMPORTANTE - CORS en Producción:**

La configuración actual (`CORS_ORIGIN=*`) acepta peticiones de cualquier origen. Esto es práctico para desarrollo, pero en producción debes restringirlo:

```bash
# Cambiar de:
CORS_ORIGIN=*

# A (reemplaza con tu dominio real):
CORS_ORIGIN=https://reporter-chile.vercel.app
```

Si necesitas múltiples orígenes, modifica `/app/backend/desktop-server.js` línea 26:

```javascript
// Antes:
const corsOrigin = process.env.CORS_ORIGIN === 'false' ? false : '*';

// Después (múltiples orígenes):
const corsOrigin = process.env.CORS_ORIGIN 
  ? process.env.CORS_ORIGIN.split(',')
  : '*';
```

Y configura:
```bash
CORS_ORIGIN=https://app.ejemplo.com,https://admin.ejemplo.com
```

---

### **Frontend (Vercel)**

Configurar en Vercel > Settings > Environment Variables:

```bash
# URL del backend en Railway (reemplazar con tu URL real)
VITE_API_BASE_URL=https://tu-backend.up.railway.app
```

**Ejemplo real:**
```bash
VITE_API_BASE_URL=https://reporter-backend-production.up.railway.app
```

---

## 🚀 PASO 1: DEPLOY DEL BACKEND (Railway)

### 1.1 Preparar el proyecto

Asegúrate de tener los archivos de configuración:
- ✅ `/app/backend/Procfile` (creado)
- ✅ `/app/backend/railway.json` (creado)
- ✅ `/app/backend/package.json` (existente)

### 1.2 Deploy en Railway

**Opción A: Via CLI**

```bash
# Instalar Railway CLI
npm install -g @railway/cli

# Login
railway login

# Crear proyecto
railway init

# Deploy backend
cd /app/backend
railway up

# Ver logs
railway logs
```

**Opción B: Via GitHub (Recomendado)**

1. Sube el código a un repositorio de GitHub
2. Ve a [Railway](https://railway.app)
3. Click en "New Project" → "Deploy from GitHub repo"
4. Selecciona tu repositorio
5. Railway detectará automáticamente Node.js
6. Configura el **Root Directory**: `backend`
7. Railway usará `Procfile` y `railway.json` automáticamente

### 1.3 Configurar Variables de Entorno

En Railway Dashboard:

1. Click en tu proyecto → "Variables"
2. Agregar cada variable listada arriba (Backend section)
3. **IMPORTANTE**: Copiar `OPENAI_API_KEY` de `/app/backend/.env`
4. **IMPORTANTE**: Generar `JWT_SECRET` seguro:

```bash
# Generar JWT_SECRET seguro (ejecutar en terminal)
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

5. Configurar `CORS_ORIGIN` con tu dominio de Vercel (después del deploy frontend)

### 1.4 Verificar Deploy

Railway te dará una URL tipo: `https://reporter-backend-production.up.railway.app`

Verifica que funciona:

```bash
# Health check
curl https://tu-backend.up.railway.app/api/health

# Debe retornar: {"ok":true}
```

**⚠️ GUARDAR ESTA URL**, la necesitarás para el frontend.

---

## 🎨 PASO 2: DEPLOY DEL FRONTEND (Vercel)

### 2.1 Preparar el proyecto

Asegúrate de tener:
- ✅ `/app/vercel.json` (creado)
- ✅ Build exitoso local: `cd /app/frontend && yarn build`

### 2.2 Deploy en Vercel

**Opción A: Via CLI**

```bash
# Instalar Vercel CLI
npm install -g vercel

# Login
vercel login

# Deploy
cd /app
vercel

# Production deploy
vercel --prod
```

**Opción B: Via GitHub (Recomendado)**

1. Sube el código a GitHub
2. Ve a [Vercel](https://vercel.com)
3. Click "Add New Project" → "Import Git Repository"
4. Selecciona tu repositorio
5. Configuración automática (Vercel detecta Vite):
   - **Framework Preset**: Vite
   - **Root Directory**: `./` (raíz del proyecto)
   - **Build Command**: `cd frontend && yarn install && yarn build`
   - **Output Directory**: `frontend/dist`

### 2.3 Configurar Variables de Entorno

En Vercel Dashboard → Settings → Environment Variables:

```bash
# Nombre: VITE_API_BASE_URL
# Valor: https://tu-backend-railway.up.railway.app
# Apply to: Production, Preview, Development
```

**⚠️ IMPORTANTE**: Reemplaza con la URL real de Railway del Paso 1.4

### 2.4 Re-deploy con Variables

Después de agregar la variable:

1. Ve a "Deployments"
2. Click en el último deployment
3. "Redeploy" para aplicar las variables

### 2.5 Verificar Deploy

Vercel te dará una URL tipo: `https://reporter-chile.vercel.app`

Verifica:

1. Abre la URL en el navegador
2. Debe redirigir a `/login`
3. Login con: `admin@reporter.cl` / `Admin123`
4. Debe acceder al dashboard

---

## 🔄 PASO 3: CONECTAR FRONTEND ↔ BACKEND

### 3.1 Actualizar CORS en Railway

Ahora que tienes la URL de Vercel, vuelve a Railway:

1. Variables → `CORS_ORIGIN`
2. Cambiar de `*` a tu dominio de Vercel:
   ```
   https://reporter-chile.vercel.app
   ```
3. Guardar y Railway re-deployará automáticamente

### 3.2 Verificar Integración E2E

```bash
# Test desde tu máquina local
curl -X POST https://tu-backend.railway.app/api/auth/login \
  -H "Content-Type: application/json" \
  -H "Origin: https://tu-app.vercel.app" \
  -d '{"email":"admin@reporter.cl","password":"Admin123"}'

# Debe retornar token JWT
```

### 3.3 Test Manual Completo

1. Abre `https://tu-app.vercel.app`
2. Login con credenciales
3. Verifica que carga el dashboard
4. Prueba BELLA (chat IA)
5. Prueba Mesa Operativa
6. Prueba Analytics
7. Logout

---

## 📋 CHECKLIST POST-DEPLOY

### Backend (Railway)

- [ ] Deploy exitoso sin errores
- [ ] Health check responde: `GET /api/health` → `{"ok":true}`
- [ ] Variables de entorno configuradas (8 variables)
- [ ] `CORS_ORIGIN` configurado con dominio de Vercel
- [ ] `JWT_SECRET` fuerte generado (no usar el de ejemplo)
- [ ] `OPENAI_API_KEY` configurado
- [ ] Logs sin errores: `railway logs`

### Frontend (Vercel)

- [ ] Deploy exitoso sin errores
- [ ] `VITE_API_BASE_URL` apunta a Railway
- [ ] Build completa sin warnings críticos
- [ ] URL pública accesible
- [ ] Redirige a `/login` cuando no autenticado
- [ ] Login funciona con credenciales admin

### Integración E2E

- [ ] Login exitoso desde frontend
- [ ] Dashboard carga correctamente
- [ ] BELLA responde (OpenAI integrado)
- [ ] Mesa Operativa funcional
- [ ] Analytics muestra datos
- [ ] Logout funciona
- [ ] Sin errores CORS en consola del navegador

---

## 🛠️ COMANDOS ÚTILES

### Build Local (Antes de Deploy)

```bash
# Build frontend
cd /app/frontend
yarn build

# Verificar build
ls -lh dist/

# Servir build localmente (testing)
npx serve dist -p 8080
```

### Testing API en Producción

```bash
# Health check
curl https://tu-backend.railway.app/api/health

# Login test
curl -X POST https://tu-backend.railway.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@reporter.cl","password":"Admin123"}'

# Dashboard con token
TOKEN="tu-jwt-aqui"
curl https://tu-backend.railway.app/api/dashboard \
  -H "Authorization: Bearer $TOKEN"
```

### Ver Logs

```bash
# Railway
railway logs --tail

# Vercel
vercel logs
```

---

## ⚠️ TROUBLESHOOTING

### Error: CORS blocked

**Síntoma**: Error en consola del navegador:
```
Access to fetch at 'https://backend.railway.app' from origin 'https://app.vercel.app' 
has been blocked by CORS policy
```

**Solución**:
1. Verifica `CORS_ORIGIN` en Railway
2. Debe ser exactamente tu dominio de Vercel (sin `/` al final)
3. Redeploy backend en Railway

---

### Error: API calls fail with 401

**Síntoma**: Login funciona pero dashboard no carga

**Solución**:
1. Verifica que `JWT_SECRET` es el mismo en Railway
2. Limpia localStorage del navegador
3. Vuelve a hacer login

---

### Error: OpenAI API not working (BELLA)

**Síntoma**: BELLA no responde

**Solución**:
1. Verifica `OPENAI_API_KEY` en Railway
2. Revisa logs: `railway logs`
3. Verifica quota de OpenAI

---

### Error: Build fails en Vercel

**Síntoma**: Deploy falla en el paso de build

**Solución**:
1. Verifica `Build Command` en Vercel settings:
   ```
   cd frontend && yarn install && yarn build
   ```
2. Verifica `Output Directory`: `frontend/dist`
3. Revisa logs de build en Vercel dashboard

---

## 🔐 SEGURIDAD EN PRODUCCIÓN

### Checklist de Seguridad

- [ ] `JWT_SECRET` generado con crypto (64+ caracteres)
- [ ] `CORS_ORIGIN` restringido a dominio específico (NO `*`)
- [ ] `OPENAI_API_KEY` nunca expuesta en frontend
- [ ] Variables de entorno NO committeadas en Git
- [ ] Credenciales admin cambiadas (opcional para futuras versiones)

### Generar JWT_SECRET Seguro

```bash
# Opción 1: Node.js
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"

# Opción 2: OpenSSL
openssl rand -hex 64

# Opción 3: Python
python3 -c "import secrets; print(secrets.token_hex(64))"
```

---

## 📊 MONITOREO POST-DEPLOY

### Railway

- Dashboard → Metrics: CPU, RAM, Request rate
- Logs en tiempo real: `railway logs --tail`

### Vercel

- Analytics → Performance
- Logs → Ver errores en tiempo real

---

## 🎯 RESUMEN RÁPIDO

**Para desplegar desde cero:**

1. **Backend (Railway)**:
   - Deploy desde GitHub
   - Configurar 8 variables de entorno
   - Anotar URL generada

2. **Frontend (Vercel)**:
   - Deploy desde GitHub
   - Configurar `VITE_API_BASE_URL` con URL de Railway
   - Anotar URL generada

3. **Conectar**:
   - Actualizar `CORS_ORIGIN` en Railway con URL de Vercel
   - Test E2E manual

**Tiempo estimado**: 15-20 minutos

---

## 📞 SOPORTE

Si encuentras problemas:

1. Revisa logs (Railway y Vercel)
2. Verifica variables de entorno
3. Revisa sección Troubleshooting
4. Verifica que DÍA 1 funciona localmente

---

## ✅ VALIDACIÓN FINAL

Una vez desplegado, verifica esta checklist:

```bash
# 1. Backend health
curl https://tu-backend.railway.app/api/health
# Debe retornar: {"ok":true}

# 2. Login endpoint
curl -X POST https://tu-backend.railway.app/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@reporter.cl","password":"Admin123"}'
# Debe retornar: {"success":true,"token":"..."}

# 3. Frontend accesible
# Abrir en navegador: https://tu-app.vercel.app
# Debe mostrar login

# 4. E2E flow
# Login → Dashboard → BELLA → Mesa Operativa → Analytics → Logout
```

**Si todas las verificaciones pasan: ✅ DEPLOY EXITOSO**

---

## 📝 VARIABLES DE ENTORNO - TEMPLATE

### `.env.backend.production` (Para Railway)

```bash
OPENAI_API_KEY=sk-proj-CAMBIAR-POR-TU-KEY
OPENAI_MODEL=gpt-4o
BELLA_MAX_TOKENS=1500
BELLA_TEMPERATURE=0.7
PORT=3001
JWT_SECRET=GENERAR-CON-CRYPTO-RANDOMYTES-64
CORS_ORIGIN=https://tu-app.vercel.app
MONGO_URL=mongodb://localhost:27017/reporter
```

### `.env.frontend.production` (Para Vercel)

```bash
VITE_API_BASE_URL=https://tu-backend.up.railway.app
```

---

**🎉 FIN DE LA GUÍA DE DEPLOY**

Esta guía fue creada como parte del **DÍA 2** del plan de desarrollo ultra-acelerado de REPORTER.
