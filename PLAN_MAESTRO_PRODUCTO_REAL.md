# 🎯 REPORTER: ROADMAP HACIA PRODUCTO REAL

**Fecha de análisis**: 7 de diciembre de 2025  
**Versión actual**: 0.9.0 (funcional, no productiva)  
**Objetivo**: Transformar REPORTER en producto desplegable, instalable, multiusuario y multi-lenguaje

---

## A. DIAGNÓSTICO DEL PRODUCTO ACTUAL

### ✅ LO QUE YA ESTÁ BIEN

#### 1. **Base Técnica Sólida**
- ✅ Stack moderno y coherente: React + Vite + TypeScript / Node.js + Express / PGlite
- ✅ Arquitectura frontend componentizada con Shadcn UI
- ✅ Backend con APIs REST bien estructuradas y esquema de validación (Zod)
- ✅ Estructura de datos territorial completa (región→provincia→comuna)
- ✅ ~5,500 líneas de código frontend de alta calidad

#### 2. **Funcionalidades Core Completas**
- ✅ **BELLA 2.0**: Integración real con OpenAI GPT-4o + tool calling funcional
- ✅ **Mesa Operativa**: CRUD de incidentes, acciones correctivas, evidencia, geofencing
- ✅ **Analytics**: Dashboard con KPIs, filtros territoriales, polling estable
- ✅ **Expansión Territorial**: Preparado para TODO CHILE (no solo Santiago)
- ✅ Sistema de tickets (INCS###, PLACS###) y trazabilidad (`ticket_history`)

#### 3. **Preparación Desktop Inicial**
- ✅ Configuración Electron básica en `/electron/main.mjs`
- ✅ Scripts de build para Windows (`dist:win`) en `package.json`
- ✅ PGlite como DB embebida (adecuada para desktop)

#### 4. **Calidad de Código**
- ✅ TypeScript en frontend (tipado estricto)
- ✅ Validaciones con Zod en backend
- ✅ Componentes UI reutilizables (Shadcn)
- ✅ Estructura modular y escalable

---

### ❌ LO QUE ESTÁ INCOMPLETO / FALTA

#### 1. **Deployment Web (CRÍTICO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Frontend en producción** | ❌ Solo preview/dev | Build optimizado + hosting |
| **Backend en producción** | ❌ Solo dev local | Deploy con PM2/Docker |
| **Variables de entorno** | ⚠️ Parcial (.env local) | Gestión segura en cloud |
| **Dominio/DNS** | ❌ No existe | Configuración dominio real |
| **SSL/HTTPS** | ❌ No configurado | Certificado + proxy reverso |

#### 2. **Desktop Packaging (ALTO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Instalador Windows** | ⚠️ Estructura básica | Configuración completa Electron Builder |
| **Firma digital** | ❌ No existe | Certificado code signing |
| **Auto-updater** | ❌ No implementado | Sistema de actualizaciones |
| **Icono/branding** | ❌ No configurado | Recursos visuales |

#### 3. **Autenticación y Autorización (CRÍTICO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Sistema de login** | ❌ No existe | Auth completo (JWT o session) |
| **Usuarios en DB** | ❌ No existe | Tabla `users` + hash de passwords |
| **Roles y permisos** | ❌ No existe | RBAC (Admin, Operador, Analista, Supervisor) |
| **Middleware de auth** | ❌ No existe | Protección de rutas backend |
| **Frontend protegido** | ❌ No existe | Guards de rutas React |
| **Auditoría** | ⚠️ Parcial (`ticket_history`) | Logs de acciones por usuario |

#### 4. **Persistencia y Escalabilidad (MEDIO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **DB Desktop** | ✅ PGlite funcional | Mantener PGlite |
| **DB Cloud** | ❌ No existe | PostgreSQL real (Railway/Supabase/Render) |
| **Migraciones** | ❌ Manual (SQL inline) | Sistema de migraciones (Prisma/Knex) |
| **Backups** | ❌ No automatizado | Estrategia de backup cloud |
| **Multitenancy** | ❌ No existe | Separación por organización (futuro) |

#### 5. **Manejo de Errores (ALTO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Error boundaries React** | ❌ No implementado | Componente de error global |
| **Validación frontend** | ⚠️ Parcial | Formularios con React Hook Form + Zod |
| **Mensajes de error UX** | ⚠️ Genéricos | Mensajes claros y accionables |
| **Logs estructurados backend** | ⚠️ Console.log básico | Winston/Pino + contexto |
| **Monitoring** | ❌ No existe | Sentry/LogRocket (opcional) |
| **Fallbacks BELLA** | ⚠️ Catch básico | Respuestas de degradación elegante |

#### 6. **UX/UI Pulido (MEDIO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Personalidad BELLA** | ⚠️ Funcional pero rígida | Tono más humano y contextual |
| **Loading states** | ⚠️ Inconsistentes | Skeletons y spinners uniformes |
| **Empty states** | ⚠️ Básicos | Ilustraciones y CTAs claros |
| **Tooltips/ayuda** | ❌ Mínimos | Onboarding y guías contextuales |
| **Responsividad mobile** | ⚠️ Desktop-first | Optimización mobile (touch, nav) |
| **Accesibilidad** | ⚠️ Mínima | ARIA labels, keyboard nav |

#### 7. **Datos Reales (MEDIO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Carga de datos** | ⚠️ Manual vía API | Importador CSV/Excel |
| **Seed data realista** | ⚠️ Datos de prueba pequeños | Dataset de ejemplo robusto |
| **Validación de inputs** | ⚠️ Zod en backend | Validación también en frontend |
| **Integridad referencial** | ✅ FK en PGlite | Mantener consistencia |

#### 8. **Integraciones Externas (BAJO-MEDIO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Email/notificaciones** | ❌ No existe | SendGrid/Resend para alertas |
| **Exportar PDF/Excel** | ⚠️ Solo PDF básico (jsPDF) | Generación profesional de reportes |
| **APIs externas** | ❌ No existe | Webhooks para conectar con otros sistemas |
| **Alertas automáticas** | ❌ No existe | Sistema de notificaciones push |

#### 9. **Multilenguaje / i18n (ALTO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Textos externalizados** | ❌ Hardcoded en español | Sistema i18n (react-i18next) |
| **Idiomas soportados** | ❌ Solo español | ES + EN mínimo |
| **BELLA multilenguaje** | ❌ Solo español | Prompt system adaptable |
| **Formatos regionales** | ⚠️ Fechas chilenas | Internacionalización de fechas/números |

#### 10. **Entregables Finales (CRÍTICO)**
| Aspecto | Estado Actual | Necesita |
|---------|---------------|----------|
| **Documentación técnica** | ⚠️ READMEs parciales | Documentación completa (arquitectura, APIs, deployment) |
| **Guía de instalación** | ⚠️ Scripts básicos | Manual paso a paso (cloud + desktop) |
| **Manual de usuario** | ❌ No existe | Guía operativa para usuarios finales |
| **ZIP/release package** | ❌ No existe | Empaquetado profesional con assets |

---

## B. ARQUITECTURA OBJETIVO

### 🌐 ARQUITECTURA WEB (CLOUD)

```
┌─────────────────────────────────────────────────────────────┐
│                    PRODUCCIÓN WEB                            │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [NGINX/Caddy Reverse Proxy]                                 │
│           │                                                  │
│           ├─► [Frontend: Vite Build Static]                  │
│           │    - React SPA optimizado                        │
│           │    - Servido desde CDN/Storage                   │
│           │    - HTTPS + dominio custom                      │
│           │                                                  │
│           └─► [Backend: Node.js + Express]                   │
│                - API REST en /api/*                          │
│                - JWT auth middleware                         │
│                - PM2 para gestión de procesos                │
│                - Logs estructurados                          │
│                                                              │
│  [PostgreSQL Real (Railway/Supabase/Render)]                 │
│    - Migraciones versionadas                                 │
│    - Backups automáticos                                     │
│    - Connection pooling                                      │
│                                                              │
│  [OpenAI API]                                                │
│    - BELLA tool calling                                      │
│    - Key en variables de entorno seguras                    │
│                                                              │
│  [Opcional: Redis]                                           │
│    - Caché de sesiones                                       │
│    - Rate limiting                                           │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

**Stack recomendado para deployment web**:
- **Frontend**: Vercel / Netlify / Cloudflare Pages
- **Backend**: Railway / Render / Fly.io / VPS con Docker
- **Database**: Supabase (PostgreSQL managed) / Railway DB / Render DB
- **Proxy/SSL**: Caddy (auto-SSL) o Nginx + Certbot

---

### 💻 ARQUITECTURA DESKTOP (.EXE)

```
┌─────────────────────────────────────────────────────────────┐
│              APLICACIÓN DESKTOP (Electron)                   │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  [Electron Main Process]                                     │
│    - Window management                                       │
│    - IPC bridge                                              │
│    - Auto-updater                                            │
│    - Tray icon/menu                                          │
│                                                              │
│  [Electron Renderer Process]                                 │
│    - Frontend React (build embebido)                         │
│    - Comunicación con backend local vía IPC                  │
│                                                              │
│  [Backend Local: Express + PGlite]                           │
│    - Servidor Node.js embebido (puerto dinámico)             │
│    - PGlite como DB local (SQLite-compatible)                │
│    - API REST idéntica a versión cloud                       │
│                                                              │
│  [OpenAI API - Opcional Desktop]                             │
│    - Usuario provee su propia API key                        │
│    - O app desktop se conecta a backend cloud para BELLA     │
│                                                              │
│  [Datos locales]                                             │
│    - %APPDATA%/Reporter/data/                                │
│    - Backup manual/automático                                │
│    - Sincronización opcional con cloud (futuro)              │
│                                                              │
└─────────────────────────────────────────────────────────────┘
```

**Características desktop**:
- ✅ Instalador `.exe` con NSIS (ya configurado parcialmente)
- ✅ Auto-updater con `electron-updater`
- ✅ Operación offline completa
- ✅ Opción de sincronizar con cloud (futuro)
- ✅ Menu nativo, notificaciones del sistema

---

### 🔐 AUTENTICACIÓN Y AUTORIZACIÓN

#### **Estrategia unificada (web + desktop)**:

**1. Base de Datos - Tabla `users`**:
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,  -- bcrypt
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'operator', 'analyst', 'supervisor')),
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_login_at TIMESTAMPTZ
);

CREATE TABLE user_sessions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  action TEXT NOT NULL,  -- 'create_incident', 'update_action', 'delete_zone', etc.
  resource_type TEXT NOT NULL,  -- 'incident', 'action', 'zone', etc.
  resource_id UUID,
  details JSONB,
  ip_address TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

**2. Backend Auth Middleware** (`/backend/middleware/auth.js`):
```javascript
import jwt from 'jsonwebtoken';

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No autorizado' });
  }
  
  const token = authHeader.substring(7);
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;  // { id, email, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Token inválido' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Permisos insuficientes' });
    }
    next();
  };
}
```

**3. Rutas protegidas**:
```javascript
app.post('/api/auth/login', loginHandler);
app.post('/api/auth/register', requireRole('admin'), registerHandler);
app.post('/api/auth/logout', requireAuth, logoutHandler);

