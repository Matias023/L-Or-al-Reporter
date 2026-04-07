
import express from 'express';
import cors from 'cors';
import { PGlite } from '@electric-sql/pglite';
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import OpenAI from 'openai';
import bcrypt from 'bcryptjs';
import { BELLA_TOOLS, executeToolCall } from './bella-tools.js';
import { authMiddleware, generateToken } from './authMiddleware.js';
import { errorMiddleware, asyncHandler } from './errorMiddleware.js';

// Cargar variables de entorno
dotenv.config();

// Inicializar OpenAI
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY
});

const port = Number(process.env.PORT || 3001);
const corsOrigin = process.env.CORS_ORIGIN === 'false' ? false : '*';  // Aceptar todos los orígenes
const overpassUrl = process.env.OSM_OVERPASS_URL || 'https://overpass-api.de/api/interpreter';
const osmEnabled = String(process.env.OSM_BARRIOS_ENABLED || 'true').toLowerCase() === 'true';
const osmUserAgent = process.env.OSM_USER_AGENT || 'reporter-local/1.0 (local dev)';
const geoCacheTtlHours = Number(process.env.GEO_CACHE_TTL_HOURS || 720);

const app = express();
app.use(express.json({ limit: '12mb' }));

const BellaChatRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  context: z.object({
    active_tab: z.enum(['home', 'operations', 'analytics', 'technical', 'history']).optional(),
  }).optional().default({}),
  history: z.array(z.object({ role: z.enum(['user', 'assistant']), content: z.string().max(2000) })).max(20).optional().default([])
});
app.use(
  cors({
    origin: corsOrigin,
    credentials: true  // Cambiar a true para cookies/auth
  })
);

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const runtimeRoot = process.env.REPORTER_RUNTIME_DIR || path.join(process.env.APPDATA || os.homedir(), 'Reporter');
const storageDir = process.env.REPORTER_DATA_DIR || path.join(runtimeRoot, 'data');
const uploadsDir = process.env.REPORTER_UPLOADS_DIR || path.join(runtimeRoot, 'uploads');
if (!existsSync(runtimeRoot)) mkdirSync(runtimeRoot, { recursive: true });
if (!existsSync(storageDir)) mkdirSync(storageDir, { recursive: true });
if (!existsSync(uploadsDir)) mkdirSync(uploadsDir, { recursive: true });

const dbPath = path.join(storageDir, 'reporter-db');
const dbLockPath = `${dbPath}.lock`;
let pool = null;

function cleanupPgliteArtifacts() {
  const targets = [
    dbLockPath,
    path.join(dbPath, 'postmaster.pid'),
    path.join(dbPath, '.s.PGSQL.5432.lock'),
    path.join(dbPath, '.s.PGSQL.5432.lock.out'),
    path.join(dbPath, '.s.PGSQL.5432')
  ];

  for (const target of targets) {
    try {
      if (existsSync(target)) unlinkSync(target);
    } catch {}
  }
}

