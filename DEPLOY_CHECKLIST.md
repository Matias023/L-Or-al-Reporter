# ✅ CHECKLIST DE DEPLOY - REPORTER

## PRE-DEPLOY

### Validación Local
- [x] DÍA 1 completado y funcional
- [x] Login/Logout funciona localmente
- [x] BELLA responde correctamente
- [x] Mesa Operativa carga
- [x] Analytics muestra datos
- [ ] Build frontend exitoso: `cd /app/frontend && yarn build`
- [ ] Build verificado: `ls /app/frontend/dist` muestra archivos

---

## BACKEND DEPLOY (Railway)

### Preparación
- [ ] Archivos de configuración presentes:
  - [ ] `/app/backend/Procfile`
  - [ ] `/app/backend/railway.json`
  - [ ] `/app/backend/package.json`

### Deploy
- [ ] Repositorio subido a GitHub
- [ ] Proyecto creado en Railway
- [ ] Root directory configurado: `backend`
- [ ] Deploy exitoso (sin errores)

### Variables de Entorno (8 variables)
- [ ] `OPENAI_API_KEY` (copiar de `/app/backend/.env`)
- [ ] `OPENAI_MODEL` = `gpt-4o`
- [ ] `BELLA_MAX_TOKENS` = `1500`
- [ ] `BELLA_TEMPERATURE` = `0.7`
- [ ] `PORT` = `3001`
- [ ] `JWT_SECRET` (generar nuevo con crypto, 64+ chars)
- [ ] `CORS_ORIGIN` = `*` (temporal, cambiar después)
- [ ] `MONGO_URL` = `mongodb://localhost:27017/reporter`

### Verificación Backend
- [ ] URL de Railway obtenida: `https://_______.up.railway.app`
- [ ] Health check funciona:
  ```bash
  curl https://TU-URL.up.railway.app/api/health
  # Debe retornar: {"ok":true}
  ```
- [ ] No hay errores en logs de Railway

---

## FRONTEND DEPLOY (Vercel)

### Preparación
- [ ] Archivos de configuración presentes:
  - [ ] `/app/vercel.json`
  - [ ] `/app/frontend/package.json`

### Deploy
- [ ] Repositorio subido a GitHub (mismo que backend)
- [ ] Proyecto creado en Vercel
- [ ] Framework Preset: Vite
- [ ] Build Command: `cd frontend && yarn install && yarn build`
- [ ] Output Directory: `frontend/dist`
- [ ] Deploy exitoso (sin errores)

### Variables de Entorno (1 variable)
- [ ] `VITE_API_BASE_URL` = URL de Railway del paso anterior
  ```
  https://TU-BACKEND.up.railway.app
  ```

### Re-deploy
- [ ] Variable agregada
- [ ] Re-deploy realizado para aplicar variable

### Verificación Frontend
- [ ] URL de Vercel obtenida: `https://_______.vercel.app`
- [ ] Página carga sin errores 404/500
- [ ] Redirige a `/login` automáticamente
- [ ] No hay errores en consola del navegador (F12)

---

## INTEGRACIÓN BACKEND ↔ FRONTEND

### Actualizar CORS
- [ ] Volver a Railway → Variables
- [ ] Actualizar `CORS_ORIGIN`:
  ```
  Antes: *
  Ahora: https://TU-APP.vercel.app
  ```
- [ ] Guardar (Railway re-deploya automáticamente)
- [ ] Esperar 1-2 minutos

### Verificación E2E
- [ ] Login test desde API:
  ```bash
  curl -X POST https://TU-BACKEND.railway.app/api/auth/login \
    -H "Content-Type: application/json" \
    -H "Origin: https://TU-APP.vercel.app" \
    -d '{"email":"admin@reporter.cl","password":"Admin123"}'
  ```
  - [ ] Retorna: `{"success":true,"token":"..."}`

### Test Manual Completo
- [ ] Abrir `https://TU-APP.vercel.app` en navegador
- [ ] **Login**: 
  - [ ] Email: `admin@reporter.cl`
  - [ ] Password: `Admin123`
  - [ ] Login exitoso (no error CORS)
