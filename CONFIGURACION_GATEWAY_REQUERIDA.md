# CONFIGURACIÓN REQUERIDA PARA EL GATEWAY DE EMERGENT

## 🎯 PROBLEMA

El preview responde 403/502 porque el gateway de Emergent no está configurado para rutear correctamente al frontend.

---

## ✅ CONFIGURACIÓN DE LA APLICACIÓN (COMPLETADA)

### Frontend (Vite)
- **Puerto:** 3000
- **Host:** 0.0.0.0
- **Estado:** RUNNING

### Configuración HMR (vite.config.ts)
```typescript
server: {
  host: '0.0.0.0',
  port: 3000,
  hmr: {
    protocol: 'wss',
    host: 'b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com',
    port: 443,
    clientPort: 443
  },
  allowedHosts: [
    'b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com',
    '.preview.emergentcf.cloud',
    '.preview.emergentagent.com'
  ]
}
```

### Backend (Node.js)
- **Puerto:** 3001
- **API:** `/api/*`
- **Estado:** RUNNING

---

## 🔧 CONFIGURACIÓN REQUERIDA EN EL GATEWAY

### 1. Routing HTTP

**Request público:**
```
https://b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com
```

**Debe rutear a:**
```
http://localhost:3000
```

### 2. Routing WebSocket (HMR)

**Request público:**
```
wss://b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com
```

**Debe rutear a:**
```
ws://localhost:3000
```

### 3. Headers requeridos

```nginx
proxy_set_header Host $host;
proxy_set_header X-Real-IP $remote_addr;
proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
proxy_set_header X-Forwarded-Proto $scheme;

# WebSocket
proxy_set_header Upgrade $http_upgrade;
proxy_set_header Connection "upgrade";
proxy_http_version 1.1;

# No buffering (importante para HMR)
proxy_buffering off;
```

### 4. Configuración de ejemplo (nginx)

```nginx
server {
    listen 443 ssl;
    server_name b81d2a07-5fe7-44e0-8897-494f7fda948a.preview.emergentagent.com;

    # SSL config...

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto https;
        
        # WebSocket
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        
        proxy_buffering off;
        proxy_read_timeout 60s;
    }
}
```

---

## 📊 PUERTOS ACTUALES

| Servicio | Puerto | Accesible |
|----------|--------|-----------|
| Frontend (Vite) | 3000 | ✅ localhost |
| Backend (Node) | 3001 | ✅ localhost |
| MongoDB | 27017 | ✅ localhost |
| Emergent Plugins | 8010 | ❌ OCUPADO (no disponible) |

**Nota:** El puerto 8010 está ocupado por el sistema de plugins de Emergent y NO puede ser usado por el frontend.

---

## ✅ VALIDACIÓN LOCAL

```bash
# Frontend
$ curl http://localhost:3000
<!doctype html><html>...  ✅

# Backend
$ curl http://localhost:3001/api/health
{"ok":true}  ✅

# Assets de Vite
$ curl http://localhost:3000/@vite/client
import "/node_modules/vite/...  ✅
```

---

## ❌ SÍNTOMAS DEL PROBLEMA ACTUAL

1. **502 Bad Gateway** en assets de Vite
   - `/node_modules/.vite/deps/*`
   - Componentes `.tsx`

2. **WebSocket falla**
   - Intenta conectar a `wss://localhost:3000` (incorrecto)
   - Debería ser `wss://b81d2a07....preview.emergentagent.com`

3. **403 Forbidden** en request público

---

## 🎯 SOLUCIÓN REQUERIDA

**El gateway de Emergent debe:**
1. Rutear `https://b81d2a07...` → `http://localhost:3000`
2. Rutear `wss://b81d2a07...` → `ws://localhost:3000`
3. Pasar headers correctamente
4. Soportar WebSocket (para HMR de Vite)
5. No hacer buffering (para HMR en tiempo real)

---

## 📂 ARCHIVOS MODIFICADOS (EN LA APLICACIÓN)

1. `/app/frontend/vite.config.ts` - HMR configurado con dominio público
2. `/app/frontend/package.json` - Puerto 3000
3. `/etc/supervisor/conf.d/supervisord.conf` - Frontend puerto 3000

---

**LA APLICACIÓN ESTÁ CORRECTAMENTE CONFIGURADA.**
**EL PROBLEMA ES CONFIGURACIÓN DEL GATEWAY/INGRESS DE EMERGENT.**