// Todas las rutas existentes agregan middleware:
app.get('/api/incidents', requireAuth, getIncidents);
app.post('/api/incidents', requireAuth, requireRole('admin', 'operator'), createIncident);
app.delete('/api/incidents/:id', requireAuth, requireRole('admin'), deleteIncident);
```

**4. Frontend Auth Context** (`/frontend/src/contexts/AuthContext.tsx`):
```typescript
interface AuthContext {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  isLoading: boolean;
}

// Provider que gestiona token en localStorage
// Protege rutas con <PrivateRoute role="admin">
```

**5. Roles y Permisos**:
| Rol | Permisos |
|-----|----------|
| **Admin** | Todo: CRUD completo, gestión de usuarios, configuración |
| **Supervisor** | Ver todo, editar incidentes/acciones, no eliminar |
| **Operador** | Crear/editar incidentes y acciones de su territorio |
| **Analista** | Solo lectura: Analytics, reportes, BELLA |

**Desktop**: Usuario crea cuenta local al instalar (modo single-user) o se conecta a cuenta cloud.

---

### 🗄️ PERSISTENCIA Y DB DUAL

#### **Estrategia recomendada**:

**1. Desktop (PGlite)**:
- ✅ Mantener PGlite actual (`/app/backend/reporter.db`)
- ✅ DB embebida local, sin servidor
- ✅ Migr

aciones inline al iniciar (ya implementado en `ensureSchema()`)

**2. Cloud (PostgreSQL real)**:
- ✅ Usar servicio managed (Supabase / Railway / Render)
- ✅ Connection string en `.env` → `DATABASE_URL`
- ✅ Migraciones versionadas con herramienta dedicada

**3. Sistema de migraciones** (recomendación: **Knex.js** o **Prisma**):

Opción A - **Knex.js** (más ligero):
```javascript
// /backend/db/migrations/001_add_users_table.js
export async function up(knex) {
  await knex.schema.createTable('users', (table) => {
    table.uuid('id').primary();
    table.text('email').unique().notNullable();
    table.text('password_hash').notNullable();
    table.text('full_name').notNullable();
    table.enu('role', ['admin', 'operator', 'analyst', 'supervisor']).notNullable();
    table.boolean('is_active').defaultTo(true);
    table.timestamp('created_at').defaultTo(knex.fn.now());
    table.timestamp('last_login_at');
  });
}

export async function down(knex) {
  await knex.schema.dropTableIfExists('users');
}
```

Comando: `npx knex migrate:latest` → aplica migraciones pendientes.

**4. Backups**:
- **Cloud**: Automático (Supabase/Railway hacen snapshots diarios)
- **Desktop**: 
  - Botón "Exportar Backup" → genera `.sql` o ZIP de `/data`
  - Importar backup desde archivo

---

### 🚨 MANEJO DE ERRORES Y OBSERVABILIDAD

#### **1. Frontend Error Boundary**:
```typescript
// /frontend/src/components/ErrorBoundary.tsx
class ErrorBoundary extends React.Component {
  state = { hasError: false, error: null };
  
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  
  componentDidCatch(error, errorInfo) {
    console.error('[ErrorBoundary]', error, errorInfo);
    // Opcional: enviar a Sentry
  }
  
  render() {
    if (this.state.hasError) {
      return <ErrorFallback error={this.state.error} />;
    }
    return this.props.children;
  }
}
```

#### **2. Logs estructurados backend** (Winston):
```javascript
import winston from 'winston';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

// Uso:
logger.info('Usuario inició sesión', { userId: user.id, ip: req.ip });
logger.error('Error en BELLA', { error: err.message, stack: err.stack });
```

#### **3. Middleware de manejo de errores**:
```javascript
app.use((err, req, res, next) => {
  logger.error('Error no manejado', { error: err.message, stack: err.stack, path: req.path });
  
  // No exponer stack traces en producción
  const isDev = process.env.NODE_ENV === 'development';
  res.status(err.status || 500).json({
    error: err.message || 'Error interno del servidor',
    ...(isDev && { stack: err.stack })
  });
});
```

#### **4. Fallbacks BELLA**:
```javascript
// Si OpenAI falla, responder con contexto operativo básico
try {
  const completion = await openai.chat.completions.create({...});
  // ...
} catch (err) {
  logger.error('[BELLA] Error OpenAI', { error: err.message });
  
  const context = await getBellaContext();
  return res.json({
    assistant_name: 'Bella',
    answer: `Disculpa, tuve un problema técnico. Aquí está el resumen: 
             ${context.incidents.abiertas} incidentes abiertos, 
             ${context.actions.vencidas} planes vencidos.`,
    suggestions: ['Dame un resumen', 'Qué alertas hay'],
    context: { ... },
    fallback: true
  });
}
```

---

### 🎨 UX/UI Y PULIDO

#### **Mejoras prioritarias**:

**1. BELLA - Personalidad más humana**:
- Actualizar `BELLA_SYSTEM_PROMPT` para tono más natural
- Ejemplos de respuestas con contexto emocional:
  - ❌ "Hay 3 incidentes críticos abiertos."
  - ✅ "Ojo, tienes 3 incidentes críticos que necesitan atención urgente. ¿Quieres que te los detalle?"

**2. Loading States uniformes**:
```typescript
// Componente Skeleton reutilizable
<Skeleton className="h-12 w-full" />

// Estados de carga en todos los fetches:
{isLoading && <IncidentListSkeleton />}
{!isLoading && incidents.map(...)}
```

**3. Empty States con CTAs**:
```typescript
{incidents.length === 0 && (
  <EmptyState
    icon={<AlertTriangle />}
    title="No hay incidentes registrados"
    description="Comienza creando tu primer incidente"
    action={<Button onClick={openIncidentForm}>Crear Incidente</Button>}
  />
)}
```

**4. Tooltips contextuales**:
```typescript
<Tooltip content="Este ticket está vencido hace 3 días">
  <Badge variant="destructive">Vencido</Badge>
</Tooltip>
```

**5. Accesibilidad básica**:
- `aria-label` en botones de iconos
- Navegación por teclado en modales y formularios
- Contraste de colores AA (WCAG)

---

### 🌍 MULTILENGUAJE (i18n)

#### **Estrategia recomendada: react-i18next**

**1. Instalación**:
```bash
cd /app/frontend
yarn add i18next react-i18next i18next-browser-languagedetector
```

**2. Configuración** (`/frontend/src/i18n/index.ts`):
```typescript
import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

import es from './locales/es.json';
import en from './locales/en.json';

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources: {
      es: { translation: es },
      en: { translation: en }
    },
    fallbackLng: 'es',
    interpolation: { escapeValue: false }
  });

export default i18n;
```

**3. Archivos de traducción**:
```json
// /frontend/src/i18n/locales/es.json
{
  "common": {
    "save": "Guardar",
    "cancel": "Cancelar",
    "delete": "Eliminar"
  },
  "incidents": {
    "title": "Incidentes",
    "create": "Crear Incidente",
    "status": {
      "open": "Abierto",
      "in_progress": "En Progreso",
      "closed": "Cerrado"
    }
  },
  "bella": {
    "greeting": "Hola, soy Bella. ¿En qué puedo ayudarte hoy?",
    "suggestions": {
      "summary": "Dame un resumen general",
      "alerts": "Qué alertas hay"
    }
  }
}