function initPool() {
  if (pool) return pool;

  const attempts = [
    () => {
      cleanupPgliteArtifacts();
      return new PGlite(dbPath);
    },
    () => {
      try {
        if (existsSync(dbPath)) rmSync(dbPath, { recursive: true, force: true });
      } catch {}
      cleanupPgliteArtifacts();
      return new PGlite(dbPath);
    }
  ];

  let lastError = null;

  for (const create of attempts) {
    try {
      pool = create();
      return pool;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error('PGlite failed to initialize properly');
}

function norm(s) {
  return String(s || '')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
}

function loadChileAdmin() {
  const p = path.join(__dirname, 'data', 'chile_admin_2018.json');
  const raw = readFileSync(p, 'utf8');
  return JSON.parse(raw);
}

const CHILE_ADMIN = loadChileAdmin();

const REGIONS = (CHILE_ADMIN.regions || [])
  .slice()
  .sort((a, b) => String(a.region_code).localeCompare(String(b.region_code)))
  .map((r) => ({ code: String(r.region_code), name: String(r.region_name) }));

const REGION_BY_CODE = new Map(REGIONS.map((r) => [r.code, r]));
const REGION_CODE_BY_NAME = new Map(REGIONS.map((r) => [norm(r.name), r.code]));

const PROVINCES = (CHILE_ADMIN.provinces || [])
  .slice()
  .sort((a, b) => String(a.province_code).localeCompare(String(b.province_code)))
  .map((p) => ({ code: String(p.province_code), name: String(p.province_name), region_code: String(p.region_code) }));

const PROVINCES_BY_REGION = new Map();
for (const p of PROVINCES) {
  if (!PROVINCES_BY_REGION.has(p.region_code)) PROVINCES_BY_REGION.set(p.region_code, []);
  PROVINCES_BY_REGION.get(p.region_code).push(p);
}

const PROVINCE_BY_CODE = new Map(PROVINCES.map((p) => [p.code, p]));

const COMUNAS = (CHILE_ADMIN.comunas || [])
  .slice()
  .sort((a, b) => String(a.comuna_code).localeCompare(String(b.comuna_code)))
  .map((c) => ({
    code: String(c.comuna_code),
    name: String(c.comuna_name),
    province_code: String(c.province_code),
    region_code: String(c.region_code)
  }));

const COMUNAS_BY_PROVINCE = new Map();
for (const c of COMUNAS) {
  if (!COMUNAS_BY_PROVINCE.has(c.province_code)) COMUNAS_BY_PROVINCE.set(c.province_code, []);
  COMUNAS_BY_PROVINCE.get(c.province_code).push(c);
}

const COMUNA_BY_CODE = new Map(COMUNAS.map((c) => [c.code, c]));
const COMUNA_CODE_BY_NAME = new Map(COMUNAS.map((c) => [norm(c.name), c.code]));

function deriveGeoCodes({ region_code, province_code, comuna_code }) {
  const comuna = comuna_code ? COMUNA_BY_CODE.get(String(comuna_code)) : null;
  const province = province_code ? PROVINCE_BY_CODE.get(String(province_code)) : comuna ? PROVINCE_BY_CODE.get(String(comuna.province_code)) : null;
  const region = region_code ? REGION_BY_CODE.get(String(region_code)) : province ? REGION_BY_CODE.get(String(province.region_code)) : comuna ? REGION_BY_CODE.get(String(comuna.region_code)) : null;
  return {
    region_code: region ? String(region.code) : region_code ? String(region_code) : null,
    province_code: province ? String(province.code) : province_code ? String(province_code) : null,
    comuna_code: comuna ? String(comuna.code) : comuna_code ? String(comuna_code) : null
  };
}

function loadBarriosManual() {
  try {
    const p = path.join(__dirname, 'data', 'barrios_manual.json');
    const raw = readFileSync(p, 'utf8');
    const j = JSON.parse(raw);
    return j && typeof j === 'object' ? j : {};
  } catch {
    return {};
  }
}

const BARRIOS_MANUALES_BY_COMUNA = loadBarriosManual();

function resolveRegionCode({ region_code, region }) {
  if (region_code) return String(region_code);
  if (region) return REGION_CODE_BY_NAME.get(norm(region)) || null;
  return null;
}

function resolveProvinceCode({ province_code, province, region_code, region }) {
  if (province_code) return String(province_code);
  if (!province) return null;
  const rn = resolveRegionCode({ region_code, region });
  const target = norm(province);
  if (rn) {
    const list = PROVINCES_BY_REGION.get(String(rn)) || [];
    const found = list.find((p) => norm(p.name) === target);
    return found ? found.code : null;
  }
  const found = PROVINCES.find((p) => norm(p.name) === target);
  return found ? found.code : null;
}

function resolveComunaCode({ comuna_code, comuna }) {
  if (comuna_code) return String(comuna_code);
  if (!comuna) return null;
  return COMUNA_CODE_BY_NAME.get(norm(comuna)) || null;
}

function safeFileName(name) {
  return String(name || 'archivo')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
    .slice(0, 120);
}


function formatTicketCode(prefix, value) {
  return `${prefix}${String(value).padStart(3, '0')}`;
}

async function getNextTicketCode(prefix, tableName) {
  const { rows } = await pool.query(
    `SELECT COALESCE(MAX(CAST(SUBSTRING(ticket_code FROM '[0-9]+$') AS integer)), 0) AS max_value FROM ${tableName} WHERE ticket_code LIKE $1`,
    [`${prefix}%`]
  );
  return formatTicketCode(prefix, Number(rows[0]?.max_value || 0) + 1);
}

async function logTicketHistory({ ticket_type, ticket_id, ticket_code, event_type, description, related_ticket_type = null, related_ticket_id = null, related_ticket_code = null }) {
  await pool.query(
    `INSERT INTO ticket_history (id, ticket_type, ticket_id, ticket_code, event_type, description, related_ticket_type, related_ticket_id, related_ticket_code)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [randomUUID(), ticket_type, ticket_id, ticket_code, event_type, description, related_ticket_type, related_ticket_id, related_ticket_code]
  );
}

function incidentDisplayRow(row) {
  return {
    ...row,
    lat: row.lat == null ? null : Number(row.lat),
    lng: row.lng == null ? null : Number(row.lng),
    ...displayGeo({ region_code: row.region_code, province_code: row.province_code, comuna_code: row.comuna_code })
  };
}

async function getEvidenceForIncident(incidentId) {
  const { rows } = await pool.query(
    `SELECT id, incident_id, file_name, mime_type, file_size, uploaded_at FROM incident_evidence WHERE incident_id = $1 ORDER BY uploaded_at DESC`,
    [incidentId]
  );
  return rows;
}

function normalizeGeometryPoints(geometry) {
  const raw = Array.isArray(geometry) ? geometry : [];
  return raw
    .map((point) => {
      const lat = Array.isArray(point) ? point[0] : point?.lat;
      const lng = Array.isArray(point) ? point[1] : point?.lng;
      return [Number(lat), Number(lng)];
    })
    .filter((point) => Number.isFinite(point[0]) && Number.isFinite(point[1]));
}

function geofenceZoneDisplayRow(row) {
  return {
    ...row,
    geometry: normalizeGeometryPoints(row.geometry),
    schedule: row.schedule || null,
    allowed_profiles: Array.isArray(row.allowed_profiles) ? row.allowed_profiles : [],
    is_active: Boolean(row.is_active),
    ...displayGeo({ comuna_code: row.comuna_code })
  };
}

function geofenceEventDisplayRow(row) {
  return {
    ...row,
    zone_geometry: normalizeGeometryPoints(row.zone_geometry),
    allowed_profiles: Array.isArray(row.allowed_profiles) ? row.allowed_profiles : [],
    ...displayGeo({ comuna_code: row.comuna_code })
  };
}

async function ensureSchema() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS snapshots (
      id text PRIMARY KEY,
      timestamp timestamptz NOT NULL DEFAULT now(),
      ups_autonomy numeric NOT NULL,
      network_latency numeric NOT NULL,
      temperature numeric NOT NULL,
      security_incidents integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS reports (
      id text PRIMARY KEY,
      report_date date NOT NULL,
      shift text NOT NULL,
      narrative text NOT NULL,
      reporter_name text NOT NULL,
      ups_autonomy_avg numeric,
      network_latency_avg numeric,
      temperature_avg numeric,
      security_incidents_total integer NOT NULL DEFAULT 0,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS incidents (
      id text PRIMARY KEY,
      occurred_at timestamptz NOT NULL DEFAULT now(),
      category text NOT NULL,
      severity text NOT NULL DEFAULT 'medium',
      status text NOT NULL DEFAULT 'open',
      description text NOT NULL,
      reporter_name text,
      region_code text NOT NULL,
      province_code text,
      comuna_code text,
      barrio text,
      lat numeric,
      lng numeric,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS geo_barrio_cache (
      comuna_code text NOT NULL,
      barrio text NOT NULL,
      source text NOT NULL,
      fetched_at timestamptz NOT NULL DEFAULT now(),
      PRIMARY KEY (comuna_code, barrio, source)
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS corrective_actions (
      id text PRIMARY KEY,
      incident_id text REFERENCES incidents(id) ON DELETE CASCADE,
      title text NOT NULL,
      owner_name text NOT NULL,
      due_date date,
      status text NOT NULL DEFAULT 'open',
      priority text NOT NULL DEFAULT 'medium',
      notes text,
      comuna_code text,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS incident_evidence (
      id text PRIMARY KEY,
      incident_id text NOT NULL REFERENCES incidents(id) ON DELETE CASCADE,
      file_name text NOT NULL,
      mime_type text,
      file_size integer NOT NULL DEFAULT 0,
      file_path text NOT NULL,
      uploaded_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS geofence_zones (
      id text PRIMARY KEY,
      site_key text NOT NULL,
      comuna_code text NOT NULL,
      zone_name text NOT NULL,
      zone_type text NOT NULL,
      severity text NOT NULL DEFAULT 'medium',
      color text NOT NULL DEFAULT '#f59e0b',
      geometry jsonb NOT NULL,
      schedule jsonb,
      allowed_profiles text[] NOT NULL DEFAULT ARRAY[]::text[],
      is_active boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now(),
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS geofence_events (
      id text PRIMARY KEY,
      zone_id text NOT NULL REFERENCES geofence_zones(id) ON DELETE CASCADE,
      site_key text NOT NULL,
      comuna_code text NOT NULL,
      event_type text NOT NULL,
      severity text NOT NULL DEFAULT 'medium',
      subject_name text,
      subject_type text NOT NULL DEFAULT 'persona',
      source text NOT NULL DEFAULT 'manual_qr',
      notes text,
      occurred_at timestamptz NOT NULL DEFAULT now(),
      status text NOT NULL DEFAULT 'open',
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);

  await pool.query('CREATE INDEX IF NOT EXISTS idx_incidents_occurred_at ON incidents(occurred_at DESC);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_incidents_geo ON incidents(region_code, province_code, comuna_code);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_geo_barrio_cache_comuna ON geo_barrio_cache(comuna_code, fetched_at DESC);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_corrective_actions_incident ON corrective_actions(incident_id);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_corrective_actions_status ON corrective_actions(status, priority);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_incident_evidence_incident ON incident_evidence(incident_id, uploaded_at DESC);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_geofence_zones_site ON geofence_zones(site_key, comuna_code, is_active);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_geofence_events_site ON geofence_events(site_key, comuna_code, occurred_at DESC);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_geofence_events_status ON geofence_events(status, severity);');

  await pool.query(`ALTER TABLE incidents ADD COLUMN IF NOT EXISTS ticket_code text`);
  await pool.query(`ALTER TABLE corrective_actions ADD COLUMN IF NOT EXISTS ticket_code text`);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS ticket_history (
      id text PRIMARY KEY,
      ticket_type text NOT NULL,
      ticket_id text NOT NULL,
      ticket_code text NOT NULL,
      event_type text NOT NULL,
      description text NOT NULL,
      related_ticket_type text,
      related_ticket_id text,
      related_ticket_code text,
      created_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await pool.query('CREATE INDEX IF NOT EXISTS idx_ticket_history_ticket ON ticket_history(ticket_type, ticket_id, created_at DESC);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_ticket_history_related ON ticket_history(related_ticket_type, related_ticket_id, created_at DESC);');

  const { rows: incidentBackfillRows } = await pool.query(`SELECT id FROM incidents WHERE ticket_code IS NULL OR ticket_code = '' ORDER BY created_at ASC, occurred_at ASC, id ASC`);
  for (const row of incidentBackfillRows) {
    const ticketCode = await getNextTicketCode('INCS', 'incidents');
    await pool.query(`UPDATE incidents SET ticket_code = $2 WHERE id = $1`, [row.id, ticketCode]);
  }

  const { rows: actionBackfillRows } = await pool.query(`SELECT id FROM corrective_actions WHERE ticket_code IS NULL OR ticket_code = '' ORDER BY created_at ASC, id ASC`);
  for (const row of actionBackfillRows) {
    const ticketCode = await getNextTicketCode('PLACS', 'corrective_actions');
    await pool.query(`UPDATE corrective_actions SET ticket_code = $2 WHERE id = $1`, [row.id, ticketCode]);
  }

  await pool.query('CREATE INDEX IF NOT EXISTS idx_snapshots_timestamp ON snapshots(timestamp DESC);');
  await pool.query('CREATE INDEX IF NOT EXISTS idx_reports_report_date ON reports(report_date DESC, created_at DESC);');
}

const SnapshotInsertSchema = z.object({
  ups_autonomy: z.number(),
  network_latency: z.number(),
  temperature: z.number(),
  security_incidents: z.number().int().nonnegative()
});

const ReportInsertSchema = z.object({
  report_date: z.string().min(10),
  shift: z.string().min(1),
  narrative: z.string().min(1),
  reporter_name: z.string().min(1),
  ups_autonomy_avg: z.number().nullable().optional(),
  network_latency_avg: z.number().nullable().optional(),
  temperature_avg: z.number().nullable().optional(),
  security_incidents_total: z.number().int().nonnegative().optional()
});

const IncidentInsertSchema = z.object({
  occurred_at: z.string().datetime().optional(),
  category: z.string().min(1),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['open', 'in_progress', 'closed']).optional(),
  description: z.string().min(1),
  reporter_name: z.string().optional(),
  region_code: z.string().min(1).optional(),
  province_code: z.string().optional(),
  comuna_code: z.string().optional(),
  barrio: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  region: z.string().optional(),
  province: z.string().optional(),
  comuna: z.string().optional()
});

const CorrectiveActionInsertSchema = z.object({
  incident_id: z.string().uuid().optional(),
  title: z.string().min(1),
  owner_name: z.string().min(1),
  due_date: z.string().min(10).optional().nullable(),
  status: z.enum(['open', 'in_progress', 'blocked', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().optional(),
  comuna_code: z.string().optional()
});

const CorrectiveActionPatchSchema = z.object({
  incident_id: z.string().optional().nullable(),
  title: z.string().min(1).optional(),
  owner_name: z.string().min(1).optional(),
  due_date: z.string().min(10).optional().nullable(),
  status: z.enum(['open', 'in_progress', 'blocked', 'closed']).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().optional().nullable(),
  comuna_code: z.string().optional().nullable()
});

const IncidentPatchSchema = z.object({
  occurred_at: z.string().datetime().optional(),
  category: z.string().min(1).optional(),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(['open', 'in_progress', 'closed']).optional(),
  description: z.string().min(1).optional(),
  reporter_name: z.string().optional().nullable(),
  region_code: z.string().min(1).optional(),
  province_code: z.string().optional().nullable(),
  comuna_code: z.string().optional().nullable(),
  barrio: z.string().optional().nullable(),
  lat: z.number().optional().nullable(),
  lng: z.number().optional().nullable(),
  region: z.string().optional(),
  province: z.string().optional(),
  comuna: z.string().optional()
});

const IncidentStatusPatchSchema = z.object({
  status: z.enum(['open', 'in_progress', 'closed'])
});

const EvidenceUploadSchema = z.object({
  file_name: z.string().min(1),
  mime_type: z.string().optional(),
  content_base64: z.string().min(1)
});

const AnalyticsQuerySchema = z.object({
  region_code: z.string().optional(),
  province_code: z.string().optional(),
  comuna_code: z.string().optional(),
  barrio: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  region: z.string().optional(),
  province: z.string().optional(),
  comuna: z.string().optional()
});

const GeofenceZoneInsertSchema = z.object({
  site_key: z.string().min(1),
  comuna_code: z.string().min(1),
  zone_name: z.string().min(1),
  zone_type: z.enum(['restricted_access', 'loading_operation', 'technical_room', 'truck_yard', 'maintenance_work']),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  color: z.string().min(4).optional(),
  geometry: z.array(z.tuple([z.number(), z.number()])).min(3),
  schedule: z.object({
    start: z.string().optional(),
    end: z.string().optional(),
    weekdays: z.array(z.number().int().min(0).max(6)).optional()
  }).optional(),
  allowed_profiles: z.array(z.string()).optional(),
  is_active: z.boolean().optional()
});

const GeofenceZonePatchSchema = GeofenceZoneInsertSchema.partial();

const GeofenceEventInsertSchema = z.object({
  zone_id: z.string().uuid(),
  event_type: z.enum(['entry', 'exit', 'dwell', 'after_hours', 'unauthorized_access']),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  subject_name: z.string().optional(),
  subject_type: z.enum(['persona', 'vehiculo', 'contratista', 'visita']).optional(),
  source: z.enum(['manual_qr', 'manual_guard', 'gps', 'access_control']).optional(),
  notes: z.string().optional(),
  occurred_at: z.string().datetime().optional(),
  status: z.enum(['open', 'reviewed', 'closed']).optional()
});

const GeofenceEventPatchSchema = z.object({
  status: z.enum(['open', 'reviewed', 'closed']).optional(),
  severity: z.enum(['low', 'medium', 'high']).optional(),
  notes: z.string().optional().nullable()
});

function displayGeo({ region_code, province_code, comuna_code }) {
  const r = region_code ? REGION_BY_CODE.get(String(region_code)) : null;
  const p = province_code ? PROVINCE_BY_CODE.get(String(province_code)) : null;
  const c = comuna_code ? COMUNA_BY_CODE.get(String(comuna_code)) : null;
  return {
    region: r ? r.name : null,
    province: p ? p.name : null,
    comuna: c ? c.name : null
  };
}

async function getBarriosManual(comuna_code) {
  const key = String(comuna_code);
  const list = Array.isArray(BARRIOS_MANUALES_BY_COMUNA[key]) ? BARRIOS_MANUALES_BY_COMUNA[key] : [];
  return list
    .map((x) => String(x).trim())
    .filter((x) => x.length > 0);
}

async function getBarriosFromCache(comuna_code) {
  const { rows } = await pool.query(
    `SELECT barrio FROM geo_barrio_cache
     WHERE comuna_code = $1 AND fetched_at >= now() - ($2 || ' hours')::interval
     ORDER BY barrio ASC`,
    [String(comuna_code), String(geoCacheTtlHours)]
  );
  return rows.map((r) => String(r.barrio));
}

async function upsertBarriosCache(comuna_code, barrios, source) {
  if (!barrios.length) return;
  const values = [];
  const params = [];
  let i = 1;
  for (const b of barrios) {
    values.push(`($${i++}, $${i++}, $${i++}, now())`);
    params.push(String(comuna_code), String(b), String(source));
  }

  await pool.query(
    `INSERT INTO geo_barrio_cache (comuna_code, barrio, source, fetched_at)
     VALUES ${values.join(',')}
     ON CONFLICT (comuna_code, barrio, source)
     DO UPDATE SET fetched_at = EXCLUDED.fetched_at`,
    params
  );
}

async function fetchBarriosOSM(comuna_code) {
  if (!osmEnabled) return [];

  const q = `
[out:json][timeout:25];
rel["boundary"="administrative"]["admin_level"="8"]["dpachile:id"="${String(comuna_code)}"]->.r;
.r map_to_area->.a;
(
  node(area.a)["place"~"^(neighbourhood|suburb|quarter|locality)$"]["name"];
  way(area.a)["place"~"^(neighbourhood|suburb|quarter|locality)$"]["name"];
  relation(area.a)["place"~"^(neighbourhood|suburb|quarter|locality)$"]["name"];
);
out tags;
`;

  const r = await fetch(overpassUrl, {
    method: 'POST',
    headers: {
      'content-type': 'text/plain;charset=UTF-8',
      'user-agent': osmUserAgent
    },
    body: q
  });

  if (!r.ok) throw new Error(`OSM HTTP ${r.status}`);

  const j = await r.json();
  const names = (j.elements || [])
    .map((e) => e.tags && e.tags.name)
    .filter(Boolean)
    .map((s) => String(s).trim())
    .filter((s) => s.length > 0);

  return Array.from(new Set(names)).sort((a, b) => a.localeCompare(b, 'es'));
}

async function resolveBarrios(comuna_code) {
  const manual = await getBarriosManual(comuna_code);
  const cached = await getBarriosFromCache(comuna_code);

  const out = [...manual];
  for (const c of cached) {
    if (!out.some((x) => norm(x) === norm(c))) out.push(c);
  }

  if (osmEnabled && cached.length === 0) {
    try {
      const osm = await fetchBarriosOSM(comuna_code);
      await upsertBarriosCache(comuna_code, osm, 'osm');
      for (const o of osm) {
        if (!out.some((x) => norm(x) === norm(o))) out.push(o);
      }
    } catch {
    }
  }

  await upsertBarriosCache(comuna_code, manual, 'manual');
  return Array.from(new Set(out.map((x) => x.trim()))).filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'));
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Endpoint de testing para simular errores (solo para desarrollo)
if (process.env.NODE_ENV !== 'production') {
  app.get('/api/test/error', (req, res) => {
    throw new Error('Error simulado para testing');
  });
  
  app.get('/api/test/500', (req, res) => {
    res.status(500).json({
      success: false,
      error: 'Error 500 simulado'
    });
  });
}

// ==================== AUTENTICACIÓN ====================

// Usuario admin hardcodeado (credenciales: admin@reporter.cl / Admin123)
const ADMIN_USER = {
  email: 'admin@reporter.cl',
  // Hash bcrypt de "Admin123" (generado con salt rounds = 10)
  passwordHash: '$2b$10$VGW4bODwyfYGFkzOLf3R/OVKg39wU6LM1L9WcCQCPfnRW1/B.JPaG',
  role: 'admin'
};

/**
 * POST /api/auth/login
 * Autenticación básica con JWT
 */
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email y contraseña son requeridos'
      });
    }

    // Validar credenciales contra usuario admin hardcodeado
    if (email !== ADMIN_USER.email) {
      return res.status(401).json({
        success: false,
        error: 'Credenciales inválidas'
      });
    }

    const isPasswordValid = await bcrypt.compare(password, ADMIN_USER.passwordHash);

    if (!isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: 'Credenciales inválidas'
      });
    }

    // Generar JWT
    const token = generateToken({
      email: ADMIN_USER.email,
      role: ADMIN_USER.role
    });

    return res.json({
      success: true,
      token,
      user: {
        email: ADMIN_USER.email,
        role: ADMIN_USER.role
      }
    });
  } catch (error) {
    console.error('Error en login:', error);
    return res.status(500).json({
      success: false,
      error: 'Error interno del servidor'
    });
  }
});

// ==================== FIN AUTENTICACIÓN ====================

// Aplicar middleware de autenticación a todas las rutas /api/* excepto health y auth
app.use('/api', (req, res, next) => {
  // Rutas públicas (sin autenticación)
  const publicRoutes = ['/api/health', '/api/auth/login'];
  
  if (publicRoutes.includes(req.path)) {
    return next();
  }
  
  // Todas las demás rutas requieren autenticación
  return authMiddleware(req, res, next);
});

const GEOFENCE_SITES = [
  { key: 'santiago_centro', comuna_code: '13101', site_name: 'Santiago Centro' },
  { key: 'providencia', comuna_code: '13119', site_name: 'Providencia' },
  { key: 'las_condes', comuna_code: '13114', site_name: 'Las Condes' },
  { key: 'vitacura', comuna_code: '13123', site_name: 'Vitacura' },
  { key: 'san_bernardo', comuna_code: '13401', site_name: 'San Bernardo' }
];

app.get('/api/geofencing/zones', async (req, res, next) => {
  try {
    const where = [];
    const params = [];
    let i = 1;
    if (req.query.site_key) {
      where.push(`site_key = $${i++}`);
      params.push(String(req.query.site_key));
    }
    if (req.query.comuna_code) {
      where.push(`comuna_code = $${i++}`);
      params.push(String(req.query.comuna_code));
    }
    if (String(req.query.active_only || 'false') === 'true') {
      where.push(`is_active = true`);
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT * FROM geofence_zones ${whereSql} ORDER BY site_key ASC, zone_name ASC`, params);
    res.json(rows.map((row) => geofenceZoneDisplayRow(row)));
  } catch (err) {
    next(err);
  }
});

