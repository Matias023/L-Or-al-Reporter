# 📦 REPORTER DESKTOP - README

## 🎯 Descripción

REPORTER es una plataforma de seguridad operacional con capacidades de:
- Autenticación JWT
- Dashboard en tiempo real
- BELLA (Asistente IA con OpenAI GPT-4o)
- Mesa Operativa
- Analytics
- Soporte multilenguaje (Español/Inglés)

---

## 💻 Requisitos del Sistema

### Para desarrollo:
- Node.js 18+ o 20+
- npm o yarn
- 4GB RAM mínimo
- Windows, macOS, o Linux

### Para producción (Desktop .exe):
- Windows 10 o superior
- 4GB RAM mínimo
- 500MB espacio en disco

---

## 🚀 Instalación y Ejecución

### Opción 1: Desarrollo Local

```bash
# 1. Clonar repositorio o descomprimir ZIP
cd reporter

# 2. Instalar dependencias backend
cd backend
npm install
cd ..

# 3. Instalar dependencias frontend
cd frontend
npm install
cd ..

# 4. Iniciar backend (en una terminal)
cd backend
node desktop-server.js

# 5. Iniciar frontend (en otra terminal)
cd frontend
npm run dev

# 6. Abrir navegador
http://localhost:5173
```

### Opción 2: Build de Producción (Web)

```bash
# 1. Build del frontend
cd frontend
npm run build

# 2. Los archivos estarán en frontend/dist/
# Servir con cualquier servidor estático

# 3. Backend
cd backend
node desktop-server.js
```

### Opción 3: Electron Desktop (Windows)

**Nota:** La generación del .exe requiere un entorno Windows o wine en Linux.

```bash
# 1. Build del frontend
cd frontend
npm run build

# 2. Build de Electron (en Windows)
cd ..
npm run electron:build

# 3. El ejecutable estará en: release/Reporter Setup.exe
```

---

## 🔐 Credenciales de Acceso

### Usuario Administrador
- **Email:** `admin@reporter.cl`
- **Contraseña:** `Admin123`

---

## 🌐 Variables de Entorno

### Backend (`/backend/.env`)
```bash
OPENAI_API_KEY=tu-api-key-aqui
OPENAI_MODEL=gpt-4o
BELLA_MAX_TOKENS=1500
BELLA_TEMPERATURE=0.7
PORT=3001
JWT_SECRET=tu-secret-jwt-seguro
CORS_ORIGIN=*
MONGO_URL=mongodb://localhost:27017/reporter
```

### Frontend (`/frontend/.env`)
```bash
VITE_API_BASE_URL=http://localhost:3001
```

### Frontend Producción (`/frontend/.env.production`)
```bash
VITE_API_BASE_URL=http://localhost:3001
```

---

## 📁 Estructura del Proyecto

```
reporter/
├── backend/               # API Express + PGlite
│   ├── desktop-server.js  # Servidor principal
│   ├── authMiddleware.js  # Autenticación JWT
│   ├── errorMiddleware.js # Manejo de errores
│   ├── bella-tools.js     # Herramientas BELLA
│   └── .env               # Variables de entorno
│
├── frontend/              # React + Vite
│   ├── src/
│   │   ├── components/    # Componentes React
│   │   ├── pages/         # Páginas (Login, etc.)
│   │   ├── services/      # API services
│   │   ├── locales/       # Traducciones (ES/EN)
│   │   └── i18n.ts        # Config multilenguaje
│   └── dist/              # Build de producción
│
├── electron/              # Electron wrapper
│   └── main.mjs           # Entry point Electron
│
└── package.json           # Scripts de build
```

---

## 🛠️ Comandos Útiles

### Desarrollo
```bash
# Backend solo
cd backend && node desktop-server.js

# Frontend solo
cd frontend && npm run dev

# Electron en desarrollo
npm run desktop:dev
```

### Producción
```bash
# Build frontend
npm run frontend:build

# Build Electron (Windows)
npm run electron:build
```

### Testing
```bash
# Backend health check
curl http://localhost:3001/api/health

# Login
curl -X POST http://localhost:3001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@reporter.cl","password":"Admin123"}'
```

---

## 🌍 Multilanguage

La aplicación soporta Español e Inglés:

1. **Toggle de idioma:** Disponible en Login y Dashboard (esquina superior derecha)
2. **Persistencia:** El idioma seleccionado se guarda en localStorage
3. **Detección automática:** Si no hay idioma guardado, usa el idioma del navegador
4. **BELLA bilingüe:** El asistente responde en el idioma activo

---

## 🐛 Troubleshooting

### Backend no inicia
- Verifica que el puerto 3001 esté libre
- Revisa `/backend/.env` y asegura que OPENAI_API_KEY esté configurado
- Revisa logs: `cd backend && node desktop-server.js`

### Frontend no conecta con backend
- Verifica que `VITE_API_BASE_URL` en `/frontend/.env` apunte a `http://localhost:3001`
- Verifica que el backend esté corriendo

### BELLA no responde
- Verifica que `OPENAI_API_KEY` esté configurado en `/backend/.env`
- Revisa logs del backend para errores de OpenAI
- Verifica quota de OpenAI

### Login falla
- Credenciales correctas: `admin@reporter.cl` / `Admin123`
- Revisa que JWT_SECRET esté configurado en backend
- Limpia localStorage del navegador

### Pantalla blanca en Electron
- Verifica que el frontend esté compilado: `cd frontend && npm run build`
- Revisa logs de Electron

---

## ⚠️ Limitaciones Conocidas

### Electron .exe
- **Generación:** Requiere Windows o wine en Linux
- **Arquitectura:** Actualmente arm64 no soportado directamente
- **Alternativa:** Usar web build (frontend/dist + backend)

### BELLA
- Requiere OpenAI API key válida
- Respuestas dependen de quota de OpenAI
- El idioma de respuesta puede variar según el prompt del usuario (comportamiento natural de LLM)

### Base de Datos
- PGlite (embedded PostgreSQL) para entorno local
- Los datos se guardan en la carpeta del usuario en Electron
- En web: datos en memoria (se pierden al recargar)

---

## 🚀 Deploy en Producción

### Vercel (Frontend)
1. Conectar repositorio GitHub
2. Framework Preset: Vite
3. Build Command: `cd frontend && npm install && npm run build`
4. Output Directory: `frontend/dist`
5. Variable: `VITE_API_BASE_URL` → URL de Railway

### Railway (Backend)
1. Conectar repositorio GitHub
2. Root Directory: `backend`
3. Build Command: `npm install`
4. Start Command: `node desktop-server.js`
5. Variables: OPENAI_API_KEY, JWT_SECRET, CORS_ORIGIN, etc.

**Documentación completa:** Ver `/DEPLOY_GUIDE.md`

---

## 📞 Soporte

Para problemas o preguntas:
1. Revisa esta documentación
2. Revisa `/DEPLOY_GUIDE.md`
3. Revisa `/DEPLOY_VALIDATION_REPORT.md`
4. Revisa logs de backend y frontend

---

## 🎉 Características Implementadas

- ✅ **Autenticación JWT** (DÍA 1)
- ✅ **Configuración de Deploy** (DÍA 2)
- ✅ **Manejo de Errores** (DÍA 3)
- ✅ **Multilanguage ES/EN** (DÍA 4)
- ✅ **Desktop (documentado)** (DÍA 5)

---

**Versión:** 1.0.0  
**Última actualización:** Abril 2026  
**Plataforma:** REPORTER - Operational Security Platform