// /frontend/src/i18n/locales/en.json
{
  "common": {
    "save": "Save",
    "cancel": "Cancel",
    "delete": "Delete"
  },
  "incidents": {
    "title": "Incidents",
    "create": "Create Incident",
    "status": {
      "open": "Open",
      "in_progress": "In Progress",
      "closed": "Closed"
    }
  },
  "bella": {
    "greeting": "Hi, I'm Bella. How can I help you today?",
    "suggestions": {
      "summary": "Give me a summary",
      "alerts": "What alerts are there"
    }
  }
}
```

**4. Uso en componentes**:
```typescript
import { useTranslation } from 'react-i18next';

function IncidentList() {
  const { t, i18n } = useTranslation();
  
  return (
    <div>
      <h1>{t('incidents.title')}</h1>
      <Button>{t('incidents.create')}</Button>
      
      {/* Cambiar idioma */}
      <Select value={i18n.language} onChange={(lng) => i18n.changeLanguage(lng)}>
        <option value="es">Español</option>
        <option value="en">English</option>
      </Select>
    </div>
  );
}
```

**5. BELLA multilenguaje**:
```javascript
// Backend: Detectar idioma del usuario
const BELLA_SYSTEM_PROMPT_ES = `Eres BELLA, asistente de Reporter en español...`;
const BELLA_SYSTEM_PROMPT_EN = `You are BELLA, Reporter's assistant in English...`;

app.post('/api/chat/bella', async (req, res) => {
  const userLang = req.headers['accept-language']?.startsWith('en') ? 'en' : 'es';
  const systemPrompt = userLang === 'en' ? BELLA_SYSTEM_PROMPT_EN : BELLA_SYSTEM_PROMPT_ES;
  
  const messages = [
    { role: 'system', content: systemPrompt },
    ...
  ];
  // ...
});
```

**6. Formatos regionales**:
```typescript
import { format } from 'date-fns';
import { es, enUS } from 'date-fns/locale';

