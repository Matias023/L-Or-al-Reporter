# Reporter + bella.v1

## Qué trae esta versión
- Reporter verde como base principal.
- Botón **bella.v1** al lado de **Generar reporte**.
- Vista completa de bella.v1 con botón **Reporter** para volver.
- Backend de Bella conectado a datos reales del sistema.
- Sin base `.pglite` preempaquetada para evitar el error de arranque por locks viejos.

## Cómo correrlo
### Backend
En la carpeta `backend`:
```powershell
npm install
npm run start:desktop
```

### Frontend
En la carpeta `frontend`:
```powershell
npm install
npm run dev
```

## Nota
El backend ahora guarda su base local en una carpeta de runtime del usuario y limpia locks comunes de PGlite al arrancar.
