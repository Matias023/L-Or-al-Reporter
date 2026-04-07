# 02 - BACKEND: MIDDLEWARES Y HERRAMIENTAS

## 📋 INSTRUCCIONES

Copia cada archivo en su ubicación correspondiente dentro de la carpeta `reporter/backend/`

---

## ARCHIVO: `backend/authMiddleware.js`

```javascript
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'reporter-secret-key-change-in-production';

/**
 * Middleware de autenticación JWT
 * Valida el token en el header Authorization: Bearer <token>
 */
export function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: 'No se proporcionó token de autenticación'
      });
    }

    const token = authHeader.substring(7); // Remover "Bearer "

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded; // Agregar datos del usuario al request
      next();
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          error: 'Token expirado',
          code: 'TOKEN_EXPIRED'
        });
      }
      return res.status(401).json({
        success: false,
        error: 'Token inválido'
      });
    }
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Error interno del servidor'
    });
  }
}

/**
 * Generar JWT para un usuario
 */
export function generateToken(user) {
  return jwt.sign(
    {
      email: user.email,
      role: user.role
    },
    JWT_SECRET,
    { expiresIn: '7d' } // Token válido por 7 días
  );
}

export { JWT_SECRET };
```

---

## ARCHIVO: `backend/errorMiddleware.js`

```javascript
/**
 * Middleware global de manejo de errores para Express
 * Captura todos los errores no manejados y los convierte en respuestas JSON apropiadas
 */

/**
 * Sanitizar mensaje de error para no exponer información sensible
 */
function sanitizeErrorMessage(message) {
  // No exponer tokens, API keys, o passwords en logs
  const sensitivePatterns = [
    /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    /sk-[a-zA-Z0-9]{48}/gi,
    /password["\s:=]+[^\s"]+/gi,
    /token["\s:=]+[^\s"]+/gi,
  ];

  let sanitized = message;
  sensitivePatterns.forEach(pattern => {
    sanitized = sanitized.replace(pattern, '[REDACTED]');
  });

  return sanitized;
}

/**
 * Middleware de manejo de errores global
 */
export function errorMiddleware(err, req, res, next) {
  // Log del error (sanitizado)
  const timestamp = new Date().toISOString();
  const method = req.method;
  const path = req.path;
  const sanitizedMessage = sanitizeErrorMessage(err.message || 'Unknown error');
  
  console.error(`[${timestamp}] ${method} ${path} - Error:`, {
    message: sanitizedMessage,
    stack: err.stack?.split('\n').slice(0, 3).join('\n'), // Solo primeras 3 líneas del stack
  });

  // Determinar código de estado
  const statusCode = err.statusCode || err.status || 500;

  // Mensaje de error apropiado
  let errorMessage = sanitizedMessage;
  
  // En producción, no exponer detalles internos
  if (process.env.NODE_ENV === 'production' && statusCode === 500) {
    errorMessage = 'Error interno del servidor';
  }

  // Respuesta JSON estandarizada
  res.status(statusCode).json({
    success: false,
    error: errorMessage,
    code: err.code || 'INTERNAL_ERROR',
    ...(process.env.NODE_ENV !== 'production' && {
      stack: err.stack?.split('\n').slice(0, 5), // Stack trace solo en dev
    }),
  });
}

/**
 * Middleware para capturar errores async/await
 * Envuelve funciones async para que los errores se propaguen correctamente
 */
export function asyncHandler(fn) {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
```

---

## ARCHIVO: `backend/bella-tools.js`