const locale = i18n.language === 'es' ? es : enUS;
const formatted = format(new Date(), 'PPP', { locale });
// ES: "7 de diciembre de 2025"
// EN: "December 7, 2025"
```

---

### 📦 ENTREGABLES FINALES

#### **1. Documentación Técnica** (`/docs/`):
- `ARCHITECTURE.md`: Diagramas de arquitectura web + desktop
- `API_REFERENCE.md`: Documentación completa de todos los endpoints
- `DATABASE_SCHEMA.md`: Esquema de DB, relaciones, índices
- `DEPLOYMENT_GUIDE.md`: Paso a paso para deploy cloud
- `DESKTOP_BUILD_GUIDE.md`: Cómo compilar `.exe` y distribuir

#### **2. Guía de Instalación**:
- `INSTALL_CLOUD.md`: Configuración de Railway/Render/Vercel
- `INSTALL_DESKTOP.md`: Instalación de `.exe` en Windows

#### **3. Manual de Usuario** (`/docs/USER_GUIDE.md`):
- Introducción a REPORTER
- Cómo crear incidentes y planes de acción
- Uso de BELLA (ejemplos de preguntas)
- Gestión de geofencing
- Analytics y reportes

#### **4. Release Package**:
```
reporter-v1.0.0/
├── reporter-setup-1.0.0.exe          # Instalador Windows
├── reporter-web-build.zip            # Build optimizado para web
├── docs/
│   ├── ARCHITECTURE.md
│   ├── API_REFERENCE.md
│   ├── DEPLOYMENT_GUIDE.md
│   ├── USER_GUIDE.md
│   └── CHANGELOG.md
├── LICENSE.txt
└── README.md
```

---

## C. PLAN MAESTRO POR FASES

### 🎯 ORDEN TÉCNICO OPTIMIZADO

**Principio**: Resolver dependencias críticas primero (auth, DB, deploy), luego pulir y expandir.

---

### **FASE 1: FUNDAMENTOS DE SEGURIDAD Y PERSISTENCIA** 
**Duración estimada**: 3-4 días  
**Prioridad**: CRÍTICA  
**Objetivo**: Autenticación funcional + DB cloud + migraciones

#### Microfases:
1.1. **Crear sistema de auth backend**
   - Tabla `users`, `user_sessions`, `audit_logs`
   - Endpoints `/api/auth/login`, `/api/auth/register`, `/api/auth/logout`
   - Middleware `requireAuth`, `requireRole`
   - Hashing de passwords con `bcrypt`
   - Generación y validación de JWT

1.2. **Proteger todas las rutas existentes**
   - Agregar `requireAuth` a endpoints sensibles
   - Definir permisos por rol (RBAC)
   - Crear seed de usuario admin inicial

1.3. **Frontend: Auth Context y Login UI**
   - Context de autenticación con React
   - Pantalla de login
   - PrivateRoute para rutas protegidas
   - Almacenamiento de token en localStorage
   - Auto-logout en expiración

1.4. **Configurar DB cloud (PostgreSQL)**
   - Crear instancia en Railway/Supabase
   - Migrar esquema actual a PostgreSQL
   - Configurar variables de entorno
   - Probar conexión desde backend

1.5. **Sistema de migraciones con Knex.js**
   - Instalar Knex + pg
   - Crear directorio `/backend/db/migrations/`
   - Migración inicial: esquema completo actual
   - Migración 002: tabla users y auth
   - Script para aplicar migraciones en deploy

#### **Entregables Fase 1**:
- ✅ Auth completo funcional (login/logout)
- ✅ Roles implementados (admin, operator, analyst, supervisor)
- ✅ PostgreSQL cloud conectado
- ✅ Migraciones versionadas
- ✅ Todas las rutas protegidas

#### **Riesgos**:
- ⚠️ Migración de PGlite a PostgreSQL puede exponer incompatibilidades (ej: tipos JSONB)
- ⚠️ JWT secret debe ser fuerte y en variables de entorno seguras
- ⚠️ Testing manual necesario para verificar permisos por rol

---

### **FASE 2: DEPLOYMENT WEB REAL**
**Duración estimada**: 2-3 días  
**Prioridad**: CRÍTICA  
**Objetivo**: App web accesible públicamente con dominio y HTTPS

#### Microfases:
2.1. **Preparar frontend para producción**
   - Optimizar build de Vite (`vite build`)
   - Configurar variables de entorno en runtime (`VITE_API_BASE_URL`)
   - Minificación y code splitting
   - Configurar Vercel/Netlify/Cloudflare Pages
   - Deploy estático del frontend

2.2. **Preparar backend para producción**
   - Configurar PM2 para gestión de procesos
   - Variables de entorno seguras (Railway/Render secrets)
   - Conectar a PostgreSQL cloud (Fase 1)
   - Health check endpoint (`/api/health`)
   - Deploy en Railway/Render/Fly.io

2.3. **Configurar proxy reverso y SSL**
   - Si VPS: Nginx o Caddy con auto-SSL
   - Si plataforma (Railway/Render): SSL incluido
   - Configurar CORS correctamente para dominio real
   - Dominio custom (opcional): configurar DNS

2.4. **Testing y validación**
   - Probar flujos completos en producción
   - Verificar autenticación funciona
   - BELLA responde correctamente
   - Analytics carga datos reales
   - Logs de errores capturados

#### **Entregables Fase 2**:
- ✅ Frontend en producción (ej: `reporter.vercel.app`)
- ✅ Backend en producción (ej: `api.reporter.com`)
- ✅ HTTPS configurado
- ✅ Variables de entorno seguras
- ✅ Logs accesibles

#### **Riesgos**:
- ⚠️ OpenAI API key debe estar en variables de entorno del backend (no hardcoded)
- ⚠️ CORS mal configurado puede bloquear frontend
- ⚠️ Connection pooling de PostgreSQL necesario para no agotar conexiones

---

### **FASE 3: MANEJO DE ERRORES Y OBSERVABILIDAD**
**Duración estimada**: 2 días  
**Prioridad**: ALTA  
**Objetivo**: Errores visibles, logs útiles, fallbacks robustos

#### Microfases:
3.1. **Frontend: Error boundaries y mensajes claros**
   - Componente ErrorBoundary global
   - Toast/notificaciones de error (Sonner ya está instalado)
   - Loading skeletons uniformes
   - Validación de formularios con React Hook Form + Zod

3.2. **Backend: Logs estructurados y middleware de errores**
   - Instalar Winston
   - Logs en archivo + consola
   - Middleware de manejo de errores centralizado
   - No exponer stack traces en producción

3.3. **Fallbacks para BELLA**
   - Si OpenAI falla, responder con contexto básico
   - Mensaje claro al usuario si hay timeout
   - Retry logic con backoff exponencial (opcional)

3.4. **Monitoring básico** (opcional)
   - Sentry para captura de errores frontend (free tier)
   - Winston logs enviados a archivo o servicio externo

#### **Entregables Fase 3**:
- ✅ Error boundaries en React
- ✅ Logs estructurados en backend
- ✅ Mensajes de error claros para usuario
- ✅ BELLA con fallback robusto

#### **Riesgos**:
- ⚠️ Logs demasiado verbosos pueden llenar disco (configurar rotación)
- ⚠️ Sentry free tier tiene límites de eventos

---

### **FASE 4: DESKTOP PACKAGING (.EXE)**
**Duración estimada**: 3-4 días  
**Prioridad**: ALTA  
**Objetivo**: Instalador Windows funcional y distribuible

#### Microfases:
4.1. **Configurar Electron Builder completo**
   - Verificar configuración en `/package.json` (ya parcialmente hecho)
   - Agregar icono de aplicación (`.ico`)
   - Configurar NSIS installer (nombre, permisos, asociaciones)
   - Firma digital (opcional pero recomendado para distribución seria)

4.2. **Integrar auto-updater**
   - Instalar `electron-updater`
   - Configurar servidor de updates (GitHub Releases o S3)
   - Notificar al usuario cuando hay actualizaciones disponibles

4.3. **Gestión de API key de OpenAI en desktop**
   - Opción 1: Usuario ingresa su propia key en settings
   - Opción 2: App desktop se conecta a backend cloud para BELLA (sin key local)
   - Almacenar key de forma segura (Electron safeStorage)

4.4. **Tray icon y menú nativo**
   - Icono en system tray
   - Menú: Abrir, Configuración, Salir
   - Notificaciones del sistema para alertas críticas

4.5. **Build y testing**
   - `npm run dist:win` → genera `.exe`
   - Probar instalación en Windows limpio
   - Verificar PGlite funciona correctamente embebido
   - Testing de flujos completos offline

#### **Entregables Fase 4**:
- ✅ Instalador `.exe` funcional
- ✅ Auto-updater configurado
- ✅ Icono y branding visual
- ✅ Operación offline completa
- ✅ Documentación de build

#### **Riesgos**:
- ⚠️ PGlite puede tener problemas de permisos en `%APPDATA%` en algunas configuraciones de Windows
- ⚠️ Firma digital requiere certificado (costo ~$100/año si es comercial)
- ⚠️ Auto-updater necesita infraestructura de hosting de releases

---

### **FASE 5: UX/UI REFINAMIENTO**
**Duración estimada**: 2-3 días  
**Prioridad**: MEDIA  
**Objetivo**: Producto que se siente terminado y profesional

#### Microfases:
5.1. **BELLA - Personalidad mejorada**
   - Actualizar `BELLA_SYSTEM_PROMPT` con tono más humano
   - Ejemplos de respuestas contextuales
   - Sugerencias dinámicas basadas en estado del sistema

5.2. **Loading states y empty states**
   - Skeletons en todas las listas y dashboards
   - Empty states con CTAs claros
   - Spinners uniformes (usar Shadcn Spinner)

5.3. **Tooltips y ayuda contextual**
   - Tooltips en botones de iconos
   - Información adicional en KPIs (ej: "Qué significa 'crítico'")
   - Tour guiado opcional con Intro.js o similar

5.4. **Responsive mobile** (básico)
   - Navegación hamburger en móvil
   - Tablas con scroll horizontal
   - Formularios adaptados a pantalla táctil

5.5. **Accesibilidad básica**
   - `aria-label` en elementos interactivos
   - Navegación por teclado en modales
   - Contraste de colores verificado

#### **Entregables Fase 5**:
- ✅ BELLA con tono más natural
- ✅ Loading/empty states uniformes
- ✅ Tooltips y ayudas contextuales
- ✅ Responsive móvil básico
- ✅ Accesibilidad mejorada

#### **Riesgos**:
- ⚠️ Mejoras UX son subjetivas, necesitan validación con usuarios reales
- ⚠️ Responsive completo puede ser extenso si no fue diseñado mobile-first

---

### **FASE 6: MULTILENGUAJE (i18n)**
**Duración estimada**: 2-3 días  
**Prioridad**: ALTA  
**Objetivo**: Soporte ES + EN completo

#### Microfases:
6.1. **Setup de react-i18next**
   - Instalar dependencias
   - Crear archivos `/i18n/locales/es.json` y `en.json`
   - Configurar `i18n/index.ts`

6.2. **Externalizar textos del frontend**
   - Reemplazar strings hardcoded con `t('key')`
   - Traducir labels, botones, mensajes de error
   - Crear sección de idioma en configuración

6.3. **BELLA multilenguaje**
   - Crear `BELLA_SYSTEM_PROMPT_EN`
   - Detectar idioma del usuario (header `Accept-Language`)
   - Responder en idioma correspondiente

6.4. **Formatos regionales**
   - Fechas con `date-fns` + locale
   - Números con `Intl.NumberFormat`

6.5. **Testing en ambos idiomas**
   - Verificar que todo el UI se traduce
   - BELLA responde correctamente en inglés
   - Sin textos sin traducir

#### **Entregables Fase 6**:
- ✅ Soporte ES + EN completo
- ✅ BELLA bilingüe
- ✅ Selector de idioma en UI
- ✅ Formatos regionales correctos

#### **Riesgos**:
- ⚠️ Traducción manual puede tener errores, considerar revisión profesional
- ⚠️ Algunos textos en backend (emails, logs) pueden quedar en un solo idioma

---

### **FASE 7: DATOS REALES Y FLUJOS OPERATIVOS**
**Duración estimada**: 2 días  
**Prioridad**: MEDIA  
**Objetivo**: Facilitar carga de datos reales y operación productiva

#### Microfases:
7.1. **Importador CSV/Excel**
   - Endpoint `/api/import/incidents` (CSV de incidentes)
   - Endpoint `/api/import/actions` (CSV de acciones)
   - Validación y reporte de errores en import

7.2. **Seed data robusto**
   - Script para generar datos de ejemplo realistas (100+ incidentes)
   - Distribuidos en múltiples regiones y fechas
   - Acciones correctivas variadas (vencidas, abiertas, cerradas)

7.3. **Validación de integridad**
   - Verificar FKs y datos referenciados
   - Prevenir duplicados en imports
   - Rollback en caso de error de import

#### **Entregables Fase 7**:
- ✅ Importador CSV funcional
- ✅ Seed data realista
- ✅ Validación robusta de inputs

#### **Riesgos**:
- ⚠️ Parsing de CSV puede fallar con formatos inesperados
- ⚠️ Seed data debe ser representativo pero no exponer datos sensibles reales

---

### **FASE 8: INTEGRACIONES EXTERNAS**
**Duración estimada**: 2-3 días  
**Prioridad**: BAJA-MEDIA  
**Objetivo**: Conectar con herramientas externas valiosas

#### Microfases:
8.1. **Email/Notificaciones**
   - Integrar SendGrid o Resend
   - Enviar email cuando se crea incidente crítico
   - Alertas de planes vencidos

8.2. **Exportar reportes profesionales**
   - PDF con logo y formato profesional (PDFKit o Puppeteer)
   - Excel con múltiples hojas (ExcelJS)
   - Endpoint `/api/export/report/:id`

8.3. **Webhooks** (opcional)
   - Permitir configurar webhook cuando ocurre evento (ej: nuevo incidente)
   - POST a URL externa con payload JSON

#### **Entregables Fase 8**:
- ✅ Notificaciones por email
- ✅ Exportar PDF/Excel profesional
- ✅ Webhooks básicos (opcional)

#### **Riesgos**:
- ⚠️ Servicios de email tienen límites en free tier
- ⚠️ Generación de PDF puede ser lenta, considerar queue (Bull/BullMQ)

---

### **FASE 9: ENTREGABLES FINALES Y DOCUMENTACIÓN**
**Duración estimada**: 2 días  
**Prioridad**: CRÍTICA  
**Objetivo**: Empaquetar todo profesionalmente

#### Microfases:
9.1. **Documentación técnica completa**
   - `ARCHITECTURE.md`
   - `API_REFERENCE.md` (con ejemplos curl)
   - `DATABASE_SCHEMA.md`
   - `DEPLOYMENT_GUIDE.md`
   - `DESKTOP_BUILD_GUIDE.md`

9.2. **Manual de usuario**
   - `USER_GUIDE.md` con capturas de pantalla
   - Casos de uso paso a paso
   - FAQ

9.3. **Release package**
   - `.exe` instalador
   - ZIP del código fuente
   - Build web optimizado
   - Documentación en carpeta `/docs`
   - `CHANGELOG.md` con historial de versiones

9.4. **Testing final E2E**
   - Flujos completos en producción web
   - Flujos completos en desktop instalado
   - Verificar BELLA, Analytics, Geofencing, etc.

#### **Entregables Fase 9**:
- ✅ Documentación completa
- ✅ Manual de usuario
- ✅ Release package v1.0.0
- ✅ Testing E2E pasado

#### **Riesgos**:
- ⚠️ Documentación puede quedar desactualizada si se hacen cambios post-release

---

### **FASE 10: EVOLUCIÓN AVANZADA DE BELLA**
**Duración estimada**: 3-4 días  
**Prioridad**: BAJA  
**Objetivo**: BELLA de siguiente nivel

#### Microfases:
10.1. **Memoria conversacional mejorada**
   - Almacenar historial de conversación en DB
   - Cargar contexto de conversaciones previas del usuario
   - Resumir automáticamente conversaciones largas

10.2. **RAG (Retrieval-Augmented Generation)** (opcional avanzado)
   - Indexar documentación interna en vector DB (Pinecone/Chroma)
   - BELLA consulta documentos relevantes antes de responder
   - Embeddings con OpenAI `text-embedding-3-small`

10.3. **Proactividad**
   - BELLA sugiere acciones sin que el usuario pregunte
   - Ej: "Ojo, detecté 3 planes vencidos en Las Condes, ¿quieres revisarlos?"

10.4. **Anti-alucinación reforzada**
   - Validar respuestas contra datos reales antes de enviar
   - Sistema de confianza (score de certeza)
   - Disclaimer cuando no tiene datos suficientes

#### **Entregables Fase 10**:
- ✅ BELLA con memoria persistente
- ✅ Sugerencias proactivas
- ✅ RAG implementado (opcional)
- ✅ Anti-alucinación reforzada

#### **Riesgos**:
- ⚠️ RAG agrega complejidad y costo (vector DB + embeddings)
- ⚠️ Proactividad puede ser molesta si no está bien calibrada

---

## D. DEPENDENCIAS Y ORDEN CORRECTO

### **Diagrama de Dependencias**:

```
FASE 1 (Auth + DB)
    ↓