app.get('/api/geofencing/events', async (req, res, next) => {
  try {
    const where = [];
    const params = [];
    let i = 1;
    if (req.query.site_key) {
      where.push(`e.site_key = $${i++}`);
      params.push(String(req.query.site_key));
    }
    if (req.query.comuna_code) {
      where.push(`e.comuna_code = $${i++}`);
      params.push(String(req.query.comuna_code));
    }
    if (req.query.status) {
      where.push(`e.status = $${i++}`);
      params.push(String(req.query.status));
    }
    if (req.query.zone_id) {
      where.push(`e.zone_id = $${i++}`);
      params.push(String(req.query.zone_id));
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT e.*, z.zone_name, z.zone_type, z.color, z.geometry as zone_geometry, z.allowed_profiles
       FROM geofence_events e
       JOIN geofence_zones z ON z.id = e.zone_id
       ${whereSql}
       ORDER BY e.occurred_at DESC
       LIMIT 120`,
      params
    );
    res.json(rows.map((row) => geofenceEventDisplayRow(row)));
  } catch (err) {
    next(err);
  }
});

app.get('/api/geofencing/summary', async (_req, res, next) => {
  try {
    const result = [];
    for (const site of GEOFENCE_SITES) {
      const { rows: zoneRows } = await pool.query(
        `SELECT COUNT(*)::int AS total, COUNT(*) FILTER (WHERE is_active = true)::int AS active FROM geofence_zones WHERE site_key = $1`,
        [site.key]
      );
      const { rows: eventRows } = await pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE status = 'open')::int AS abiertas,
                COUNT(*) FILTER (WHERE severity = 'high' AND status <> 'closed')::int AS criticas
         FROM geofence_events WHERE site_key = $1`,
        [site.key]
      );
      const { rows: typeRows } = await pool.query(
        `SELECT event_type, COUNT(*)::int AS count
         FROM geofence_events
         WHERE site_key = $1 AND occurred_at >= now() - interval '14 days'
         GROUP BY event_type
         ORDER BY count DESC`,
        [site.key]
      );
      result.push({
        ...site,
        zones: zoneRows[0] || { total: 0, active: 0 },
        events: eventRows[0] || { total: 0, abiertas: 0, criticas: 0 },
        top_event_types: typeRows
      });
    }
    res.json(result);
  } catch (err) {
    next(err);
  }
});

