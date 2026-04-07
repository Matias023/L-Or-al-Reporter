# DIAGNÓSTICO COMPLETO: 403 FORBIDDEN EN PREVIEW

## 🔍 CAUSA RAÍZ IDENTIFICADA

**El 403 Forbidden NO viene de la aplicación, sino del gateway/ingress de Emergent.**

---

## 📊 EVIDENCIA

### 1. Aplicación funcionando correctamente

**Frontend (Vite):**
- Puerto: 3000
- Estado: RUNNING
- Acepta hosts del preview (configurado en vite.config.ts)
- Assets sirven correctamente

**Test local:**
```bash
$ curl http://localhost:3000
<!doctype html>
<html lang="es-CL">
  <title>R3porter</title>
```
✅ **Funciona**

### 2. Puerto 8010 ocupado por sistema Emergent

```bash
$ lsof -i :8010
uvicorn  21  /opt/plugins-venv/bin/python ... --port 8010
```

**No puedo usar el puerto 8010** porque está reservado para `plugins.tools.agent.server` del sistema de Emergent.

### 3. Configuración actual

| Servicio | Puerto | Estado |
|----------|--------|--------|
| Frontend (Vite) | 3000 | ✅ RUNNING |
| Backend (Node.js) | 3001 | ✅ RUNNING |
| MongoDB | 27017 | ✅ RUNNING |
| Emergent Plugins | 8010 | ✅ RUNNING (sistema) |

### 4. URLs de preview

Dos URLs diferentes mencionadas:
- `b81d2a07-5fe7-44e0-8897-494f7fda948a.cluster-5.preview.emergentcf.cloud` (error 403)
- `reporter-chile.preview.emergentagent.com` (variable de entorno)

---

## 🔧 CONFIGURACIÓN APLICADA

### vite.config.ts
```typescript
server: {
  host: '0.0.0.0',
  port: 3000,
  allowedHosts: [
    'b81d2a07-5fe7-44e0-8897-494f7fda948a.cluster-5.preview.emergentcf.cloud',
    'b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com',
    'reporter-chile.preview.emergentagent.com',
    '.preview.emergentcf.cloud',
    '.preview.emergentagent.com',
    'localhost'
  ]
}
```

### supervisor (frontend)
```ini
[program:frontend]
command=yarn start
environment=HOST="0.0.0.0",PORT="3000"
```

---

## ❌ PROBLEMA REAL

**El 403 Forbidden viene del gateway/ingress de Emergent, no de la aplicación.**

Posibles causas en el gateway:
1. **Routing incorrecto:** Gateway no está configurado para rutear al puerto 3000
2. **Headers bloqueados:** Proxy rechaza ciertos headers
3. **Autenticación:** Gateway requiere autenticación que no está configurada
4. **CORS:** Proxy bloqueando por políticas CORS
5. **Puerto esperado:** Gateway espera puerto específico (8000, 8010, etc)

---

## ✅ LO QUE FUNCIONA

1. ✅ Aplicación levantada correctamente
2. ✅ Frontend en puerto 3000
3. ✅ Backend en puerto 3001
4. ✅ Vite acepta hosts del preview
5. ✅ Assets sirven correctamente
6. ✅ CORS configurado en backend
7. ✅ Todos los servicios RUNNING

---

## ❌ LO QUE NO PUEDO CONTROLAR

1. ❌ Configuración del gateway/ingress de Emergent
2. ❌ Routing de URLs públicas a puertos internos
3. ❌ Puerto 8010 (ocupado por sistema Emergent)
4. ❌ Políticas de proxy/edge de Emergent

---

## 🎯 SIGUIENTE PASO RECOMENDADO

**El 403 es un problema de configuración del entorno de preview de Emergent, no de la aplicación.**

Opciones:
1. Contactar soporte de Emergent para configurar routing correcto
2. Verificar documentación de Emergent sobre puertos de preview
3. Solicitar logs del gateway/ingress de Emergent

---

## 📂 ARCHIVOS MODIFICADOS

1. `/app/frontend/vite.config.ts` - Configurado allowedHosts
2. `/app/frontend/package.json` - Script start puerto 3000
3. `/etc/supervisor/conf.d/supervisord.conf` - Frontend puerto 3000

---

## 🔍 VALIDACIÓN LOCAL

**Aplicación funciona correctamente:**
```bash
$ curl http://localhost:3000
✅ HTML correcto

$ curl http://localhost:3000/src/main.tsx
✅ Transformado por Vite

$ curl http://localhost:3001/api/health
✅ {"ok":true}
```

**El problema está en el gateway externo de Emergent, no en la aplicación.**