FASE 2 (Deploy Web) ← depende de FASE 1
    ↓
FASE 3 (Errores y Logs) ← opcional pero recomendado antes de desktop
    ↓
FASE 4 (Desktop .EXE) ← puede paralelizar con FASE 5-7 si hay recursos
    ↓
FASE 5 (UX/UI) ← mejora experiencia, no bloquea funcionalidad
    ↓
FASE 6 (i18n) ← necesario antes de distribución internacional
    ↓
FASE 7 (Datos Reales) ← facilita testing y uso productivo
    ↓
FASE 8 (Integraciones) ← opcional, valor agregado
    ↓
FASE 9 (Documentación) ← antes de release final
    ↓
FASE 10 (BELLA avanzada) ← post-release, mejora continua
```

### **Fases críticas en secuencia**:
1. FASE 1 → FASE 2 → FASE 9 (mínimo viable para release web)
2. FASE 1 → FASE 4 → FASE 9 (mínimo viable para release desktop)

### **Fases que se pueden paralelizar**:
- FASE 5 (UX) + FASE 6 (i18n) + FASE 7 (Datos) si hay 2-3 desarrolladores
- FASE 8 (Integraciones) se puede hacer post-release como v1.1

---

## E. ARCHIVOS A MODIFICAR/CREAR POR FASE

### **FASE 1: AUTH + DB**

**Crear**:
- `/backend/middleware/auth.js` - Auth middleware
- `/backend/routes/auth.js` - Login/register/logout endpoints
- `/backend/db/migrations/001_initial_schema.js` - Migración inicial
- `/backend/db/migrations/002_add_auth_tables.js` - Users, sessions, audit
- `/backend/seeds/001_admin_user.js` - Seed usuario admin
- `/frontend/src/contexts/AuthContext.tsx` - Context de autenticación
- `/frontend/src/components/LoginPage.tsx` - Pantalla de login
- `/frontend/src/components/PrivateRoute.tsx` - Protección de rutas

**Modificar**:
- `/backend/package.json` - agregar `knex`, `pg`, `bcrypt`, `jsonwebtoken`
- `/backend/desktop-server.js` - importar middleware auth, aplicar a rutas
- `/frontend/src/App.tsx` - envolver en AuthProvider, agregar rutas públicas/privadas
- `/backend/.env` - agregar `JWT_SECRET`, `DATABASE_URL`

---

### **FASE 2: DEPLOY WEB**

**Crear**:
- `/backend/ecosystem.config.js` - Configuración PM2
- `/backend/Dockerfile` - Para deploy con Docker (opcional)
- `/.github/workflows/deploy.yml` - CI/CD con GitHub Actions (opcional)
- `/docs/DEPLOYMENT_GUIDE.md` - Guía de deployment

**Modificar**:
- `/frontend/vite.config.ts` - configurar `base` y `build` para producción
- `/backend/desktop-server.js` - leer `DATABASE_URL` de env, usar pg en lugar de PGlite si está definido
- `/frontend/.env.production` - `VITE_API_BASE_URL` apuntando a backend real

---

### **FASE 3: ERRORES**

**Crear**:
- `/frontend/src/components/ErrorBoundary.tsx` - Error boundary global
- `/frontend/src/components/ErrorFallback.tsx` - UI de error
- `/backend/middleware/errorHandler.js` - Middleware de errores
- `/backend/utils/logger.js` - Configuración de Winston

**Modificar**:
- `/backend/desktop-server.js` - agregar middleware de error al final, reemplazar `console.log` por `logger`
- `/frontend/src/App.tsx` - envolver en ErrorBoundary
- `/backend/package.json` - agregar `winston`

---

### **FASE 4: DESKTOP**

**Crear**:
- `/electron/preload.js` - Bridge IPC seguro (si es necesario)
- `/electron/menu.js` - Menú nativo de la app
- `/electron/tray.js` - System tray icon
- `/electron/updater.js` - Auto-updater con electron-updater
- `/docs/DESKTOP_BUILD_GUIDE.md` - Guía de compilación
- `/build/icon.ico` - Icono de la aplicación

**Modificar**:
- `/electron/main.mjs` - integrar tray, menu, updater
- `/package.json` - verificar configuración `build` de Electron Builder, agregar `electron-updater`

---

### **FASE 5: UX/UI**

**Crear**:
- `/frontend/src/components/Skeleton.tsx` - Skeletons reutilizables
- `/frontend/src/components/EmptyState.tsx` - Empty states reutilizables
- `/frontend/src/components/OnboardingTour.tsx` - Tour guiado (opcional)

**Modificar**:
- `/backend/bella-tools.js` - ajustar `BELLA_SYSTEM_PROMPT` para tono más humano
- `/frontend/src/components/BellaWorkspace.tsx` - mejorar personalidad de sugerencias
- Todos los componentes de lista - agregar skeletons y empty states
- Componentes de UI - agregar tooltips con Shadcn Tooltip

---

### **FASE 6: i18n**

**Crear**:
- `/frontend/src/i18n/index.ts` - Configuración i18next
- `/frontend/src/i18n/locales/es.json` - Traducciones español
- `/frontend/src/i18n/locales/en.json` - Traducciones inglés
- `/frontend/src/components/LanguageSelector.tsx` - Selector de idioma

**Modificar**:
- `/frontend/src/main.tsx` - importar `i18n`
- Todos los componentes - reemplazar strings por `t('key')`
- `/backend/bella-tools.js` - crear `BELLA_SYSTEM_PROMPT_EN`
- `/backend/desktop-server.js` - endpoint `/api/chat/bella` detecta idioma
- `/frontend/package.json` - agregar `i18next`, `react-i18next`, `i18next-browser-languagedetector`

---

### **FASE 7: DATOS REALES**

**Crear**:
- `/backend/routes/import.js` - Endpoints de importación CSV
- `/backend/seeds/002_realistic_data.js` - Seed data robusto
- `/backend/utils/csvParser.js` - Parser CSV reutilizable

**Modificar**:
- `/backend/desktop-server.js` - importar rutas de import
- `/backend/package.json` - agregar `csv-parser` o `papaparse`

---

### **FASE 8: INTEGRACIONES**

**Crear**:
- `/backend/services/emailService.js` - Integración SendGrid/Resend
- `/backend/services/reportGenerator.js` - Generación de PDF/Excel
- `/backend/routes/webhooks.js` - Configuración de webhooks (opcional)

**Modificar**:
- `/backend/desktop-server.js` - llamar `emailService` en eventos críticos
- `/backend/package.json` - agregar `@sendgrid/mail`, `pdfkit`, `exceljs`

---

### **FASE 9: DOCUMENTACIÓN**

**Crear**:
- `/docs/ARCHITECTURE.md`
- `/docs/API_REFERENCE.md`
- `/docs/DATABASE_SCHEMA.md`
- `/docs/DEPLOYMENT_GUIDE.md`
- `/docs/DESKTOP_BUILD_GUIDE.md`
- `/docs/USER_GUIDE.md`
- `/CHANGELOG.md`
- `/LICENSE.txt` (si aplicable)

**Modificar**:
- `/README.md` - actualizar con información completa del proyecto

---

### **FASE 10: BELLA AVANZADA**

**Crear**:
- `/backend/db/migrations/003_add_conversation_history.js` - Tabla de conversaciones
- `/backend/services/ragService.js` - RAG con vector DB (opcional)
- `/backend/services/proactiveAlerts.js` - Alertas proactivas de BELLA

**Modificar**:
- `/backend/bella-tools.js` - integrar RAG, memoria persistente
- `/backend/desktop-server.js` - endpoint `/api/chat/bella` usa nuevo contexto

---

## F. RIESGOS TÉCNICOS POR FASE

### **FASE 1: AUTH + DB**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Incompatibilidades PGlite → PostgreSQL | Media | Alto | Testing exhaustivo de tipos JSONB, arrays |
| JWT secret débil o expuesto | Media | Crítico | Generar secret fuerte, nunca commitear |
| Permisos RBAC mal implementados | Media | Alto | Tests de roles, verificar cada endpoint |

### **FASE 2: DEPLOY WEB**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| CORS mal configurado | Alta | Alto | Configurar origins explícitos |
| Connection pooling insuficiente | Media | Medio | Usar `pg` con pool, configurar `max` connections |
| Variables de entorno no sincronizadas | Media | Alto | Usar `.env.example` como referencia, documentar |

### **FASE 3: ERRORES**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Logs llenan disco | Baja | Medio | Rotación de logs con Winston transports |
| Stack traces expuestos en producción | Media | Medio | Verificar `NODE_ENV === 'production'` |

### **FASE 4: DESKTOP**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| PGlite permisos en Windows | Media | Alto | Testing en Windows limpio, usar `%APPDATA%` |
| Firma digital costosa | Alta | Bajo | Distribuir sin firma en v1, agregar después |
| Auto-updater falla silenciosamente | Media | Medio | Logging de updater, fallback manual |

### **FASE 5: UX/UI**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Cambios subjetivos sin validación | Alta | Bajo | Feedback de usuarios beta, A/B testing |
| Responsive incompleto | Media | Medio | Priorizar flujos críticos mobile |

### **FASE 6: i18n**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Traducciones incorrectas | Alta | Medio | Revisión profesional, comunidad |
| Textos sin traducir | Media | Medio | Script para detectar strings hardcoded |

### **FASE 7: DATOS REALES**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| CSV parsing falla con formatos inesperados | Alta | Medio | Validación estricta, reportar errores claros |
| Import duplica datos | Media | Alto | Verificar unicidad, transacciones SQL |

### **FASE 8: INTEGRACIONES**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Límites de free tier de email | Alta | Bajo | Documentar límites, ofrecer upgrade |
| PDF generation lenta | Media | Medio | Queue con BullMQ, respuesta async |

### **FASE 9: DOCUMENTACIÓN**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| Documentación desactualizada | Alta | Medio | Versionado de docs, actualizaciones en releases |

### **FASE 10: BELLA AVANZADA**
| Riesgo | Probabilidad | Impacto | Mitigación |
|--------|--------------|---------|------------|
| RAG agrega complejidad sin valor claro | Media | Medio | Validar con usuarios antes de implementar |
| Costos de embeddings | Media | Medio | Caché de embeddings, limitar documentos |

---

## G. MÉTRICAS DE ÉXITO

### **Producto Web**:
- ✅ URL pública accesible 24/7
- ✅ HTTPS configurado
- ✅ Login funcional con roles
- ✅ Tiempo de respuesta API < 500ms p95
- ✅ BELLA responde < 5s p95

### **Producto Desktop**:
- ✅ `.exe` instalable en Windows 10/11
- ✅ Operación offline completa
- ✅ Tamaño instalador < 200 MB
- ✅ Auto-updater funcional

### **Calidad**:
- ✅ 0 errores críticos en testing E2E
- ✅ Logs capturan errores sin exponer datos sensibles
- ✅ Cobertura de autenticación 100% (todos los endpoints protegidos)

### **Documentación**:
- ✅ Guía de deployment permite a un dev nuevo hacer deploy en < 2h
- ✅ Manual de usuario permite a no técnico usar la app en < 30min

---

## H. PROMPT QUIRÚRGICO PARA FASE 1

```
# 🎯 IMPLEMENTACIÓN: FASE 1 - AUTENTICACIÓN Y BASE DE DATOS CLOUD