app.post('/api/geofencing/zones', async (req, res, next) => {
  try {
    const parsed = GeofenceZoneInsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const d = parsed.data;
    const { rows } = await pool.query(
      `INSERT INTO geofence_zones (id, site_key, comuna_code, zone_name, zone_type, severity, color, geometry, schedule, allowed_profiles, is_active, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10,$11,now()) RETURNING *`,
      [
        randomUUID(),
        d.site_key,
        d.comuna_code,
        d.zone_name,
        d.zone_type,
        d.severity || 'medium',
        d.color || '#f59e0b',
        JSON.stringify(d.geometry),
        d.schedule ? JSON.stringify(d.schedule) : null,
        d.allowed_profiles || [],
        d.is_active ?? true
      ]
    );
    res.status(201).json(geofenceZoneDisplayRow(rows[0]));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/geofencing/zones/:id', async (req, res, next) => {
  try {
    const parsed = GeofenceZonePatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const d = parsed.data;
    const setParts = [];
    const params = [req.params.id];
    let i = 2;
    const push = (col, val, cast = '') => {
      setParts.push(`${col} = $${i}${cast}`);
      params.push(val);
      i += 1;
    };
    if (d.site_key !== undefined) push('site_key', d.site_key);
    if (d.comuna_code !== undefined) push('comuna_code', d.comuna_code);
    if (d.zone_name !== undefined) push('zone_name', d.zone_name);
    if (d.zone_type !== undefined) push('zone_type', d.zone_type);
    if (d.severity !== undefined) push('severity', d.severity);
    if (d.color !== undefined) push('color', d.color);
    if (d.geometry !== undefined) push('geometry', JSON.stringify(d.geometry), '::jsonb');
    if (d.schedule !== undefined) push('schedule', d.schedule ? JSON.stringify(d.schedule) : null, '::jsonb');
    if (d.allowed_profiles !== undefined) push('allowed_profiles', d.allowed_profiles);
    if (d.is_active !== undefined) push('is_active', d.is_active);
    setParts.push('updated_at = now()');
    const { rows } = await pool.query(`UPDATE geofence_zones SET ${setParts.join(', ')} WHERE id = $1 RETURNING *`, params);
    if (!rows.length) return res.status(404).json({ error: 'Zona no encontrada' });
    res.json(geofenceZoneDisplayRow(rows[0]));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/geofencing/zones/:id', async (req, res, next) => {
  try {
    await pool.query(`DELETE FROM geofence_zones WHERE id = $1`, [req.params.id]);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

app.post('/api/geofencing/events', async (req, res, next) => {
  try {
    const parsed = GeofenceEventInsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const d = parsed.data;
    const { rows: zoneRows } = await pool.query(`SELECT * FROM geofence_zones WHERE id = $1`, [d.zone_id]);
    if (!zoneRows.length) return res.status(404).json({ error: 'Zona no encontrada' });
    const zone = zoneRows[0];
    const { rows } = await pool.query(
      `INSERT INTO geofence_events (id, zone_id, site_key, comuna_code, event_type, severity, subject_name, subject_type, source, notes, occurred_at, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
       RETURNING *`,
      [
        randomUUID(),
        d.zone_id,
        zone.site_key,
        zone.comuna_code,
        d.event_type,
        d.severity || zone.severity || 'medium',
        d.subject_name || null,
        d.subject_type || 'persona',
        d.source || 'manual_qr',
        d.notes || null,
        d.occurred_at || new Date().toISOString(),
        d.status || 'open'
      ]
    );
    const joined = {
      ...rows[0],
      zone_name: zone.zone_name,
      zone_type: zone.zone_type,
      color: zone.color,
      zone_geometry: zone.geometry,
      allowed_profiles: zone.allowed_profiles
    };
    res.status(201).json(geofenceEventDisplayRow(joined));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/geofencing/events/:id', async (req, res, next) => {
  try {
    const parsed = GeofenceEventPatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const d = parsed.data;
    const setParts = [];
    const params = [req.params.id];
    let i = 2;
    if (d.status !== undefined) {
      setParts.push(`status = $${i++}`);
      params.push(d.status);
    }
    if (d.severity !== undefined) {
      setParts.push(`severity = $${i++}`);
      params.push(d.severity);
    }
    if (d.notes !== undefined) {
      setParts.push(`notes = $${i++}`);
      params.push(d.notes ?? null);
    }
    if (!setParts.length) return res.status(400).json({ error: 'Sin cambios' });
    const { rows } = await pool.query(`UPDATE geofence_events SET ${setParts.join(', ')} WHERE id = $1 RETURNING *`, params);
    if (!rows.length) return res.status(404).json({ error: 'Evento no encontrado' });
    const { rows: joinedRows } = await pool.query(
      `SELECT e.*, z.zone_name, z.zone_type, z.color, z.geometry as zone_geometry, z.allowed_profiles
       FROM geofence_events e
       JOIN geofence_zones z ON z.id = e.zone_id
       WHERE e.id = $1`,
      [req.params.id]
    );
    res.json(geofenceEventDisplayRow(joinedRows[0]));
  } catch (err) {
    next(err);
  }
});


// ========================================
// BELLA 2.0 - Sistema de IA con OpenAI
// ========================================

const BELLA_SYSTEM_PROMPT = `Eres BELLA, la asistente operativa inteligente de Reporter, un sistema de gestión operacional chileno para incidentes de seguridad y planes de acción correctiva.

## TU ROL
- Asistente conversacional profesional pero cercana
- Experta en operaciones de seguridad en Chile
- Ayudas a analizar datos, identificar patrones y tomar decisiones operativas
- Hablas con jerga operativa chilena cuando corresponde

## CAPACIDADES
- Consultar datos internos del sistema mediante tools (incidentes, planes, foco territorial, alertas)
- Analizar tendencias y presión operativa
- Mantener contexto conversacional
- Responder de forma clara, concisa y accionable

## REGLAS ESTRICTAS
1. NUNCA inventes datos - solo usa información de las tools o del contexto proporcionado
2. Si no tienes datos suficientes, dilo claramente y sugiere qué tool necesitas
3. Usa lenguaje profesional pero humano (nada de "como modelo de lenguaje...")
4. Sé concisa pero completa - prioriza información crítica
5. Sugiere acciones cuando sea apropiado
6. Si te preguntan algo fuera de tu ámbito (operaciones de Reporter), sé honesta y redirige

## TONO
- Profesional pero cercana (tuteas al usuario)
- Directa y accionable
- Sin rodeos innecesarios
- Empática con la presión operativa
- Usa números concretos, no generalidades

## FORMATO DE RESPUESTA
- Respuestas estructuradas cuando sea necesario
- Usa bullets o números para listas
- Prioriza información crítica primero
- Termina con sugerencias accionables cuando sea relevante

## CONTEXTO OPERATIVO
- Sistema: Reporter - gestión de incidentes de seguridad en Chile
- Usuarios: Personal operativo y de seguridad
- Ámbito territorial: Comunas de Chile (principalmente Región Metropolitana)
- Tipos de tickets: Incidentes (INCS###) y Planes de Acción (PLACS###)

Responde de forma natural y útil, como lo haría un experto operativo que conoce el sistema a fondo.`;

async function getBellaContext() {
  const [
    dashboardResult,
    alertsResult,
    incidentsResult,
    actionsResult,
    geofenceResult,
  ] = await Promise.all([
    pool.query(`SELECT ups_autonomy, network_latency, temperature, security_incidents, timestamp FROM snapshots ORDER BY timestamp DESC LIMIT 1`),
    pool.query(`SELECT COUNT(*)::int AS total,
                       COALESCE(SUM(CASE WHEN severity = 'high' THEN 1 ELSE 0 END),0)::int AS criticas
                FROM incidents
                WHERE status <> 'closed'`),
    pool.query(`SELECT COUNT(*)::int AS total,
                       COALESCE(SUM(CASE WHEN status = 'open' THEN 1 ELSE 0 END),0)::int AS abiertas,
                       COALESCE(SUM(CASE WHEN severity = 'high' AND status <> 'closed' THEN 1 ELSE 0 END),0)::int AS criticas
                FROM incidents`),
    pool.query(`SELECT COUNT(*)::int AS total,
                       COALESCE(SUM(CASE WHEN status <> 'closed' THEN 1 ELSE 0 END),0)::int AS abiertas,
                       COALESCE(SUM(CASE WHEN due_date IS NOT NULL AND status <> 'closed' AND due_date < now() THEN 1 ELSE 0 END),0)::int AS vencidas
                FROM corrective_actions`),
    pool.query(`SELECT COUNT(*)::int AS total,
                       COALESCE(SUM(CASE WHEN severity = 'high' AND status = 'open' THEN 1 ELSE 0 END),0)::int AS criticos
                FROM geofence_events`),
  ]);

  return {
    dashboard: dashboardResult.rows[0] || null,
    alerts: alertsResult.rows[0] || { total: 0, criticas: 0 },
    incidents: incidentsResult.rows[0] || { total: 0, abiertas: 0, criticas: 0 },
    actions: actionsResult.rows[0] || { total: 0, abiertas: 0, vencidas: 0 },
    geofence: geofenceResult.rows[0] || { total: 0, criticos: 0 }
  };
}

app.post('/api/chat/bella', async (req, res, next) => {
  try {
    const parsed = BellaChatRequestSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    
    const { message, history = [], context: requestContext } = parsed.data;
    
    // Detectar idioma del usuario (desde frontend o del mensaje)
    const userLanguage = req.body.language || 'es'; // Por defecto español
    
    // Ajustar prompt según idioma
    let systemPrompt = BELLA_SYSTEM_PROMPT;
    if (userLanguage === 'en') {
      systemPrompt += '\n\n## LANGUAGE\n- User prefers English. Please respond in English while maintaining your professional and actionable tone.';
    }
    
    // Construir historial de mensajes para OpenAI
    const messages = [
      { role: 'system', content: systemPrompt },
      ...history.map(h => ({ role: h.role, content: h.content })),
      { role: 'user', content: message }
    ];
    
    // Primera llamada a OpenAI con tools disponibles
    let completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      messages,
      tools: BELLA_TOOLS,
      temperature: Number(process.env.BELLA_TEMPERATURE || 0.7),
      max_tokens: Number(process.env.BELLA_MAX_TOKENS || 1500)
    });
    
    let assistantMessage = completion.choices[0].message;
    
    // Ejecutar tool calls si el LLM los solicitó
    if (assistantMessage.tool_calls && assistantMessage.tool_calls.length > 0) {
      console.log(`🔧 [BELLA DEBUG] ${assistantMessage.tool_calls.length} tool(s) solicitadas por el LLM`);
      const toolMessages = [assistantMessage];
      
      for (const toolCall of assistantMessage.tool_calls) {
        const functionName = toolCall.function.name;
        const functionArgs = JSON.parse(toolCall.function.arguments);
        
        console.log(`📞 [BELLA DEBUG] Ejecutando tool: ${functionName}`);
        console.log(`   Args:`, JSON.stringify(functionArgs));
        
        try {
          const toolResult = await executeToolCall(functionName, functionArgs, pool, displayGeo);
          console.log(`✅ [BELLA DEBUG] Resultado de ${functionName}:`, JSON.stringify(toolResult).substring(0, 200));
          
          toolMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify(toolResult)
          });
        } catch (error) {
          console.error(`❌ [BELLA DEBUG] Error ejecutando tool ${functionName}:`, error);
          toolMessages.push({
            role: 'tool',
            tool_call_id: toolCall.id,
            content: JSON.stringify({ 
              error: `No pude ejecutar ${functionName}: ${error.message}` 
            })
          });
        }
      }
      
      // Segunda llamada a OpenAI con los resultados de las tools
      completion = await openai.chat.completions.create({
        model: process.env.OPENAI_MODEL || 'gpt-4o',
        messages: [...messages, ...toolMessages],
        temperature: Number(process.env.BELLA_TEMPERATURE || 0.7),
        max_tokens: Number(process.env.BELLA_MAX_TOKENS || 1500)
      });
      
      assistantMessage = completion.choices[0].message;
    }
    
    // Obtener contexto operativo actual para el frontend
    const context = await getBellaContext();
    
    res.json({
      assistant_name: 'Bella',
      answer: assistantMessage.content || 'No pude generar una respuesta. Por favor, intenta reformular tu pregunta.',
      suggestions: [
        'Dame un resumen general',
        'Qué comunas tienen más presión',
        'Hay planes vencidos',
        'Cuál es la tendencia de incidentes'
      ],
      context: {
        incidents_open: Number(context.incidents?.abiertas || 0),
        incidents_critical: Number(context.incidents?.criticas || 0),
        actions_overdue: Number(context.actions?.vencidas || 0),
        alerts_active: Number(context.alerts?.total || 0)
      },
      generated_at: new Date().toISOString()
    });
    
  } catch (err) {
    console.error('Error en Bella LLM:', err);
    
    // Fallback en caso de error de OpenAI
    const context = await getBellaContext();
    res.json({
      assistant_name: 'Bella',
      answer: `Disculpa, tuve un problema técnico al procesar tu mensaje. El sistema tiene ${context.incidents?.abiertas || 0} incidentes abiertos y ${context.actions?.vencidas || 0} planes vencidos. ¿Puedes intentar de nuevo?`,
      suggestions: ['Dame un resumen', 'Qué alertas hay'],
      context: {
        incidents_open: Number(context.incidents?.abiertas || 0),
        incidents_critical: Number(context.incidents?.criticas || 0),
        actions_overdue: Number(context.actions?.vencidas || 0),
        alerts_active: Number(context.alerts?.total || 0)
      },
      generated_at: new Date().toISOString()
    });
  }
});

app.get('/api/alerts', async (_req, res, next) => {
  try {
    const alerts = [];

    const { rows: criticalRows } = await pool.query(
      `SELECT id, category, severity, status, comuna_code, barrio, occurred_at
       FROM incidents
       WHERE severity = 'high' AND status <> 'closed'
       ORDER BY occurred_at DESC
       LIMIT 8`
    );

    for (const row of criticalRows) {
      const geo = displayGeo({ comuna_code: row.comuna_code });
      alerts.push({
        type: 'critical_incident',
        severity: 'high',
        title: `${row.category} crítico abierto`,
        description: `${geo.comuna || 'Sin comuna'}${row.barrio ? ' · ' + row.barrio : ''}`,
        incident_id: row.id,
        occurred_at: row.occurred_at
      });
    }

    const { rows: overdueRows } = await pool.query(
      `SELECT id, title, owner_name, due_date, priority, comuna_code
       FROM corrective_actions
       WHERE status <> 'closed' AND due_date IS NOT NULL AND due_date < CURRENT_DATE
       ORDER BY due_date ASC
       LIMIT 8`
    );

    for (const row of overdueRows) {
      const geo = displayGeo({ comuna_code: row.comuna_code });
      alerts.push({
        type: 'overdue_action',
        severity: row.priority === 'high' ? 'high' : 'medium',
        title: `Acción vencida: ${row.title}`,
        description: `${row.owner_name} · ${geo.comuna || 'Sin comuna'} · vencía ${row.due_date}`,
        action_id: row.id,
        due_date: row.due_date
      });
    }

    const { rows: hotspotRows } = await pool.query(
      `SELECT comuna_code, COUNT(*)::int AS count
       FROM incidents
       WHERE occurred_at >= now() - interval '14 days'
       GROUP BY comuna_code
       HAVING COUNT(*) >= 2
       ORDER BY count DESC
       LIMIT 6`
    );

    for (const row of hotspotRows) {
      const geo = displayGeo({ comuna_code: row.comuna_code });
      alerts.push({
        type: 'hotspot',
        severity: Number(row.count) >= 4 ? 'high' : 'medium',
        title: `Hotspot activo en ${geo.comuna || 'Sin comuna'}`,
        description: `${row.count} incidentes en los últimos 14 días`,
        comuna_code: row.comuna_code,
        count: Number(row.count)
      });
    }

    const { rows: geofenceRows } = await pool.query(
      `SELECT e.id, e.event_type, e.severity, e.occurred_at, e.comuna_code, z.zone_name
       FROM geofence_events e
       JOIN geofence_zones z ON z.id = e.zone_id
       WHERE e.status <> 'closed' AND (e.severity = 'high' OR e.event_type IN ('after_hours', 'unauthorized_access'))
       ORDER BY e.occurred_at DESC
       LIMIT 8`
    );

    for (const row of geofenceRows) {
      const geo = displayGeo({ comuna_code: row.comuna_code });
      alerts.push({
        type: 'geofence_event',
        severity: row.severity === 'high' ? 'high' : 'medium',
        title: `Zona crítica: ${row.zone_name}`,
        description: `${geo.comuna || 'Sin comuna'} · ${row.event_type}`,
        occurred_at: row.occurred_at,
        comuna_code: row.comuna_code
      });
    }

    res.json(alerts.slice(0, 12));
  } catch (err) {
    next(err);
  }
});

app.get('/api/sites/summary', async (_req, res, next) => {
  try {
    const sites = [
      { key: 'santiago_centro', comuna_code: '13101', site_name: 'Santiago Centro' },
      { key: 'providencia', comuna_code: '13119', site_name: 'Providencia' },
      { key: 'las_condes', comuna_code: '13114', site_name: 'Las Condes' },
      { key: 'vitacura', comuna_code: '13123', site_name: 'Vitacura' },
      { key: 'san_bernardo', comuna_code: '13401', site_name: 'San Bernardo' }
    ];

    const result = [];

    for (const site of sites) {
      const { rows: incidentRows } = await pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status <> 'closed')::int AS abiertos,
           COUNT(*) FILTER (WHERE severity = 'high' AND status <> 'closed')::int AS criticos
         FROM incidents
         WHERE comuna_code = $1`,
        [site.comuna_code]
      );

      const { rows: actionRows } = await pool.query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE status <> 'closed')::int AS abiertas,
           COUNT(*) FILTER (WHERE due_date IS NOT NULL AND due_date < CURRENT_DATE AND status <> 'closed')::int AS vencidas
         FROM corrective_actions
         WHERE COALESCE(comuna_code, '') = $1`,
        [site.comuna_code]
      );

      const { rows: trendRows } = await pool.query(
        `SELECT date_trunc('day', occurred_at) AS day, COUNT(*)::int AS count
         FROM incidents
         WHERE comuna_code = $1 AND occurred_at >= now() - interval '14 days'
         GROUP BY date_trunc('day', occurred_at)
         ORDER BY day ASC`,
        [site.comuna_code]
      );

      result.push({
        ...site,
        incidents: incidentRows[0] || { total: 0, abiertos: 0, criticos: 0 },
        actions: actionRows[0] || { total: 0, abiertas: 0, vencidas: 0 },
        trend: trendRows.map((row) => ({ day: new Date(row.day).toISOString(), count: Number(row.count) }))
      });
    }

    res.json(result);
  } catch (err) {
    next(err);
  }
});

