# Reporter Desktop

Esta versión prepara el proyecto para ejecutarse como aplicación de escritorio con Electron, sin Docker para el usuario final.

## Qué cambia
- Electron como shell desktop.
- Backend local embebido dentro de Electron.
- Persistencia local con PGlite (Postgres embebido) en `%LOCALAPPDATA%/Reporter/data`.
- Adjuntos en `%LOCALAPPDATA%/Reporter/attachments`.
- Frontend compilado desde `frontend/dist`.

## Requisitos de desarrollo
- Windows
- Node.js 20+
- npm

## Instalación inicial
```powershell
cd C:
uta\loreal-reporter-desktop
npm install --prefix backend
npm install --prefix frontend
npm install
```

## Probar en modo desarrollo (una sola orden)
```powershell
npm run desktop:dev
```

## Generar ejecutable instalable
```powershell
npm run dist:win
```

El instalador resultante queda en la carpeta `release`.

## Notas
- `backend/server.js` se mantiene para la versión antigua con PostgreSQL.
- `backend/desktop-server.js` es la versión adaptada al modo desktop.