## CONTEXTO
Estás trabajando en REPORTER, una plataforma operacional de gestión de incidentes en Chile. 
Actualmente funciona sin autenticación (completamente abierta) y usa PGlite (DB embebida local).

## OBJETIVO DE ESTA FASE
Implementar sistema de autenticación completo con roles + migrar a PostgreSQL cloud + sistema de migraciones.

## ARQUITECTURA ACTUAL
- **Backend**: Node.js + Express en `/app/backend/desktop-server.js` (puerto 3001)
- **Frontend**: React + Vite + TypeScript en `/app/frontend/src/` (puerto 3000)
- **DB actual**: PGlite embebida (SQLite-like) en `/app/backend/reporter.db/`
- **Estado**: Sin auth, sin usuarios, todas las rutas públicas

## TAREAS ESPECÍFICAS

### TAREA 1.1: Crear esquema de autenticación en DB

**Archivos a crear**:
1. `/app/backend/db/migrations/001_initial_schema.js`
   - Migración que crea todo el esquema actual (snapshots, reports, incidents, corrective_actions, evidence, geofence_zones, geofence_events, ticket_history)
   - Usar Knex.js

2. `/app/backend/db/migrations/002_add_auth_tables.js`
   - Crear tabla `users`:
     ```sql
     CREATE TABLE users (
       id UUID PRIMARY KEY,
       email TEXT UNIQUE NOT NULL,
       password_hash TEXT NOT NULL,
       full_name TEXT NOT NULL,
       role TEXT NOT NULL CHECK (role IN ('admin', 'operator', 'analyst', 'supervisor')),
       is_active BOOLEAN DEFAULT TRUE,
       created_at TIMESTAMPTZ DEFAULT NOW(),
       last_login_at TIMESTAMPTZ
     );
     ```
   - Crear tabla `user_sessions`:
     ```sql
     CREATE TABLE user_sessions (
       id UUID PRIMARY KEY,
       user_id UUID REFERENCES users(id) ON DELETE CASCADE,
       token_hash TEXT NOT NULL,
       expires_at TIMESTAMPTZ NOT NULL,
       ip_address TEXT,
       user_agent TEXT,
       created_at TIMESTAMPTZ DEFAULT NOW()
     );
     ```
   - Crear tabla `audit_logs`:
     ```sql
     CREATE TABLE audit_logs (
       id UUID PRIMARY KEY,
       user_id UUID REFERENCES users(id),
       action TEXT NOT NULL,
       resource_type TEXT NOT NULL,
       resource_id UUID,
       details JSONB,
       ip_address TEXT,
       created_at TIMESTAMPTZ DEFAULT NOW()
     );
     ```
   - Crear índices apropiados

3. `/app/backend/knexfile.js`
   - Configuración de Knex para migraciones
   - Desarrollo: PGlite (local)
   - Producción: PostgreSQL (leer `DATABASE_URL` de env)

**Archivos a modificar**:
- `/app/backend/package.json`: agregar `knex`, `pg`, `bcrypt`, `jsonwebtoken`

**Comandos a ejecutar**:
```bash
cd /app/backend
npm install knex pg bcrypt jsonwebtoken
npx knex migrate:latest
```

**Validación**:
- Ejecutar migraciones sin errores
- Verificar que tablas se crean correctamente
- Probar rollback: `npx knex migrate:rollback`

---

### TAREA 1.2: Implementar backend de autenticación

**Archivos a crear**:
1. `/app/backend/middleware/auth.js`
   ```javascript
   import jwt from 'jsonwebtoken';
   
   export function requireAuth(req, res, next) {
     const authHeader = req.headers.authorization;
     if (!authHeader || !authHeader.startsWith('Bearer ')) {
       return res.status(401).json({ error: 'No autorizado' });
     }
     
     const token = authHeader.substring(7);
     try {
       const decoded = jwt.verify(token, process.env.JWT_SECRET);
       req.user = decoded;  // { id, email, role }
       next();
     } catch (err) {
       return res.status(401).json({ error: 'Token inválido o expirado' });
     }
   }
   
   export function requireRole(...roles) {
     return (req, res, next) => {
       if (!req.user || !roles.includes(req.user.role)) {
         return res.status(403).json({ error: 'Permisos insuficientes' });
       }
       next();
     };
   }
   
   export function auditLog(action, resourceType) {
     return async (req, res, next) => {
       // Registrar en audit_logs después de la acción
       const originalJson = res.json;
       res.json = function(data) {
         // Log audit
         pool.query(
           `INSERT INTO audit_logs (id, user_id, action, resource_type, resource_id, ip_address)
            VALUES ($1, $2, $3, $4, $5, $6)`,
           [randomUUID(), req.user?.id, action, resourceType, data?.id, req.ip]
         ).catch(console.error);
         
         return originalJson.call(this, data);
       };
       next();
     };
   }
   ```