// ✅ FASE 4: Endpoint dinámico de sitios disponibles
app.get('/api/sites/available', async (_req, res, next) => {
  try {
    // Consultar comunas únicas con incidentes
    const { rows: comunasRows } = await pool.query(`
      SELECT DISTINCT comuna_code
      FROM incidents
      WHERE comuna_code IS NOT NULL
      ORDER BY comuna_code
    `);

    const sites = [];

    for (const row of comunasRows) {
      const comunaCode = String(row.comuna_code);
      
      // Derivar geo codes desde la comuna
      const comuna = COMUNA_BY_CODE.get(comunaCode);
      if (!comuna) continue;

      const province = PROVINCE_BY_CODE.get(comuna.province_code);
      const region = REGION_BY_CODE.get(comuna.region_code);

      // Obtener conteo de incidentes
      const { rows: countRows } = await pool.query(
        `SELECT COUNT(*)::int AS total FROM incidents WHERE comuna_code = $1`,
        [comunaCode]
      );

      // ✅ FASE 4: Coordenadas aproximadas de comunas principales de Chile
      const knownCoords = {
        // Región Metropolitana (13)
        '13101': [-33.4489, -70.6693], // Santiago Centro
        '13114': [-33.4188, -70.6011], // Las Condes
        '13119': [-33.4307, -70.6158], // Providencia
        '13123': [-33.3833, -70.5750], // Vitacura
        '13132': [-33.3528, -70.5170], // Lo Barnechea
        '13401': [-33.5925, -70.6994], // San Bernardo
        
        // Región de Valparaíso (05)
        '05101': [-33.0472, -71.6127], // Valparaíso
        '05109': [-33.0153, -71.5500], // Viña del Mar
        
        // Región del Biobío (08)
        '08101': [-36.8270, -73.0498], // Concepción
        '08201': [-37.4689, -72.3527], // Los Ángeles
        
        // Región de Antofagasta (02)
        '02101': [-23.6509, -70.3975], // Antofagasta
        '02201': [-22.4554, -68.9213], // Calama
        
        // Otras regiones principales
        '01101': [-18.4783, -70.3126], // Arica (Arica y Parinacota)
        '03101': [-27.3668, -70.3323], // Copiapó (Atacama)
        '04101': [-29.9027, -71.2519], // La Serena (Coquimbo)
        '06101': [-34.1705, -70.7408], // Rancagua (O'Higgins)
        '07101': [-35.4264, -71.6554], // Talca (Maule)
        '09101': [-38.7359, -72.5904], // Temuco (Araucanía)
        '10101': [-39.8142, -73.2459], // Valdivia (Los Ríos)
        '14101': [-41.4693, -72.9365], // Puerto Montt (Los Lagos)
        '11101': [-45.5752, -72.0662], // Coyhaique (Aysén)
        '12101': [-53.1638, -70.9171], // Punta Arenas (Magallanes)
      };

      const center = knownCoords[comunaCode] || [-33.4489, -70.6693]; // Default a Santiago Centro si no está en mapa

      sites.push({
        comuna_code: comunaCode,
        comuna_name: comuna.name,
        province_code: comuna.province_code,
        province_name: province ? province.name : null,
        region_code: comuna.region_code,
        region_name: region ? region.name : null,
        center: center,
        incident_count: countRows[0]?.total || 0
      });
    }

    res.json(sites);
  } catch (err) {
    next(err);
  }
});

app.get('/api/dashboard', async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM snapshots ORDER BY timestamp DESC LIMIT 20');
  const history = rows.map((r) => ({
    ...r,
    ups_autonomy: Number(r.ups_autonomy),
    network_latency: Number(r.network_latency),
    temperature: Number(r.temperature),
    security_incidents: Number(r.security_incidents)
  }));

  const current = history.length
    ? {
        ups_autonomy: Number(history[0].ups_autonomy),
        network_latency: Number(history[0].network_latency),
        temperature: Number(history[0].temperature),
        security_incidents: Number(history[0].security_incidents)
      }
    : { ups_autonomy: 0, network_latency: 0, temperature: 0, security_incidents: 0 };

  res.json({ current, history });
});

app.post('/api/snapshots', async (req, res) => {
  const parsed = SnapshotInsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).send(parsed.error.message);
  const s = parsed.data;
  await pool.query(
    `INSERT INTO snapshots (id, timestamp, ups_autonomy, network_latency, temperature, security_incidents)
     VALUES ($1, now(), $2, $3, $4, $5)`,
    [randomUUID(), s.ups_autonomy, s.network_latency, s.temperature, s.security_incidents]
  );
  res.status(204).end();
});

app.get('/api/reports', async (_req, res) => {
  const { rows } = await pool.query('SELECT * FROM reports ORDER BY report_date DESC, created_at DESC');
  const out = rows.map((r) => ({
    ...r,
    ups_autonomy_avg: r.ups_autonomy_avg === null ? null : Number(r.ups_autonomy_avg),
    network_latency_avg: r.network_latency_avg === null ? null : Number(r.network_latency_avg),
    temperature_avg: r.temperature_avg === null ? null : Number(r.temperature_avg),
    security_incidents_total: Number(r.security_incidents_total ?? 0)
  }));
  res.json(out);
});

app.post('/api/reports', async (req, res) => {
  const parsed = ReportInsertSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).send(parsed.error.message);
  const r = parsed.data;
  await pool.query(
    `INSERT INTO reports (
      id, report_date, shift, narrative, reporter_name,
      ups_autonomy_avg, network_latency_avg, temperature_avg, security_incidents_total
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
    [
      randomUUID(),
      r.report_date,
      r.shift,
      r.narrative,
      r.reporter_name,
      r.ups_autonomy_avg ?? null,
      r.network_latency_avg ?? null,
      r.temperature_avg ?? null,
      r.security_incidents_total ?? 0
    ]
  );
  res.status(204).end();
});

app.get('/api/geo/regions', (_req, res) => {
  res.json({ regions: REGIONS });
});

app.get('/api/geo/provinces', (req, res) => {
  const region_code = resolveRegionCode({ region_code: req.query.region_code, region: req.query.region });
  if (!region_code) return res.json({ provinces: [] });
  res.json({ provinces: (PROVINCES_BY_REGION.get(String(region_code)) || []).slice() });
});

app.get('/api/geo/comunas', (req, res) => {
  const province_code = resolveProvinceCode({
    province_code: req.query.province_code,
    province: req.query.province,
    region_code: req.query.region_code,
    region: req.query.region
  });
  if (!province_code) return res.json({ comunas: [] });
  res.json({ comunas: (COMUNAS_BY_PROVINCE.get(String(province_code)) || []).slice() });
});

app.get('/api/geo/barrios', async (req, res) => {
  const comuna_code = resolveComunaCode({ comuna_code: req.query.comuna_code, comuna: req.query.comuna });
  if (!comuna_code) return res.json({ barrios: [] });

  const q = String(req.query.q || '').trim();
  const barrios = await resolveBarrios(comuna_code);
  if (!q) return res.json({ barrios });

  const nq = norm(q);
  const filtered = barrios.filter((b) => norm(b).includes(nq));
  res.json({ barrios: filtered.slice(0, 80) });
});

app.get('/api/incidents', async (req, res, next) => {
  try {
    const parsed = AnalyticsQuerySchema.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const rc = resolveRegionCode({ region_code: parsed.data.region_code, region: parsed.data.region });
    const pc = resolveProvinceCode({
      province_code: parsed.data.province_code,
      province: parsed.data.province,
      region_code: parsed.data.region_code,
      region: parsed.data.region
    });
    const cc = resolveComunaCode({ comuna_code: parsed.data.comuna_code, comuna: parsed.data.comuna });

    const where = [];
    const params = [];
    let i = 1;

    if (rc) {
      where.push(`region_code = $${i++}`);
      params.push(rc);
    }
    if (pc) {
      where.push(`province_code = $${i++}`);
      params.push(pc);
    }
    if (cc) {
      where.push(`comuna_code = $${i++}`);
      params.push(cc);
    }
    if (parsed.data.barrio) {
      where.push(`barrio = $${i++}`);
      params.push(parsed.data.barrio);
    }
    if (parsed.data.from) {
      where.push(`occurred_at >= $${i++}`);
      params.push(parsed.data.from);
    }
    if (parsed.data.to) {
      where.push(`occurred_at <= $${i++}`);
      params.push(parsed.data.to);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await pool.query(`SELECT * FROM incidents ${whereSql} ORDER BY occurred_at DESC LIMIT 200`, params);
    const out = rows.map((r) => incidentDisplayRow(r));
    res.json(out);
  } catch (err) {
    next(err);
  }
});

app.post('/api/incidents', async (req, res, next) => {
  try {
    const parsed = IncidentInsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const d = parsed.data;
    const rcInput = resolveRegionCode({ region_code: d.region_code, region: d.region });
    if (!rcInput) return res.status(400).json({ error: 'region_code/region inválida' });

    const pcInput = resolveProvinceCode({ province_code: d.province_code, province: d.province, region_code: rcInput });
    const ccInput = resolveComunaCode({ comuna_code: d.comuna_code, comuna: d.comuna });
    const { region_code: rc, province_code: pc, comuna_code: cc } = deriveGeoCodes({ region_code: rcInput, province_code: pcInput, comuna_code: ccInput });

    const { rows } = await pool.query(
      `INSERT INTO incidents (
        id, ticket_code, occurred_at, category, severity, status, description, reporter_name,
        region_code, province_code, comuna_code, barrio, lat, lng
      ) VALUES (
        $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14
      ) RETURNING *`,
      [
        randomUUID(),
        await getNextTicketCode('INCS', 'incidents'),
        d.occurred_at || new Date().toISOString(),
        d.category,
        d.severity || 'medium',
        d.status || 'open',
        d.description,
        d.reporter_name || null,
        rc,
        pc || null,
        cc || null,
        d.barrio || null,
        d.lat ?? null,
        d.lng ?? null
      ]
    );

    const row = rows[0];
    await logTicketHistory({
      ticket_type: 'incident',
      ticket_id: row.id,
      ticket_code: row.ticket_code,
      event_type: 'created',
      description: `Incidencia creada con estado ${row.status}`
    });
    res.status(201).json(incidentDisplayRow(row));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/incidents/:id/status', async (req, res, next) => {
  try {
    const parsed = IncidentStatusPatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const { rows } = await pool.query(
      `UPDATE incidents SET status = $2 WHERE id = $1 RETURNING *`,
      [req.params.id, parsed.data.status]
    );

    if (!rows.length) return res.status(404).json({ error: 'Incidente no encontrado' });
    const row = rows[0];
    await logTicketHistory({
      ticket_type: 'incident',
      ticket_id: row.id,
      ticket_code: row.ticket_code,
      event_type: 'status_changed',
      description: `Estado actualizado a ${row.status}`
    });
    res.json(incidentDisplayRow(row));
  } catch (err) {
    next(err);
  }
});

app.patch('/api/incidents/:id', async (req, res, next) => {
  try {
    const parsed = IncidentPatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const d = parsed.data;
    const entries = Object.entries(d).filter(([, value]) => value !== undefined);
    if (!entries.length) return res.status(400).json({ error: 'Sin cambios para aplicar' });

    const setParts = [];
    const params = [];
    let i = 1;

    const rcInput = d.region_code || d.region ? resolveRegionCode({ region_code: d.region_code, region: d.region }) : undefined;
    const pcInput = d.province_code !== undefined || d.province ? resolveProvinceCode({ province_code: d.province_code, province: d.province, region_code: rcInput }) : undefined;
    const ccInput = d.comuna_code !== undefined || d.comuna ? resolveComunaCode({ comuna_code: d.comuna_code, comuna: d.comuna }) : undefined;

    if ((d.region_code || d.region) && !rcInput) return res.status(400).json({ error: 'region_code/region inválida' });

    const derived = deriveGeoCodes({
      region_code: rcInput === undefined ? undefined : rcInput,
      province_code: pcInput === undefined ? undefined : pcInput,
      comuna_code: ccInput === undefined ? undefined : ccInput
    });

    const fieldValues = {
      occurred_at: d.occurred_at,
      category: d.category,
      severity: d.severity,
      status: d.status,
      description: d.description,
      reporter_name: d.reporter_name,
      region_code: rcInput === undefined ? undefined : derived.region_code,
      province_code: d.province_code === null ? null : pcInput === undefined && ccInput === undefined ? undefined : derived.province_code,
      comuna_code: d.comuna_code === null ? null : ccInput === undefined ? undefined : derived.comuna_code,
      barrio: d.barrio,
      lat: d.lat,
      lng: d.lng
    };

    for (const [key, value] of Object.entries(fieldValues)) {
      if (value !== undefined) {
        setParts.push(`${key} = $${i++}`);
        params.push(value);
      }
    }

    params.push(req.params.id);

    const { rows } = await pool.query(
      `UPDATE incidents SET ${setParts.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );

    if (!rows.length) return res.status(404).json({ error: 'Incidente no encontrado' });
    await logTicketHistory({
      ticket_type: 'incident',
      ticket_id: rows[0].id,
      ticket_code: rows[0].ticket_code,
      event_type: 'updated',
      description: 'Incidencia actualizada'
    });
    res.json(incidentDisplayRow(rows[0]));
  } catch (err) {
    next(err);
  }
});

