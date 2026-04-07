# 🔍 DIAGNÓSTICO: Problema Territorial Actual (Fase 4)

## ❌ PROBLEMAS IDENTIFICADOS

### 1. **Hardcoding en Frontend (`SantiagoSecurityHub.tsx`)**

#### Constantes Hardcodeadas de Santiago:
```typescript
// Línea 82-83: Centro del mapa hardcodeado
const SANTIAGO_VIEW_CENTER: [number, number] = [-33.4489, -70.6693];
const SANTIAGO_VIEW_ZOOM = 11;

// Líneas 37-80: Sitios hardcodeados solo de Santiago
const SITE_META: Record<SiteCode, {...}> = {
  '13101': { label: 'Santiago Centro', center: [-33.4489, -70.6693], ... },
  '13119': { label: 'Providencia', center: [-33.4307, -70.6158], ... },
  '13114': { label: 'Las Condes', center: [-33.4188, -70.6011], ... },
  '13123': { label: 'Vitacura', center: [-33.3833, -70.5750], ... },
  '13132': { label: 'Lo Barnechea', center: [-33.3528, -70.5170], ... },
  '13401': { label: 'San Bernardo', center: [-33.5925, -70.6994], ... },
};
```

**Uso en código**:
- Línea 263: `setMapFocus({ center: SANTIAGO_VIEW_CENTER, zoom: SANTIAGO_VIEW_ZOOM, label: 'Santiago' });`
- Línea 285: `setMapFocus({ center: SANTIAGO_VIEW_CENTER, zoom: 15, label: query });`
- Línea 236: `center: SITE_META['13101'].center`
- Línea 248: `const selectedSiteMeta = SITE_META[selectedSite];`
- Línea 565: `(Object.keys(SITE_META) as SiteCode[]).forEach(...)`

**Impacto**: 
- ❌ La aplicación solo funciona con comunas de Santiago
- ❌ No se pueden agregar sitios de otras regiones sin modificar código
- ❌ El mapa siempre centra en Santiago

---

### 2. **Hardcoding en Backend (`desktop-server.js`)**

#### Lista estática de sitios:
```javascript
// Línea 701-707: Sitios hardcodeados
const GEOFENCE_SITES = [
  { key: 'santiago_centro', comuna_code: '13101', site_name: 'Santiago Centro' },
  { key: 'providencia', comuna_code: '13119', site_name: 'Providencia' },
  { key: 'las_condes', comuna_code: '13114', site_name: 'Las Condes' },
  { key: 'vitacura', comuna_code: '13123', site_name: 'Vitacura' },
  { key: 'san_bernardo', comuna_code: '13401', site_name: 'San Bernardo' }
];
```

**Uso**: Endpoint `/api/geofencing/summary` (línea 773) itera sobre `GEOFENCE_SITES`

**Impacto**:
- ❌ No hay endpoint para obtener sitios dinámicamente
- ❌ Nuevas comunas requieren modificar código

---

### 3. **✅ Datos en DB: Estructura Correcta**

**Incidentes actuales tienen estructura completa**:
```json
{
  "comuna_code": "13401",
  "region_code": "13",
  "province_code": "134",
  "region": "Metropolitana de Santiago",
  "province": "Maipo",
  "comuna": "San Bernardo",
  "barrio": "Centro"
}
```

**Comunas en DB**:
- `13114` (Las Condes)
- `13401` (San Bernardo)

✅ **Los datos YA TIENEN** `region_code` y `province_code` normalizados  
✅ **La estructura territorial está completa**

---

## 🎯 SOLUCIÓN A IMPLEMENTAR

### Backend:

1. **Crear función `deriveGeoCodes(comuna_code)`**
   - Input: código de comuna (ej: `13101`)
   - Output: `{region_code, province_code, region, province, comuna}`
   - Usa estructura real de Chile

2. **Crear endpoint `GET /api/sites/available`**
   - Consulta comunas únicas en `incidents`
   - Para cada comuna, deriva geo codes
   - Retorna sitios disponibles con coordenadas y metadata

3. **Script de migración** (ya no es necesario)
   - Los datos ya están normalizados ✅

### Frontend:

1. **Eliminar constantes hardcodeadas**
   - Remover `SANTIAGO_VIEW_CENTER`
   - Remover `SITE_META` estático

2. **Cargar sitios dinámicamente**
   - Fetch desde `/api/sites/available`
   - Calcular centro del mapa basado en sitios disponibles
   - Renderizar sitios dinámicamente

3. **Mantener compatibilidad**
   - Preservar funcionalidad de BELLA, Mesa Operativa, Analytics
   - Mantener misma UX, solo cambiar source de datos

---

## 📋 ARCHIVOS A MODIFICAR

### Backend:
- `/app/backend/desktop-server.js` (agregar `deriveGeoCodes()` y endpoint `/api/sites/available`)

### Frontend:
- `/app/frontend/src/components/SantiagoSecurityHub.tsx` (eliminar hardcoding, fetch dinámico)

---

## ✅ VALIDACIÓN REQUERIDA

1. **Endpoint `/api/sites/available` retorna sitios dinámicos**
2. **Frontend carga sitios desde backend**
3. **Mapa centra dinámicamente según sitios disponibles**
4. **BELLA, Mesa Operativa, Analytics siguen funcionando**
5. **No hay referencias a `SANTIAGO_VIEW_CENTER` en código**

---

**Fecha**: 7 de diciembre de 2025  
**Status**: Diagnóstico completo ✅ - Listo para implementación