2. `/app/backend/routes/auth.js`
   ```javascript
   import express from 'express';
   import bcrypt from 'bcrypt';
   import jwt from 'jsonwebtoken';
   import { randomUUID } from 'crypto';
   import { z } from 'zod';
   
   const router = express.Router();
   
   const LoginSchema = z.object({
     email: z.string().email(),
     password: z.string().min(6)
   });
   
   const RegisterSchema = z.object({
     email: z.string().email(),
     password: z.string().min(8),
     full_name: z.string().min(2),
     role: z.enum(['admin', 'operator', 'analyst', 'supervisor'])
   });
   
   router.post('/login', async (req, res, next) => {
     try {
       const parsed = LoginSchema.safeParse(req.body);
       if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
       
       const { email, password } = parsed.data;
       
       const { rows } = await pool.query(
         `SELECT id, email, password_hash, full_name, role, is_active 
          FROM users 
          WHERE email = $1`,
         [email]
       );
       
       if (!rows.length) {
         return res.status(401).json({ error: 'Credenciales inválidas' });
       }
       
       const user = rows[0];
       
       if (!user.is_active) {
         return res.status(403).json({ error: 'Usuario desactivado' });
       }
       
       const passwordMatch = await bcrypt.compare(password, user.password_hash);
       if (!passwordMatch) {
         return res.status(401).json({ error: 'Credenciales inválidas' });
       }
       
       const token = jwt.sign(
         { id: user.id, email: user.email, role: user.role },
         process.env.JWT_SECRET,
         { expiresIn: '7d' }
       );
       
       // Actualizar last_login_at
       await pool.query(`UPDATE users SET last_login_at = NOW() WHERE id = $1`, [user.id]);
       
       // Guardar sesión
       const sessionId = randomUUID();
       await pool.query(
         `INSERT INTO user_sessions (id, user_id, token_hash, expires_at, ip_address, user_agent)
          VALUES ($1, $2, $3, NOW() + INTERVAL '7 days', $4, $5)`,
         [sessionId, user.id, token, req.ip, req.headers['user-agent']]
       );
       
       res.json({
         token,
         user: {
           id: user.id,
           email: user.email,
           full_name: user.full_name,
           role: user.role
         }
       });
     } catch (err) {
       next(err);
     }
   });
   
   router.post('/register', requireAuth, requireRole('admin'), async (req, res, next) => {
     try {
       const parsed = RegisterSchema.safeParse(req.body);
       if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
       
       const { email, password, full_name, role } = parsed.data;
       
       // Verificar email único
       const { rows: existing } = await pool.query(`SELECT id FROM users WHERE email = $1`, [email]);
       if (existing.length) {
         return res.status(409).json({ error: 'Email ya registrado' });
       }
       
       const passwordHash = await bcrypt.hash(password, 10);
       const userId = randomUUID();
       
       await pool.query(
         `INSERT INTO users (id, email, password_hash, full_name, role)
          VALUES ($1, $2, $3, $4, $5)`,
         [userId, email, passwordHash, full_name, role]
       );
       
       res.status(201).json({ id: userId, email, full_name, role });
     } catch (err) {
       next(err);
     }
   });
   
   router.post('/logout', requireAuth, async (req, res, next) => {
     try {
       const token = req.headers.authorization.substring(7);
       await pool.query(`DELETE FROM user_sessions WHERE token_hash = $1`, [token]);
       res.status(204).end();
     } catch (err) {
       next(err);
     }
   });
   
   router.get('/me', requireAuth, async (req, res) => {
     res.json(req.user);
   });
   
   export default router;
   ```

**Archivos a modificar**:
- `/app/backend/desktop-server.js`:
  1. Importar middleware auth:
     ```javascript
     import { requireAuth, requireRole, auditLog } from './middleware/auth.js';
     import authRoutes from './routes/auth.js';
     ```
  2. Agregar rutas auth:
     ```javascript
     app.use('/api/auth', authRoutes);
     ```
  3. Proteger rutas existentes (ejemplo):
     ```javascript
     app.get('/api/incidents', requireAuth, async (req, res, next) => { ... });
     app.post('/api/incidents', requireAuth, requireRole('admin', 'operator'), auditLog('create_incident', 'incident'), async (req, res, next) => { ... });
     app.delete('/api/incidents/:id', requireAuth, requireRole('admin'), auditLog('delete_incident', 'incident'), async (req, res, next) => { ... });
     ```
  4. Agregar `JWT_SECRET` a `.env`:
     ```
     JWT_SECRET=tu-secret-super-seguro-aqui-cambialo-en-produccion
     ```

**Seed de usuario admin**:
- Crear `/app/backend/db/seeds/001_admin_user.js`:
  ```javascript
  import bcrypt from 'bcrypt';
  import { randomUUID } from 'crypto';
  
  export async function seed(knex) {
    await knex('users').del();
    
    const passwordHash = await bcrypt.hash('Admin123!', 10);
    
    await knex('users').insert({
      id: randomUUID(),
      email: 'admin@reporter.cl',
      password_hash: passwordHash,
      full_name: 'Administrador',
      role: 'admin',
      is_active: true,
      created_at: new Date()
    });
  }
  ```
- Ejecutar: `npx knex seed:run`

**Validación**:
- Probar login con curl:
  ```bash
  curl -X POST http://localhost:3001/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"admin@reporter.cl","password":"Admin123!"}'
  ```
- Verificar que retorna token JWT
- Probar ruta protegida con token:
  ```bash
  curl -H "Authorization: Bearer <TOKEN>" http://localhost:3001/api/incidents
  ```
- Probar sin token → debe retornar 401

---

### TAREA 1.3: Implementar frontend de autenticación

**Archivos a crear**:
1. `/app/frontend/src/contexts/AuthContext.tsx`
   ```typescript
   import React, { createContext, useContext, useState, useEffect } from 'react';
   import { apiService } from '../services/apiService';
   
   interface User {
     id: string;
     email: string;
     full_name: string;
     role: 'admin' | 'operator' | 'analyst' | 'supervisor';
   }
   
   interface AuthContextType {
     user: User | null;
     login: (email: string, password: string) => Promise<void>;
     logout: () => void;
     isLoading: boolean;
   }
   
   const AuthContext = createContext<AuthContextType | undefined>(undefined);
   
   export function AuthProvider({ children }: { children: React.ReactNode }) {
     const [user, setUser] = useState<User | null>(null);
     const [isLoading, setIsLoading] = useState(true);
     
     useEffect(() => {
       // Verificar si hay token en localStorage al cargar
       const token = localStorage.getItem('reporter_token');
       if (token) {
         fetch(`${apiService.apiRoot}/auth/me`, {
           headers: { 'Authorization': `Bearer ${token}` }
         })
           .then(res => res.json())
           .then(data => setUser(data))
           .catch(() => localStorage.removeItem('reporter_token'))
           .finally(() => setIsLoading(false));
       } else {
         setIsLoading(false);
       }
     }, []);
     
     const login = async (email: string, password: string) => {
       const response = await fetch(`${apiService.apiRoot}/auth/login`, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ email, password })
       });
       
       if (!response.ok) {
         const error = await response.json();
         throw new Error(error.error || 'Error de autenticación');
       }
       
       const data = await response.json();
       localStorage.setItem('reporter_token', data.token);
       setUser(data.user);
     };
     
     const logout = () => {
       const token = localStorage.getItem('reporter_token');
       if (token) {
         fetch(`${apiService.apiRoot}/auth/logout`, {
           method: 'POST',
           headers: { 'Authorization': `Bearer ${token}` }
         });
       }
       localStorage.removeItem('reporter_token');
       setUser(null);
     };
     
     return (
       <AuthContext.Provider value={{ user, login, logout, isLoading }}>
         {children}
       </AuthContext.Provider>
     );
   }
   
   export function useAuth() {
     const context = useContext(AuthContext);
     if (!context) {
       throw new Error('useAuth debe usarse dentro de AuthProvider');
     }
     return context;
   }
   ```

2. `/app/frontend/src/components/LoginPage.tsx`
   ```typescript
   import { useState } from 'react';
   import { useAuth } from '../contexts/AuthContext';
   import { Button } from './ui/button';
   import { Input } from './ui/input';
   import { Label } from './ui/label';
   import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
   
   export function LoginPage() {
     const [email, setEmail] = useState('');
     const [password, setPassword] = useState('');
     const [error, setError] = useState('');
     const [isLoading, setIsLoading] = useState(false);
     const { login } = useAuth();
     
     const handleSubmit = async (e: React.FormEvent) => {
       e.preventDefault();
       setError('');
       setIsLoading(true);
       
       try {
         await login(email, password);
       } catch (err: any) {
         setError(err.message || 'Error al iniciar sesión');
       } finally {
         setIsLoading(false);
       }
     };
     
     return (
       <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-900 to-slate-800">
         <Card className="w-full max-w-md">
           <CardHeader>
             <CardTitle className="text-2xl text-center">Reporter</CardTitle>
             <p className="text-center text-muted-foreground">Iniciar sesión</p>
           </CardHeader>
           <CardContent>
             <form onSubmit={handleSubmit} className="space-y-4">
               <div>
                 <Label htmlFor="email">Email</Label>
                 <Input
                   id="email"
                   type="email"
                   value={email}
                   onChange={(e) => setEmail(e.target.value)}
                   required
                   disabled={isLoading}
                 />
               </div>
               <div>
                 <Label htmlFor="password">Contraseña</Label>
                 <Input
                   id="password"
                   type="password"
                   value={password}
                   onChange={(e) => setPassword(e.target.value)}
                   required
                   disabled={isLoading}
                 />
               </div>
               {error && (
                 <div className="text-sm text-red-500">{error}</div>
               )}
               <Button type="submit" className="w-full" disabled={isLoading}>
                 {isLoading ? 'Iniciando sesión...' : 'Iniciar sesión'}
               </Button>
             </form>
             <p className="mt-4 text-xs text-center text-muted-foreground">
               Usuario de prueba: admin@reporter.cl / Admin123!
             </p>
           </CardContent>
         </Card>
       </div>
     );
   }
   ```

3. `/app/frontend/src/components/PrivateRoute.tsx`
   ```typescript
   import { Navigate } from 'react-router-dom';
   import { useAuth } from '../contexts/AuthContext';
   
   interface PrivateRouteProps {
     children: React.ReactNode;
     allowedRoles?: string[];
   }
   
   export function PrivateRoute({ children, allowedRoles }: PrivateRouteProps) {
     const { user, isLoading } = useAuth();
     
     if (isLoading) {
       return <div className="flex items-center justify-center min-h-screen">Cargando...</div>;
     }
     
     if (!user) {
       return <Navigate to="/login" replace />;
     }
     
     if (allowedRoles && !allowedRoles.includes(user.role)) {
       return <div className="p-8 text-center">No tienes permisos para acceder a esta página</div>;
     }
     
     return <>{children}</>;
   }
   ```