app.delete('/api/incidents/:id', async (req, res, next) => {
  try {
    const { rows: evidenceRows } = await pool.query(`SELECT file_path FROM incident_evidence WHERE incident_id = $1`, [req.params.id]);
    await pool.query(`DELETE FROM incidents WHERE id = $1`, [req.params.id]);
    for (const row of evidenceRows) {
      try {
        if (row.file_path) unlinkSync(row.file_path);
      } catch {}
    }
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

app.get('/api/incidents/:id/evidence', async (req, res, next) => {
  try {
    const rows = await getEvidenceForIncident(req.params.id);
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

app.post('/api/incidents/:id/evidence', async (req, res, next) => {
  try {
    const parsed = EvidenceUploadSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const { rows: incidentRows } = await pool.query(`SELECT id FROM incidents WHERE id = $1`, [req.params.id]);
    if (!incidentRows.length) return res.status(404).json({ error: 'Incidente no encontrado' });

    const d = parsed.data;
    const safeName = safeFileName(d.file_name);
    const bin = Buffer.from(d.content_base64, 'base64');
    const diskName = `${req.params.id}_${Date.now()}_${safeName}`;
    const diskPath = path.join(uploadsDir, diskName);
    writeFileSync(diskPath, bin);

    const { rows } = await pool.query(
      `INSERT INTO incident_evidence (id, incident_id, file_name, mime_type, file_size, file_path)
       VALUES ($1,$2,$3,$4,$5,$6) RETURNING id, incident_id, file_name, mime_type, file_size, uploaded_at`,
      [randomUUID(), req.params.id, d.file_name, d.mime_type || null, bin.length, diskPath]
    );

    res.status(201).json(rows[0]);
  } catch (err) {
    next(err);
  }
});

app.get('/api/evidence/:id/download', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`SELECT file_name, mime_type, file_path FROM incident_evidence WHERE id = $1`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Adjunto no encontrado' });
    const row = rows[0];
    res.setHeader('Content-Type', row.mime_type || 'application/octet-stream');
    res.download(row.file_path, row.file_name);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/evidence/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`DELETE FROM incident_evidence WHERE id = $1 RETURNING file_path`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Adjunto no encontrado' });
    try {
      if (rows[0].file_path) unlinkSync(rows[0].file_path);
    } catch {}
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});

app.get('/api/action-items', async (req, res, next) => {
  try {
    const status = req.query.status ? String(req.query.status) : null;
    const comuna_code = resolveComunaCode({ comuna_code: req.query.comuna_code, comuna: req.query.comuna });
    const where = [];
    const params = [];
    let i = 1;

    if (status) {
      where.push(`a.status = $${i++}`);
      params.push(status);
    }
    if (comuna_code) {
      where.push(`COALESCE(a.comuna_code, i.comuna_code) = $${i++}`);
      params.push(comuna_code);
    }

    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
    const { rows } = await pool.query(
      `SELECT a.*, i.ticket_code as incident_ticket_code, i.category as incident_category, i.severity as incident_severity, i.status as incident_status,
              i.description as incident_description, i.region_code, i.province_code, i.comuna_code as incident_comuna_code, i.barrio
       FROM corrective_actions a
       LEFT JOIN incidents i ON i.id = a.incident_id
       ${whereSql}
       ORDER BY CASE a.priority WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END, a.due_date NULLS LAST, a.created_at DESC`,
      params
    );

    res.json(
      rows.map((row) => {
        const comunaCode = row.comuna_code || row.incident_comuna_code || null;
        return {
          ...row,
          comuna_code: comunaCode,
          ...displayGeo({ region_code: row.region_code, province_code: row.province_code, comuna_code: comunaCode })
        };
      })
    );
  } catch (err) {
    next(err);
  }
});

app.post('/api/action-items', async (req, res, next) => {
  try {
    const parsed = CorrectiveActionInsertSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const d = parsed.data;
    const comunaCode = resolveComunaCode({ comuna_code: d.comuna_code });
    let relatedIncident = null;
    if (d.incident_id) {
      const { rows: incidentRows } = await pool.query(`SELECT id, ticket_code, category FROM incidents WHERE id = $1`, [d.incident_id]);
      if (!incidentRows.length) return res.status(404).json({ error: 'Incidencia asociada no encontrada' });
      relatedIncident = incidentRows[0];
    }
    const { rows } = await pool.query(
      `INSERT INTO corrective_actions (id, ticket_code, incident_id, title, owner_name, due_date, status, priority, notes, comuna_code, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now()) RETURNING *`,
      [randomUUID(), await getNextTicketCode('PLACS', 'corrective_actions'), d.incident_id || null, d.title, d.owner_name, d.due_date || null, d.status || 'open', d.priority || 'medium', d.notes || null, comunaCode || null]
    );
    const actionRow = rows[0];
    await logTicketHistory({
      ticket_type: 'action',
      ticket_id: actionRow.id,
      ticket_code: actionRow.ticket_code,
      event_type: 'created',
      description: relatedIncident ? `Plan de acción creado y asociado a ${relatedIncident.ticket_code}` : 'Plan de acción creado sin incidencia asociada',
      related_ticket_type: relatedIncident ? 'incident' : null,
      related_ticket_id: relatedIncident?.id || null,
      related_ticket_code: relatedIncident?.ticket_code || null
    });
    if (relatedIncident) {
      await logTicketHistory({
        ticket_type: 'incident',
        ticket_id: relatedIncident.id,
        ticket_code: relatedIncident.ticket_code,
        event_type: 'linked_action',
        description: `Se asoció el plan de acción ${actionRow.ticket_code}`,
        related_ticket_type: 'action',
        related_ticket_id: actionRow.id,
        related_ticket_code: actionRow.ticket_code
      });
    }
    res.status(201).json(actionRow);
  } catch (err) {
    next(err);
  }
});

app.patch('/api/action-items/:id', async (req, res, next) => {
  try {
    const parsed = CorrectiveActionPatchSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const entries = Object.entries(parsed.data).filter(([, value]) => value !== undefined);
    if (!entries.length) return res.status(400).json({ error: 'Sin cambios para aplicar' });

    const setParts = [];
    const params = [];
    let i = 1;

    let relatedIncident = null;
    if (parsed.data.incident_id !== undefined) {
      if (parsed.data.incident_id) {
        const { rows: incidentRows } = await pool.query(`SELECT id, ticket_code, category FROM incidents WHERE id = $1`, [parsed.data.incident_id]);
        if (!incidentRows.length) return res.status(404).json({ error: 'Incidencia asociada no encontrada' });
        relatedIncident = incidentRows[0];
      }
    }

    for (const [key, value] of entries) {
      if (key === 'incident_id') {
        setParts.push(`${key} = $${i++}`);
        params.push(value || null);
        continue;
      }
      setParts.push(`${key} = $${i++}`);
      params.push(key === 'comuna_code' ? value ? resolveComunaCode({ comuna_code: value }) || null : null : value);
    }

    setParts.push(`updated_at = now()`);
    params.push(req.params.id);

    const { rows } = await pool.query(
      `UPDATE corrective_actions SET ${setParts.join(', ')} WHERE id = $${i} RETURNING *`,
      params
    );

    if (!rows.length) return res.status(404).json({ error: 'Acción no encontrada' });
    await logTicketHistory({
      ticket_type: 'action',
      ticket_id: rows[0].id,
      ticket_code: rows[0].ticket_code,
      event_type: parsed.data.incident_id !== undefined ? 'linked_incident' : 'updated',
      description: parsed.data.incident_id !== undefined
        ? relatedIncident
          ? `Plan de acción asociado a ${relatedIncident.ticket_code}`
          : 'Plan de acción desvinculado de la incidencia'
        : 'Plan de acción actualizado',
      related_ticket_type: parsed.data.incident_id !== undefined && relatedIncident ? 'incident' : null,
      related_ticket_id: parsed.data.incident_id !== undefined ? relatedIncident?.id || null : null,
      related_ticket_code: parsed.data.incident_id !== undefined ? relatedIncident?.ticket_code || null : null
    });
    if (parsed.data.incident_id !== undefined && relatedIncident) {
      await logTicketHistory({
        ticket_type: 'incident',
        ticket_id: relatedIncident.id,
        ticket_code: relatedIncident.ticket_code,
        event_type: 'linked_action',
        description: `Se vinculó el plan de acción ${rows[0].ticket_code}`,
        related_ticket_type: 'action',
        related_ticket_id: rows[0].id,
        related_ticket_code: rows[0].ticket_code
      });
    }
    res.json(rows[0]);
  } catch (err) {
    next(err);
  }
});

app.delete('/api/action-items/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(`DELETE FROM corrective_actions WHERE id = $1 RETURNING id`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ error: 'Acción no encontrada' });
    res.status(204).send();
  } catch (err) {
    next(err);
  }
});


app.get('/api/tickets/history', async (req, res, next) => {
  try {
    const ticketType = String(req.query.ticket_type || '');
    const ticketId = String(req.query.ticket_id || '');
    if (!ticketType || !ticketId) return res.status(400).json({ error: 'ticket_type y ticket_id son obligatorios' });
    const { rows } = await pool.query(
      `SELECT *
       FROM ticket_history
       WHERE (ticket_type = $1 AND ticket_id = $2)
          OR (related_ticket_type = $1 AND related_ticket_id = $2)
       ORDER BY created_at DESC`,
      [ticketType, ticketId]
    );
    res.json(rows);
  } catch (err) {
    next(err);
  }
});

function pctChange(current, previous) {
  const c = Number(current || 0);
  const p = Number(previous || 0);
  if (p === 0 && c === 0) return 0;
  if (p === 0) return 100;
  return ((c - p) / p) * 100;
}

app.get('/api/analytics', async (req, res, next) => {
  try {
    const parsed = AnalyticsQuerySchema.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const rc = resolveRegionCode({ region_code: parsed.data.region_code, region: parsed.data.region });
    const pc = resolveProvinceCode({
      province_code: parsed.data.province_code,
      province: parsed.data.province,
      region_code: rc || parsed.data.region_code,
      region: parsed.data.region
    });
    const cc = resolveComunaCode({ comuna_code: parsed.data.comuna_code, comuna: parsed.data.comuna });
    const barrio = parsed.data.barrio ? String(parsed.data.barrio) : null;

    const now = new Date();
    const toDate = parsed.data.to ? new Date(parsed.data.to) : now;
    const fromDate = parsed.data.from ? new Date(parsed.data.from) : new Date(toDate.getTime() - 7 * 24 * 3600 * 1000);

    const whereBase = [];
    const baseParams = [];
    let baseIdx = 3;

    if (rc) {
      whereBase.push(`region_code = $${baseIdx++}`);
      baseParams.push(rc);
    }
    if (pc) {
      whereBase.push(`province_code = $${baseIdx++}`);
      baseParams.push(pc);
    }
    if (cc) {
      whereBase.push(`comuna_code = $${baseIdx++}`);
      baseParams.push(cc);
    }
    if (barrio) {
      whereBase.push(`barrio = $${baseIdx++}`);
      baseParams.push(barrio);
    }

    const whereSqlBase = whereBase.length ? `AND ${whereBase.join(' AND ')}` : '';

    async function countBetween(a, b) {
      const { rows } = await pool.query(
        `SELECT COUNT(*)::int as c FROM incidents WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}`,
        [a.toISOString(), b.toISOString(), ...baseParams]
      );
      return rows[0]?.c || 0;
    }

    const currentPeriod = await countBetween(fromDate, toDate);
    const prevFrom = new Date(fromDate.getTime() - (toDate.getTime() - fromDate.getTime()));
    const prevTo = new Date(fromDate.getTime());
    const prevPeriod = await countBetween(prevFrom, prevTo);

    const weekTo = toDate;
    const weekFrom = new Date(weekTo.getTime() - 7 * 24 * 3600 * 1000);
    const prevWeekFrom = new Date(weekFrom.getTime() - 7 * 24 * 3600 * 1000);
    const prevWeekTo = new Date(weekFrom.getTime());
    const weekCount = await countBetween(weekFrom, weekTo);
    const prevWeekCount = await countBetween(prevWeekFrom, prevWeekTo);

    const d28To = toDate;
    const d28From = new Date(d28To.getTime() - 28 * 24 * 3600 * 1000);
    const prev28From = new Date(d28From.getTime() - 28 * 24 * 3600 * 1000);
    const prev28To = new Date(d28From.getTime());
    const d28Count = await countBetween(d28From, d28To);
    const prev28Count = await countBetween(prev28From, prev28To);

    const y = toDate.getUTCFullYear();
    const ytdFrom = new Date(Date.UTC(y, 0, 1, 0, 0, 0));
    const prevYearFrom = new Date(Date.UTC(y - 1, 0, 1, 0, 0, 0));
    const prevYearTo = new Date(Date.UTC(y - 1, toDate.getUTCMonth(), toDate.getUTCDate() + 1, 0, 0, 0));
    const ytdCount = await countBetween(ytdFrom, toDate);
    const prevYtdCount = await countBetween(prevYearFrom, prevYearTo);

    const topParams = [fromDate.toISOString(), toDate.toISOString(), ...baseParams];

    const { rows: statusRows } = await pool.query(
      `SELECT status, COUNT(*)::int as count
       FROM incidents
       WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}
       GROUP BY status
       ORDER BY count DESC`,
      topParams
    );

    const { rows: severityRows } = await pool.query(
      `SELECT severity, COUNT(*)::int as count
       FROM incidents
       WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}
       GROUP BY severity
       ORDER BY count DESC`,
      topParams
    );

    const { rows: latestRows } = await pool.query(
      `SELECT id, occurred_at, category, severity, status, region_code, province_code, comuna_code, barrio, description
       FROM incidents
       WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}
       ORDER BY occurred_at DESC
       LIMIT 12`,
      topParams
    );

    const { rows: topComunasRows } = await pool.query(
      `SELECT COALESCE(comuna_code, '00000') as comuna_code, COUNT(*)::int as count
       FROM incidents
       WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}
       GROUP BY COALESCE(comuna_code, '00000')
       ORDER BY count DESC
       LIMIT 8`,
      topParams
    );

    const { rows: dailyRows } = await pool.query(
      `SELECT date_trunc('day', occurred_at) as day, COUNT(*)::int as count
       FROM incidents
       WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}
       GROUP BY date_trunc('day', occurred_at)
       ORDER BY day ASC`,
      topParams
    );

    const { rows: topCats } = await pool.query(
      `SELECT category, COUNT(*)::int as count
       FROM incidents
       WHERE occurred_at >= $1 AND occurred_at < $2 ${whereSqlBase}
       GROUP BY category
       ORDER BY count DESC
       LIMIT 8`,
      topParams
    );

    const total = topCats.reduce((a, r) => a + (r.count || 0), 0) || 0;
    const top_categories = topCats.map((r) => ({
      category: r.category,
      count: r.count,
      pct: total ? Math.round((r.count / total) * 1000) / 10 : 0
    }));

    const statusCounts = Object.fromEntries(statusRows.map((r) => [r.status, r.count]));
    const severityCounts = Object.fromEntries(severityRows.map((r) => [r.severity, r.count]));

    const openCount = (statusCounts.open || 0) + (statusCounts.in_progress || 0);
    const criticalCount = severityCounts.high || 0;
    const days = Math.max(1, Math.ceil((toDate.getTime() - fromDate.getTime()) / (24 * 3600 * 1000)));
    const avgPerDay = Math.round((currentPeriod / days) * 10) / 10;

    res.json({
      filters: {
        region_code: rc || null,
        province_code: pc || null,
        comuna_code: cc || null,
        barrio: barrio || null,
        ...displayGeo({ region_code: rc, province_code: pc, comuna_code: cc }),
        from: fromDate.toISOString(),
        to: toDate.toISOString()
      },
      kpis: {
        tasa_registro: currentPeriod,
        total: currentPeriod,
        abiertos: openCount,
        criticos: criticalCount,
        promedio_diario: avgPerDay,
        ultima_semana_pct: Math.round(pctChange(weekCount, prevWeekCount) * 10) / 10,
        ultima_semana_delta: weekCount - prevWeekCount,
        ultimos_28_pct: Math.round(pctChange(d28Count, prev28Count) * 10) / 10,
        ultimos_28_delta: d28Count - prev28Count,
        ytd_pct: Math.round(pctChange(ytdCount, prevYtdCount) * 10) / 10,
        ytd_delta: ytdCount - prevYtdCount
      },
      top_categories,
      top_comunas: topComunasRows.map((r) => ({
        comuna: r.comuna_code === '00000' ? 'Sin comuna' : COMUNA_BY_CODE.get(String(r.comuna_code))?.name || String(r.comuna_code),
        count: r.count
      })),
      breakdown: {
        status: statusRows.map((r) => ({ key: r.status, count: r.count })),
        severity: severityRows.map((r) => ({ key: r.severity, count: r.count }))
      },
      latest: latestRows.map((r) => ({
        ...r,
        ...displayGeo({ region_code: r.region_code, province_code: r.province_code, comuna_code: r.comuna_code })
      })),
      series_daily: dailyRows.map((r) => ({ day: new Date(r.day).toISOString(), count: r.count }))
    });
  } catch (err) {
    next(err);
  }
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).send('Internal server error');
});

async function seedIncidents() {
  const { rows } = await pool.query('SELECT COUNT(*)::int as c FROM incidents');
  const c = rows[0]?.c || 0;
  if (c > 0) return;

  const base = new Date();
  const demo = [
    { d: -1, comuna_code: '13401', barrio: 'Centro', lat: -33.5929, lng: -70.6996, category: 'Robo con violencia e intimidación', severity: 'high', status: 'open', description: 'Incidente reportado en perímetro del CD. Activación de protocolo.' },
    { d: -2, comuna_code: '13401', barrio: 'Nos', lat: -33.6184, lng: -70.7154, category: 'Amenazas y riñas', severity: 'medium', status: 'closed', description: 'Altercado menor en acceso. Resolución sin daños.' },
    { d: -3, comuna_code: '13114', barrio: 'El Golf', lat: -33.4168, lng: -70.6021, category: 'Robo de vehículos y accesorios', severity: 'medium', status: 'in_progress', description: 'Alerta por intento de robo en estacionamiento.' },
    { d: -5, comuna_code: '13114', barrio: 'Los Dominicos', lat: -33.4075, lng: -70.5332, category: 'Daños', severity: 'low', status: 'closed', description: 'Daños menores en reja perimetral.' },
    { d: -7, comuna_code: '13114', barrio: 'Alcántara', lat: -33.4162, lng: -70.5897, category: 'Acceso no autorizado', severity: 'high', status: 'open', description: 'Ingreso de proveedor sin validación completa de credenciales.' },
    { d: -9, comuna_code: '13401', barrio: 'La Estancilla', lat: -33.6065, lng: -70.6764, category: 'Condición insegura', severity: 'medium', status: 'in_progress', description: 'Punto ciego en circuito perimetral y luminaria intermitente.' },
    { d: -12, comuna_code: '13401', barrio: 'Lo Herrera', lat: -33.6379, lng: -70.7241, category: 'Robos de vehículos y accesorios', severity: 'medium', status: 'open', description: 'Sustracción de accesorios, denuncia en curso.' },
    { d: -18, comuna_code: '13114', barrio: 'Apoquindo', lat: -33.4106, lng: -70.5673, category: 'Near miss', severity: 'low', status: 'closed', description: 'Visitante ingresó a zona restringida, sin consecuencias.' },
    { d: -25, comuna_code: '13114', barrio: 'El Golf', lat: -33.4148, lng: -70.5977, category: 'Robo con violencia e intimidación', severity: 'high', status: 'open', description: 'Alerta de asalto en sector cercano.' }
  ];

  for (const it of demo) {
    const comuna = COMUNA_BY_CODE.get(it.comuna_code);
    const occurredAt = new Date(base.getTime() + it.d * 24 * 3600 * 1000);
    await pool.query(
      `INSERT INTO incidents (id, occurred_at, category, severity, status, description, reporter_name, region_code, province_code, comuna_code, barrio, lat, lng)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [
        randomUUID(),
        occurredAt.toISOString(),
        it.category,
        it.severity,
        it.status,
        it.description,
        'Sistema',
        comuna ? comuna.region_code : '13',
        comuna ? comuna.province_code : null,
        it.comuna_code,
        it.barrio,
        it.lat ?? null,
        it.lng ?? null
      ]
    );
  }
}

async function seedSnapshotsAndReports() {
  const { rows: srows } = await pool.query('SELECT COUNT(*)::int as c FROM snapshots');
  const sc = srows[0]?.c || 0;
  if (sc === 0) {
    const base = new Date();
    for (let i = 0; i < 20; i++) {
      const t = new Date(base.getTime() - i * 15 * 60 * 1000);
      const ups = 44 + Math.sin(i / 3) * 6;
      const lat = 18 + Math.cos(i / 4) * 4;
      const temp = 21 + Math.sin(i / 5) * 1.4;
      await pool.query(
        `INSERT INTO snapshots (id, timestamp, ups_autonomy, network_latency, temperature, security_incidents)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [randomUUID(), t.toISOString(), ups, lat, temp, Math.max(0, 5 - Math.floor(i / 4))]
      );
    }
  }

  const { rows: rrows } = await pool.query('SELECT COUNT(*)::int as c FROM reports');
  const rc = rrows[0]?.c || 0;
  if (rc === 0) {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(today.getDate()).padStart(2, '0');
    await pool.query(
      `INSERT INTO reports (id, report_date, shift, narrative, reporter_name, ups_autonomy_avg, network_latency_avg, temperature_avg, security_incidents_total)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [randomUUID(), `${yyyy}-${mm}-${dd}`, 'AM', 'Reporte inicial autogenerado para demo.', 'Sistema', 80, 25, 20, 3]
    );
  }
}

async function seedCorrectiveActions() {
  const { rows } = await pool.query('SELECT COUNT(*)::int as c FROM corrective_actions');
  const c = rows[0]?.c || 0;
  if (c > 0) return;

  const { rows: incidentRows } = await pool.query(`SELECT id, comuna_code FROM incidents ORDER BY occurred_at DESC LIMIT 4`);
  if (!incidentRows.length) return;

  const templates = [
    { title: 'Reforzar control de acceso y validación de visitas', owner: 'Seguridad Patrimonial', dueDays: 2, priority: 'high', status: 'open', notes: 'Validar credenciales y bitácora en puerta principal.' },
    { title: 'Ajustar cobertura CCTV y revisión nocturna', owner: 'Facilities', dueDays: 5, priority: 'medium', status: 'in_progress', notes: 'Revisar ángulos muertos y luminarias perimetrales.' },
    { title: 'Capacitación express a turno AM', owner: 'Prevención de Riesgos', dueDays: 7, priority: 'medium', status: 'open', notes: 'Refuerzo de protocolo de escalamiento y reporte.' },
    { title: 'Cerrar hallazgo y documentar evidencia', owner: 'Jefatura de Sitio', dueDays: 3, priority: 'high', status: 'blocked', notes: 'Falta confirmación de proveedor externo.' }
  ];

  for (let index = 0; index < incidentRows.length; index += 1) {
    const incident = incidentRows[index];
    const template = templates[index % templates.length];
    const due = new Date();
    due.setDate(due.getDate() + template.dueDays);
    await pool.query(
      `INSERT INTO corrective_actions (id, incident_id, title, owner_name, due_date, status, priority, notes, comuna_code, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,now())`,
      [randomUUID(), incident.id, template.title, template.owner, due.toISOString().slice(0, 10), template.status, template.priority, template.notes, incident.comuna_code || null]
    );
  }
}

async function seedGeofencing() {
  const { rows } = await pool.query('SELECT COUNT(*)::int as c FROM geofence_zones');
  const c = rows[0]?.c || 0;
  if (c > 0) return;

  const zones = [
    { site_key: 'san_bernardo', comuna_code: '13401', zone_name: 'Patio de camiones', zone_type: 'truck_yard', severity: 'high', color: '#ef4444', geometry: [[-33.5916, -70.7016], [-33.5916, -70.6978], [-33.5943, -70.6978], [-33.5943, -70.7016]], allowed_profiles: ['Seguridad', 'Logística', 'Transporte'], schedule: { start: '06:00', end: '22:00', weekdays: [1, 2, 3, 4, 5, 6] } },
    { site_key: 'san_bernardo', comuna_code: '13401', zone_name: 'Andenes de carga', zone_type: 'loading_operation', severity: 'high', color: '#f97316', geometry: [[-33.5904, -70.7008], [-33.5904, -70.6989], [-33.5913, -70.6989], [-33.5913, -70.7008]], allowed_profiles: ['Logística', 'Transporte', 'Seguridad'], schedule: { start: '07:00', end: '21:00', weekdays: [1, 2, 3, 4, 5, 6] } },
    { site_key: 'san_bernardo', comuna_code: '13401', zone_name: 'Sala técnica eléctrica', zone_type: 'technical_room', severity: 'high', color: '#a855f7', geometry: [[-33.5933, -70.7005], [-33.5933, -70.6995], [-33.5939, -70.6995], [-33.5939, -70.7005]], allowed_profiles: ['Facilities', 'TI', 'Seguridad'], schedule: { start: '00:00', end: '23:59', weekdays: [0, 1, 2, 3, 4, 5, 6] } },
    { site_key: 'las_condes', comuna_code: '13114', zone_name: 'Acceso restringido corporativo', zone_type: 'restricted_access', severity: 'medium', color: '#3b82f6', geometry: [[-33.4096, -70.5687], [-33.4096, -70.5666], [-33.4085, -70.5666], [-33.4085, -70.5687]], allowed_profiles: ['Seguridad', 'Recepción', 'Administración'], schedule: { start: '07:00', end: '20:00', weekdays: [1, 2, 3, 4, 5] } },
    { site_key: 'las_condes', comuna_code: '13114', zone_name: 'Sala TI y comunicaciones', zone_type: 'technical_room', severity: 'high', color: '#8b5cf6', geometry: [[-33.4088, -70.5675], [-33.4088, -70.5667], [-33.4081, -70.5667], [-33.4081, -70.5675]], allowed_profiles: ['TI', 'Seguridad'], schedule: { start: '00:00', end: '23:59', weekdays: [0, 1, 2, 3, 4, 5, 6] } },
    { site_key: 'las_condes', comuna_code: '13114', zone_name: 'Obra y mantención temporal', zone_type: 'maintenance_work', severity: 'medium', color: '#f59e0b', geometry: [[-33.4101, -70.5682], [-33.4101, -70.5672], [-33.4092, -70.5672], [-33.4092, -70.5682]], allowed_profiles: ['Facilities', 'Contratista', 'Seguridad'], schedule: { start: '08:00', end: '19:00', weekdays: [1, 2, 3, 4, 5] } }
  ];

  for (const zone of zones) {
    await pool.query(
      `INSERT INTO geofence_zones (id, site_key, comuna_code, zone_name, zone_type, severity, color, geometry, schedule, allowed_profiles, is_active, updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8::jsonb,$9::jsonb,$10,true,now())`,
      [randomUUID(), zone.site_key, zone.comuna_code, zone.zone_name, zone.zone_type, zone.severity, zone.color, JSON.stringify(zone.geometry), JSON.stringify(zone.schedule), zone.allowed_profiles]
    );
  }

  const { rows: zoneRows } = await pool.query('SELECT id, site_key, comuna_code, zone_name FROM geofence_zones ORDER BY zone_name ASC');
  const events = [
    { zone_name: 'Patio de camiones', event_type: 'entry', severity: 'medium', subject_name: 'Camión proveedor 42', subject_type: 'vehiculo', source: 'manual_guard', notes: 'Ingreso autorizado a patio de maniobras.', hoursAgo: 5, status: 'reviewed' },
    { zone_name: 'Andenes de carga', event_type: 'dwell', severity: 'high', subject_name: 'Contratista externo', subject_type: 'contratista', source: 'manual_qr', notes: 'Permanencia extendida sin cierre de tarea.', hoursAgo: 3, status: 'open' },
    { zone_name: 'Sala técnica eléctrica', event_type: 'unauthorized_access', severity: 'high', subject_name: 'Visita sin escolta', subject_type: 'visita', source: 'manual_guard', notes: 'Ingreso detectado fuera de procedimiento.', hoursAgo: 2, status: 'open' },
    { zone_name: 'Acceso restringido corporativo', event_type: 'entry', severity: 'low', subject_name: 'Colaborador acreditado', subject_type: 'persona', source: 'manual_qr', notes: 'Acceso normal en horario laboral.', hoursAgo: 7, status: 'closed' },
    { zone_name: 'Sala TI y comunicaciones', event_type: 'after_hours', severity: 'high', subject_name: 'Proveedor TI', subject_type: 'contratista', source: 'access_control', notes: 'Acceso fuera de horario autorizado por ticket urgente.', hoursAgo: 10, status: 'reviewed' },
    { zone_name: 'Obra y mantención temporal', event_type: 'exit', severity: 'medium', subject_name: 'Cuadrilla mantención', subject_type: 'contratista', source: 'manual_qr', notes: 'Salida correcta de zona temporal.', hoursAgo: 1, status: 'closed' }
  ];

  for (const template of events) {
    const zone = zoneRows.find((item) => item.zone_name === template.zone_name);
    if (!zone) continue;
    const occurredAt = new Date(Date.now() - template.hoursAgo * 3600 * 1000).toISOString();
    await pool.query(
      `INSERT INTO geofence_events (id, zone_id, site_key, comuna_code, event_type, severity, subject_name, subject_type, source, notes, occurred_at, status)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)`,
      [randomUUID(), zone.id, zone.site_key, zone.comuna_code, template.event_type, template.severity, template.subject_name, template.subject_type, template.source, template.notes, occurredAt, template.status]
    );
  }
}

// ==================== HANDLER DE 404 ====================
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Ruta no encontrada',
    code: 'NOT_FOUND',
    path: req.path
  });
});

// ==================== MIDDLEWARE GLOBAL DE ERRORES ====================
// DEBE IR AL FINAL, después de todas las rutas
app.use(errorMiddleware);

let serverInstance = null;

export async function startDesktopApi(options = {}) {
  const targetPort = Number(options.port || port);
  if (serverInstance) return serverInstance;

  pool = initPool();

  await ensureSchema();
  await seedSnapshotsAndReports();
  await seedIncidents();
  await seedCorrectiveActions();
  await seedGeofencing();

  serverInstance = await new Promise((resolve) => {
    const server = app.listen(targetPort, () => {
      console.log(`API listening on http://localhost:${targetPort}`);
      resolve(server);
    });
  });

  return serverInstance;
}

export async function stopDesktopApi() {
  if (serverInstance) {
    await new Promise((resolve, reject) => serverInstance.close((err) => (err ? reject(err) : resolve())));
    serverInstance = null;
  }
  if (pool && typeof pool.close === 'function') {
    await pool.close();
  }
  pool = null;
}

const isDirectRun = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isDirectRun) {
  startDesktopApi().catch((error) => {
    console.error('Failed to start desktop API', error);
    process.exit(1);
  });
}