```javascript
/**
 * BELLA Tools - Sistema de tool calling para BELLA 2.0
 * 
 * Define las herramientas (tools) que BELLA puede usar para consultar
 * datos reales del sistema Reporter.
 */

export const BELLA_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_incidents_summary',
      description: 'Obtiene un resumen estadístico de incidentes de seguridad. Incluye totales, incidentes abiertos, críticos y puede filtrar por comuna y estado. Úsala cuando el usuario pregunte por el estado general de incidentes, alertas o casos.',
      parameters: {
        type: 'object',
        properties: {
          comuna_code: { 
            type: 'string', 
            description: 'Código de comuna chilena (opcional). Ejemplo: 13101 para Santiago Centro. Si no se especifica, devuelve datos de todas las comunas.' 
          },
          status: { 
            type: 'string', 
            enum: ['open', 'in_progress', 'closed'], 
            description: 'Filtrar por estado del incidente (opcional): open (abierto), in_progress (en curso), closed (cerrado)' 
          }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_actions_summary',
      description: 'Obtiene un resumen de planes de acción correctiva. Incluye total de planes, planes vencidos y por prioridad. Úsala cuando el usuario pregunte por planes, acciones correctivas, seguimiento o tareas pendientes.',
      parameters: {
        type: 'object',
        properties: {
          status: { 
            type: 'string', 
            enum: ['open', 'in_progress', 'blocked', 'closed'],
            description: 'Filtrar por estado del plan (opcional): open (abierto), in_progress (en curso), blocked (bloqueado), closed (cerrado)' 
          }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_territorial_focus',
      description: 'Identifica las comunas con mayor concentración de incidentes en los últimos 30 días. Úsala cuando el usuario pregunte por foco territorial, comunas con más casos, hotspots o distribución geográfica.',
      parameters: {
        type: 'object',
        properties: {
          limit: {
            type: 'number',
            description: 'Número máximo de comunas a devolver (opcional, por defecto 5)'
          }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_critical_alerts',
      description: 'Obtiene las alertas críticas activas del sistema. Incluye incidentes críticos, planes vencidos y eventos de geofencing. Úsala cuando el usuario pregunte por alertas, situación crítica o emergencias.',
      parameters: {
        type: 'object',
        properties: {}
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_recent_incidents',
      description: 'Obtiene los incidentes más recientes del sistema. Úsala cuando el usuario pregunte por eventos recientes, últimos casos o actividad reciente.',
      parameters: {
        type: 'object',
        properties: {
          limit: {
            type: 'number',
            description: 'Número de incidentes a devolver (opcional, por defecto 5)'
          },
          severity: {
            type: 'string',
            enum: ['low', 'medium', 'high'],
            description: 'Filtrar por severidad (opcional): low (baja), medium (media), high (alta/crítica)'
          }
        }
      }
    }
  }
];

/**
 * Ejecuta una llamada de tool con los argumentos proporcionados
 * @param {string} toolName - Nombre de la tool a ejecutar
 * @param {object} args - Argumentos para la tool
 * @param {object} pool - Instancia de PGlite para queries
 * @param {function} displayGeo - Función para formatear datos geográficos
 * @returns {Promise<object>} Resultado de la ejecución
 */
export async function executeToolCall(toolName, args, pool, displayGeo) {
  try {
    switch (toolName) {
      case 'get_incidents_summary': {
        const where = [];
        const params = [];
        let i = 1;
        
        if (args.comuna_code) {
          where.push(`comuna_code = $${i++}`);
          params.push(args.comuna_code);
        }
        if (args.status) {
          where.push(`status = $${i++}`);
          params.push(args.status);
        }
        
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        
        const { rows } = await pool.query(`
          SELECT 
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'open')::int AS abiertos,
            COUNT(*) FILTER (WHERE status = 'in_progress')::int AS en_curso,
            COUNT(*) FILTER (WHERE status = 'closed')::int AS cerrados,
            COUNT(*) FILTER (WHERE severity = 'high' AND status <> 'closed')::int AS criticos_activos,
            COUNT(*) FILTER (WHERE severity = 'high')::int AS criticos_total,
            COUNT(*) FILTER (WHERE severity = 'medium')::int AS severidad_media,
            COUNT(*) FILTER (WHERE severity = 'low')::int AS severidad_baja
          FROM incidents ${whereSql}
        `, params);
        
        const result = rows[0] || {};
        
        // Agregar contexto geográfico si se filtró por comuna
        if (args.comuna_code) {
          const geo = displayGeo({ comuna_code: args.comuna_code });
          result.comuna_nombre = geo.comuna;
          result.region_nombre = geo.region;
        }
        
        return result;
      }
      
      case 'get_actions_summary': {
        const where = args.status ? `WHERE status = '${args.status}'` : '';
        
        const { rows } = await pool.query(`
          SELECT 
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'open')::int AS abiertos,
            COUNT(*) FILTER (WHERE status = 'in_progress')::int AS en_curso,
            COUNT(*) FILTER (WHERE status = 'blocked')::int AS bloqueados,
            COUNT(*) FILTER (WHERE status = 'closed')::int AS cerrados,
            COUNT(*) FILTER (WHERE due_date < CURRENT_DATE AND status <> 'closed')::int AS vencidos,
            COUNT(*) FILTER (WHERE priority = 'high')::int AS prioridad_alta,
            COUNT(*) FILTER (WHERE priority = 'medium')::int AS prioridad_media,
            COUNT(*) FILTER (WHERE priority = 'low')::int AS prioridad_baja,
            COUNT(*) FILTER (WHERE due_date IS NOT NULL AND due_date < CURRENT_DATE + INTERVAL '3 days' AND status <> 'closed')::int AS proximos_a_vencer
          FROM corrective_actions ${where}
        `);
        
        return rows[0] || {};
      }
      
      case 'get_territorial_focus': {
        const limit = args.limit || 5;
        
        const { rows } = await pool.query(`
          SELECT 
            comuna_code, 
            COUNT(*)::int AS total_incidentes,
            COUNT(*) FILTER (WHERE severity = 'high')::int AS incidentes_criticos,
            COUNT(*) FILTER (WHERE status <> 'closed')::int AS incidentes_activos,
            COUNT(*) FILTER (WHERE occurred_at >= now() - interval '7 days')::int AS incidentes_ultima_semana
          FROM incidents
          WHERE occurred_at >= now() - interval '30 days'
            AND comuna_code IS NOT NULL
          GROUP BY comuna_code
          ORDER BY total_incidentes DESC
          LIMIT $1
        `, [limit]);
        
        // Enriquecer con nombres geográficos
        const enriched = rows.map(row => ({
          ...row,
          ...displayGeo({ comuna_code: row.comuna_code })
        }));
        
        return enriched;
      }
      
      case 'get_critical_alerts': {
        const alerts = [];
        
        // Incidentes críticos abiertos
        const { rows: criticalIncidents } = await pool.query(`
          SELECT id, category, severity, status, comuna_code, barrio, occurred_at, description
          FROM incidents
          WHERE severity = 'high' AND status <> 'closed'
          ORDER BY occurred_at DESC
          LIMIT 5
        `);
        
        for (const inc of criticalIncidents) {
          const geo = displayGeo({ comuna_code: inc.comuna_code });
          alerts.push({
            tipo: 'incidente_critico',
            categoria: inc.category,
            ubicacion: `${geo.comuna || 'Sin comuna'}${inc.barrio ? ' · ' + inc.barrio : ''}`,
            fecha: inc.occurred_at,
            descripcion: inc.description
          });
        }
        
        // Planes vencidos
        const { rows: overdueActions } = await pool.query(`
          SELECT id, title, owner_name, due_date, priority, comuna_code
          FROM corrective_actions
          WHERE status <> 'closed' AND due_date IS NOT NULL AND due_date < CURRENT_DATE
          ORDER BY due_date ASC
          LIMIT 5
        `);
        
        for (const action of overdueActions) {
          const geo = displayGeo({ comuna_code: action.comuna_code });
          alerts.push({
            tipo: 'plan_vencido',
            titulo: action.title,
            responsable: action.owner_name,
            fecha_vencimiento: action.due_date,
            prioridad: action.priority,
            ubicacion: geo.comuna || 'Sin comuna'
          });
        }
        
        return {
          total_alertas: alerts.length,
          alertas: alerts
        };
      }
      
      case 'get_recent_incidents': {
        const limit = args.limit || 5;
        const where = [];
        const params = [];
        let i = 1;
        
        if (args.severity) {
          where.push(`severity = $${i++}`);
          params.push(args.severity);
        }
        
        params.push(limit);
        const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
        
        const { rows } = await pool.query(`
          SELECT 
            id, ticket_code, occurred_at, category, severity, status, 
            description, comuna_code, barrio, reporter_name
          FROM incidents
          ${whereSql}
          ORDER BY occurred_at DESC
          LIMIT $${i}
        `, params);
        
        // Enriquecer con nombres geográficos
        const enriched = rows.map(row => ({
          ticket: row.ticket_code,
          fecha: row.occurred_at,
          categoria: row.category,
          severidad: row.severity,
          estado: row.status,
          descripcion: row.description,
          ubicacion: (() => {
            const geo = displayGeo({ comuna_code: row.comuna_code });
            return `${geo.comuna || 'Sin comuna'}${row.barrio ? ' · ' + row.barrio : ''}`;
          })(),
          reportado_por: row.reporter_name || 'Sin reportante'
        }));
        
        return {
          total: enriched.length,
          incidentes: enriched
        };
      }
      
      default:
        throw new Error(`Tool ${toolName} no está implementada`);
    }
  } catch (error) {
    console.error(`Error ejecutando tool ${toolName}:`, error);
    throw error;
  }
}
```

---

## ✅ PROGRESO

✅ Archivos de configuración (Parte 01)  
✅ Middlewares y herramientas backend (Parte 02)  
⏳ Servidor principal backend (Parte 03) - **SIGUIENTE**

---

## 📌 SIGUIENTE ARCHIVO

⚠️ **ADVERTENCIA:** El siguiente archivo es MUY grande (2457 líneas).

Continúa con: **`03_BACKEND_SERVER.md`**

Este archivo contiene `desktop-server.js`, el servidor principal de la API con PGlite.

**Debido al tamaño, se dividirá en múltiples secciones dentro del mismo archivo.**