**Archivos a modificar**:
- `/app/frontend/src/App.tsx`:
  ```typescript
  import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
  import { AuthProvider, useAuth } from './contexts/AuthContext';
  import { LoginPage } from './components/LoginPage';
  import { PrivateRoute } from './components/PrivateRoute';
  import { SantiagoSecurityHub } from './components/SantiagoSecurityHub';
  // ... otros imports
  
  function AppRoutes() {
    const { user } = useAuth();
    
    return (
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route
          path="/*"
          element={
            <PrivateRoute>
              <SantiagoSecurityHub />
              {/* Aquí irían las demás rutas protegidas */}
            </PrivateRoute>
          }
        />
      </Routes>
    );
  }
  
  function App() {
    return (
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    );
  }
  
  export default App;
  ```

- `/app/frontend/src/services/apiService.ts`:
  - Agregar interceptor para incluir token en todas las requests:
    ```typescript
    const token = localStorage.getItem('reporter_token');
    const headers = {
      'Content-Type': 'application/json',
      ...(token && { 'Authorization': `Bearer ${token}` })
    };
    ```

- `/app/frontend/package.json`:
  - Agregar `react-router-dom` si no está:
    ```bash
    cd /app/frontend
    yarn add react-router-dom
    ```

**Validación**:
- Abrir `http://localhost:3000` → debe redirigir a `/login`
- Ingresar credenciales correctas → debe redirigir a la app
- Verificar que token está en localStorage
- Cerrar y reabrir → debe mantener sesión
- Logout → debe volver a login

---

### TAREA 1.4: Configurar PostgreSQL cloud

**Pasos**:
1. Crear cuenta en Railway (https://railway.app/) o Supabase (https://supabase.com/)
2. Crear nuevo proyecto PostgreSQL
3. Obtener `DATABASE_URL` (formato: `postgresql://user:password@host:port/database`)
4. Agregar a `/app/backend/.env`:
   ```
   DATABASE_URL=postgresql://user:password@host:port/database
   ```
5. Modificar `/app/backend/desktop-server.js`:
   ```javascript
   import pg from 'pg';
   
   // Detectar si estamos en producción o desarrollo
   const isDev = process.env.NODE_ENV !== 'production';
   const usePostgres = process.env.DATABASE_URL && !isDev;
   
   let pool;
   
   if (usePostgres) {
     // Producción: PostgreSQL real
     const { Pool } = pg;
     pool = new Pool({
       connectionString: process.env.DATABASE_URL,
       ssl: { rejectUnauthorized: false }
     });
     console.log('✅ Conectado a PostgreSQL cloud');
   } else {
     // Desarrollo: PGlite local
     import { PGlite } from '@electric-sql/pglite';
     pool = initPool();  // función existente de PGlite
     console.log('✅ Usando PGlite local');
   }
   ```

6. Ejecutar migraciones en cloud:
   ```bash
   DATABASE_URL=postgresql://... npx knex migrate:latest
   DATABASE_URL=postgresql://... npx knex seed:run
   ```

**Validación**:
- Conectar a PostgreSQL cloud con herramienta externa (pgAdmin, TablePlus)
- Verificar que tablas existen
- Verificar que usuario admin está en tabla `users`
- Probar login desde frontend conectado a backend con PostgreSQL cloud

---

## CRITERIOS DE ÉXITO FASE 1

- ✅ Sistema de migraciones con Knex funcional
- ✅ Tablas `users`, `user_sessions`, `audit_logs` creadas
- ✅ Endpoints `/api/auth/login`, `/api/auth/register`, `/api/auth/logout` funcionando
- ✅ Todas las rutas sensibles protegidas con `requireAuth`
- ✅ Roles implementados (admin, operator, analyst, supervisor)
- ✅ Usuario admin seed creado (admin@reporter.cl / Admin123!)
- ✅ Frontend: Login page funcional
- ✅ Frontend: Auth context manejando sesión
- ✅ Frontend: Rutas protegidas con PrivateRoute
- ✅ PostgreSQL cloud conectado y funcional
- ✅ Backend puede alternar entre PGlite (dev) y PostgreSQL (prod)

## TESTING MANUAL REQUERIDO

1. **Login exitoso**:
   - Ir a `http://localhost:3000/login`
   - Ingresar `admin@reporter.cl` / `Admin123!`
   - Debe redirigir a app principal
   - Token debe estar en localStorage

2. **Login fallido**:
   - Ingresar credenciales incorrectas
   - Debe mostrar error claro

3. **Persistencia de sesión**:
   - Hacer login
   - Recargar página
   - Debe mantener sesión (no volver a login)

4. **Logout**:
   - Hacer logout desde la app
   - Debe volver a login
   - Token debe eliminarse de localStorage

5. **Rutas protegidas**:
   - Sin login, intentar acceder a `http://localhost:3000/` directamente
   - Debe redirigir a `/login`

6. **Permisos por rol**:
   - Como admin: Puede crear/editar/eliminar incidentes
   - Como analyst: Solo puede ver (crear endpoint de test para crear usuario analyst)

7. **PostgreSQL cloud**:
   - Configurar `DATABASE_URL` en `.env`
   - Reiniciar backend
   - Verificar que datos persisten en PostgreSQL cloud
   - Login debe funcionar con datos en cloud

## ENTREGABLES

- ✅ Código completo de FASE 1 funcionando
- ✅ Migraciones en `/backend/db/migrations/`
- ✅ Seeds en `/backend/db/seeds/`
- ✅ Middleware auth en `/backend/middleware/auth.js`
- ✅ Rutas auth en `/backend/routes/auth.js`
- ✅ Auth context en `/frontend/src/contexts/AuthContext.tsx`
- ✅ Login page en `/frontend/src/components/LoginPage.tsx`
- ✅ PrivateRoute en `/frontend/src/components/PrivateRoute.tsx`
- ✅ Backend conectado a PostgreSQL cloud
- ✅ Testing manual completo y exitoso

## NOTAS IMPORTANTES

1. **JWT_SECRET**: Debe ser una cadena larga y aleatoria. Generar con:
   ```bash
   node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
   ```

2. **Passwords**: NUNCA almacenar en texto plano. Siempre usar `bcrypt.hash()`.

3. **CORS**: Si frontend y backend están en dominios diferentes, configurar CORS:
   ```javascript
   app.use(cors({
     origin: process.env.FRONTEND_URL || 'http://localhost:3000',
     credentials: true
   }));
   ```

4. **Rate limiting**: Considerar agregar `express-rate-limit` en `/api/auth/login` para prevenir brute force.

5. **Token expiration**: Tokens expiran en 7 días. Implementar refresh tokens en futuras fases si es necesario.

6. **Audit logs**: Se crean automáticamente con middleware `auditLog()`. Revisar en DB después de acciones.

## SIGUIENTES PASOS (FASE 2)

Una vez completada FASE 1:
- Deploy de frontend en Vercel/Netlify
- Deploy de backend en Railway/Render
- Configuración de dominio y HTTPS
- PM2 para gestión de procesos backend

---

**¿LISTO PARA IMPLEMENTAR FASE 1?**

Responde "SÍ, PROCEDER CON FASE 1" para comenzar la implementación.
Si necesitas aclaraciones o ajustes al plan, indícalo ahora.
```

---

## RESUMEN EJECUTIVO

**REPORTER** tiene una base técnica sólida y funcionalidades core completas, pero le falta **productización**:

✅ **Fortalezas actuales**:
- Stack moderno y coherente
- BELLA 2.0 funcional con OpenAI
- Expansión territorial a TODO CHILE
- Código de calidad y bien estructurado

❌ **Gaps críticos**:
- Sin autenticación ni roles
- Sin deployment real (solo dev/preview)
- Desktop packaging incompleto
- Sin multilenguaje
- Manejo de errores básico
- UX/UI funcional pero no pulida

📋 **Plan de 10 fases** para convertir REPORTER en producto real:
1. Auth + DB cloud (3-4 días) ← **CRÍTICO, INICIAR YA**
2. Deploy web real (2-3 días) ← **CRÍTICO**
3. Manejo de errores (2 días) ← **ALTA PRIORIDAD**
4. Desktop .exe (3-4 días) ← **ALTA PRIORIDAD**
5. UX/UI pulido (2-3 días) ← **MEDIA PRIORIDAD**
6. Multilenguaje i18n (2-3 días) ← **ALTA PRIORIDAD**
7. Datos reales (2 días) ← **MEDIA PRIORIDAD**
8. Integraciones (2-3 días) ← **BAJA-MEDIA PRIORIDAD**
9. Documentación final (2 días) ← **CRÍTICA ANTES DE RELEASE**
10. BELLA avanzada (3-4 días) ← **POST-RELEASE**

**Tiempo total estimado**: 25-30 días de desarrollo

**Release v1.0.0 incluye mínimo**:
- FASE 1 + 2 + 3 + 6 + 9 = ~15 días para versión web profesional
- FASE 1 + 4 + 9 = ~10 días adicionales para versión desktop

---

**EL PROMPT QUIRÚRGICO DE FASE 1 ESTÁ LISTO ARRIBA.**  
**¿Proceder con implementación?**