- [ ] **Dashboard**:
  - [ ] Vista ejecutiva carga
  - [ ] KPIs visibles
  - [ ] Gráficos renderizan
- [ ] **BELLA**:
  - [ ] Click en botón "bella.v1"
  - [ ] Chat abre
  - [ ] Enviar mensaje: "Hola"
  - [ ] BELLA responde (OpenAI funcional)
- [ ] **Mesa Operativa**:
  - [ ] Tab "Mesa Operativa" carga
  - [ ] Mapa visible
  - [ ] Incidentes se muestran
- [ ] **Analytics**:
  - [ ] Tab "Analytics" carga
  - [ ] KPIs se muestran
  - [ ] Gráficos renderizados
- [ ] **Logout**:
  - [ ] Click en botón "Salir"
  - [ ] Redirige a `/login`
  - [ ] No puede acceder a dashboard sin login

---

## SEGURIDAD POST-DEPLOY

### Validación de Seguridad
- [ ] `JWT_SECRET` es diferente al de desarrollo
- [ ] `JWT_SECRET` tiene 64+ caracteres
- [ ] `CORS_ORIGIN` NO es `*` en producción
- [ ] `CORS_ORIGIN` apunta al dominio exacto de Vercel
- [ ] `OPENAI_API_KEY` NO está expuesta en frontend
- [ ] Variables de entorno NO están en commits de Git

### Recomendaciones Aplicadas
- [ ] `.env` agregado a `.gitignore`
- [ ] `.env.production.example` creado para referencia
- [ ] Documentación de seguridad revisada en `DEPLOY_GUIDE.md`

---

## MONITOREO

### Railway
- [ ] Dashboard muestra métricas (CPU, RAM)
- [ ] Logs sin errores críticos
- [ ] Request rate razonable

### Vercel
- [ ] Analytics habilitado
- [ ] Deploy status: "Ready"
- [ ] No hay errores en logs

---

## TROUBLESHOOTING (si algo falla)

### Si hay error CORS:
1. Verificar `CORS_ORIGIN` en Railway
2. Debe ser EXACTAMENTE `https://tu-app.vercel.app` (sin `/` al final)
3. Re-deploy backend

### Si login falla:
1. Verificar `VITE_API_BASE_URL` en Vercel
2. Debe apuntar a Railway
3. Re-deploy frontend

### Si BELLA no responde:
1. Verificar `OPENAI_API_KEY` en Railway
2. Revisar logs: `railway logs`
3. Verificar quota OpenAI

---

## EVIDENCIA DE DEPLOY EXITOSO

### Screenshots Requeridos
- [ ] Railway dashboard mostrando deploy exitoso
- [ ] Vercel dashboard mostrando deploy exitoso
- [ ] Navegador en URL de producción mostrando login
- [ ] Navegador mostrando dashboard después de login
- [ ] BELLA respondiendo en producción

### Tests de Validación
- [ ] Health check retorna `{"ok":true}`
- [ ] Login retorna JWT token
- [ ] Dashboard carga con token válido
- [ ] No hay errores CORS en consola

---

## RESUMEN FINAL

**URLs de Producción:**
- Frontend: `https://_____________.vercel.app`
- Backend: `https://_____________.up.railway.app`

**Credenciales Admin:**
- Email: `admin@reporter.cl`
- Password: `Admin123`

**Estado:**
- [ ] ✅ Deploy completado sin errores
- [ ] ✅ Todas las funcionalidades validadas
- [ ] ✅ Seguridad verificada
- [ ] ✅ Monitoreo activo

---

**Fecha de Deploy:** _____________  
**Tiempo Total:** _____________ minutos  
**Deploy realizado por:** _____________

---

## NOTAS ADICIONALES

[Espacio para notas específicas del deploy]

---

**🎉 SI TODOS LOS CHECKBOXES ESTÁN MARCADOS: DEPLOY EXITOSO**
