# 🚀 REPORTER - INSTRUCCIONES FINALES DE RECONSTRUCCIÓN

## 📦 ARCHIVOS NECESARIOS

Descarga TODOS estos archivos del sistema Emergent a una carpeta en tu PC:

### Archivos esenciales (REQUERIDOS):
```
1. GENERADOR_REPORTER_COMPLETO.ps1       ← Script PowerShell principal
2. BACKEND_desktop-server.js.txt         ← Servidor backend (2458 líneas)
3. BACKEND_DATA_chile_admin.json.txt     ← Datos regiones de Chile
4. BACKEND_DATA_barrios.json.txt         ← Datos barrios
5. FRONTEND_App.tsx.txt                  ← Componente principal React
6. FRONTEND_main.tsx.txt                 ← Entry point React
7. FRONTEND_Login.tsx.txt                ← Página de login
8. FRONTEND_i18n.ts.txt                  ← Configuración i18n
9. FRONTEND_ErrorBoundary.tsx.txt        ← Error boundary
10. FRONTEND_PrivateRoute.tsx.txt        ← Rutas protegidas
11. FRONTEND_LanguageToggle.tsx.txt      ← Toggle de idioma
12. FRONTEND_apiService.ts.txt           ← Cliente API
13. FRONTEND_locales_es.json.txt         ← Traducciones español
14. FRONTEND_locales_en.json.txt         ← Traducciones inglés
15. ELECTRON_main.mjs.txt                ← Electron main process
```

---

## ⚡ EJECUCIÓN RÁPIDA

### PASO 1: Preparar archivos
```powershell
# 1. Crea una carpeta vacía
mkdir C:\reporter-build
cd C:\reporter-build

# 2. Descarga/copia TODOS los archivos listados arriba a esta carpeta
# 3. Verifica que están todos (15 archivos .txt + 1 .ps1)
```

### PASO 2: Ejecutar generador
```powershell
# Abrir PowerShell como Administrador
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\GENERADOR_REPORTER_COMPLETO.ps1
```

El script creará la carpeta `reporter/` con el proyecto completo.

---

## 🔧 DESPUÉS DE GENERAR

### 1. Instalar dependencias (PRIMERA VEZ)
```powershell
cd reporter

# Backend
cd backend
npm install
cd ..

# Frontend
cd frontend
npm install
cd ..

# Root (Electron)
npm install
```

**⏱️ Tiempo:** 5-10 minutos (descarga ~500MB)

### 2. Configurar OpenAI API Key
Edita `reporter/backend/.env`:
```bash
OPENAI_API_KEY=sk-TU-API-KEY-REAL-AQUI
```

---

## 🚀 EJECUTAR EL SISTEMA

### Opción A: Desarrollo (2 terminales)

**Terminal 1 - Backend:**
```powershell
cd reporter/backend
node desktop-server.js
```

Deberías ver:
```
[PGlite] Inicializando base de datos...
[PGlite] Base de datos lista
[Auth] Admin user seeded
Backend listening on port 3001
```

**Terminal 2 - Frontend:**
```powershell
cd reporter/frontend
npm run dev
```

Deberías ver:
```
VITE ready in XXX ms
➜  Local:   http://localhost:5173/
```

### Opción B: Navegador

1. Abre: **http://localhost:5173**
2. Login:
   - Email: `admin@reporter.cl`
   - Password: `Admin123`
3. Explora el sistema:
   - Dashboard ejecutivo
   - Mesa Operativa (mapa)
   - Analytics
   - BELLA (asistente IA)
   - Historial

---

## 📦 GENERAR EJECUTABLE (.exe)

Una vez que el sistema funciona correctamente:

```powershell
cd reporter
npm run electron:build
```

**Resultado:**
- `reporter/release/Reporter Setup.exe` ← Instalador
- `reporter/release/win-unpacked/Reporter.exe` ← Ejecutable directo

**⏱️ Tiempo:** 5-10 minutos

---

## 🐛 SOLUCIÓN DE PROBLEMAS

### Backend no inicia
```powershell
# Ver logs detallados
cd backend
node desktop-server.js

# Verificar puerto 3001 libre
netstat -ano | findstr :3001

# Si está ocupado, cerrar proceso
taskkill /PID <PID> /F
```

### Frontend no carga
```powershell
# Limpiar cache
cd frontend
rm -r node_modules
npm install

# Verificar .env
cat .env
# Debe mostrar: VITE_API_BASE_URL=http://localhost:3001
```

### Error "Module not found"
```powershell
# Reinstalar dependencias
cd backend && rm -r node_modules && npm install
cd ../frontend && rm -r node_modules && npm install
cd .. && rm -r node_modules && npm install
```

### BELLA no responde
1. Verifica `backend/.env` tiene tu OpenAI API Key válida
2. Verifica balance de la API Key en https://platform.openai.com
3. Revisa logs del backend para errores de API

---

## 📊 ESTRUCTURA DEL PROYECTO GENERADO

```
reporter/
├── backend/
│   ├── desktop-server.js       ← API Express + PGlite
│   ├── authMiddleware.js       ← JWT authentication
│   ├── errorMiddleware.js      ← Error handling
│   ├── bella-tools.js          ← OpenAI tools
│   ├── data/
│   │   ├── chile_admin_2018.json
│   │   └── barrios_manual.json
│   ├── package.json
│   └── .env
│
├── frontend/
│   ├── src/
│   │   ├── App.tsx             ← Main app component
│   │   ├── main.tsx            ← Entry point
│   │   ├── i18n.ts             ← Internationalization
│   │   ├── pages/
│   │   │   └── Login.tsx
│   │   ├── components/
│   │   │   ├── ErrorBoundary.tsx
│   │   │   ├── PrivateRoute.tsx
│   │   │   └── LanguageToggle.tsx
│   │   ├── services/
│   │   │   └── apiService.ts
│   │   └── locales/
│   │       ├── es.json
│   │       └── en.json
│   ├── package.json
│   ├── vite.config.ts
│   └── .env
│
├── electron/
│   └── main.mjs                ← Electron wrapper
│
└── package.json                ← Root scripts
```

---

## ✅ VERIFICACIÓN

Para confirmar que todo funciona:

### Backend
```powershell
curl http://localhost:3001/api/health
# Respuesta: {"ok":true}
```

### Frontend
1. Abrir http://localhost:5173
2. Verificar que carga la página de login
3. Login con admin@reporter.cl / Admin123
4. Verificar que carga el dashboard

### BELLA (IA Assistant)
1. En el dashboard, buscar ícono de chat
2. Escribir: "¿Cuántos incidentes hay?"
3. BELLA debería responder con datos del sistema

---

## 🎯 PRÓXIMOS PASOS

1. ✅ Generar proyecto con script
2. ✅ Instalar dependencias
3. ✅ Configurar OpenAI API Key
4. ✅ Ejecutar backend + frontend
5. ✅ Verificar login y dashboards
6. ⏳ Generar .exe con `npm run electron:build`
7. ⏳ Deploy a Vercel/Railway (opcional)

---

## 📞 SOPORTE

Si encuentras problemas:
1. Verifica que Node.js 18+ esté instalado
2. Verifica que todos los 15 archivos .txt se descargaron
3. Verifica que las dependencias se instalaron correctamente
4. Revisa los logs del backend para errores específicos

---

**¡Listo para generar el proyecto!** 🚀

Ejecuta: `.\GENERADOR_REPORTER_COMPLETO.ps1`
