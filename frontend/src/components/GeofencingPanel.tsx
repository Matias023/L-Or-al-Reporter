import { FormEvent, useEffect, useMemo, useState } from 'react'
import { AlertTriangle, Fence, MapPinned, QrCode, ShieldAlert, ShieldCheck } from 'lucide-react'
import { GeofenceEvent, GeofenceSiteSummary, GeofenceZone } from '../services/apiService'

type Props = {
  siteLabel: string
  zones: GeofenceZone[]
  events: GeofenceEvent[]
  summary: GeofenceSiteSummary | null
  selectedZoneId: string
  onSelectZone: (zoneId: string) => void
  onCreateEvent: (payload: {
    zone_id: string
    event_type: GeofenceEvent['event_type']
    severity?: GeofenceEvent['severity']
    subject_name?: string
    subject_type?: GeofenceEvent['subject_type']
    source?: GeofenceEvent['source']
    notes?: string
  }) => Promise<void>
  onUpdateEvent: (eventId: string, payload: Partial<Pick<GeofenceEvent, 'status' | 'severity' | 'notes'>>) => Promise<void>
}

const ZONE_TYPE_LABEL: Record<GeofenceZone['zone_type'], string> = {
  restricted_access: 'Acceso restringido',
  loading_operation: 'Maniobra de carga',
  technical_room: 'Sala técnica',
  truck_yard: 'Patio de camiones',
  maintenance_work: 'Obra / mantención',
}

const EVENT_TYPE_LABEL: Record<GeofenceEvent['event_type'], string> = {
  entry: 'Ingreso',
  exit: 'Salida',
  dwell: 'Permanencia excesiva',
  after_hours: 'Fuera de horario',
  unauthorized_access: 'Acceso no autorizado',
}

const SUBJECT_TYPE_LABEL: Record<GeofenceEvent['subject_type'], string> = {
  persona: 'Persona',
  vehiculo: 'Vehículo',
  contratista: 'Contratista',
  visita: 'Visita',
}

const SOURCE_LABEL: Record<GeofenceEvent['source'], string> = {
  manual_qr: 'QR',
  manual_guard: 'Guardia',
  gps: 'GPS',
  access_control: 'Control acceso',
}

function toneBySeverity(value: string) {
  if (value === 'high') return 'border-red-500/30 bg-red-500/10 text-red-200'
  if (value === 'medium') return 'border-amber-500/30 bg-amber-500/10 text-amber-200'
  return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
}

function toneByStatus(value: string) {
  if (value === 'open') return 'border-red-500/30 bg-red-500/10 text-red-200'
  if (value === 'reviewed') return 'border-amber-500/30 bg-amber-500/10 text-amber-200'
  return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
}

function formatDate(value?: string | null) {
  if (!value) return '—'
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return value
  return d.toLocaleString('es-CL')
}

export default function GeofencingPanel({ siteLabel, zones, events, summary, selectedZoneId, onSelectZone, onCreateEvent, onUpdateEvent }: Props) {
  const [eventType, setEventType] = useState<GeofenceEvent['event_type']>('entry')
  const [severity, setSeverity] = useState<GeofenceEvent['severity']>('medium')
  const [subjectName, setSubjectName] = useState('')
  const [subjectType, setSubjectType] = useState<GeofenceEvent['subject_type']>('persona')
  const [source, setSource] = useState<GeofenceEvent['source']>('manual_qr')
  const [notes, setNotes] = useState('')
  const [saving, setSaving] = useState(false)

  const selectedZone = useMemo(
    () => zones.find((zone) => zone.id === selectedZoneId) || zones[0] || null,
    [zones, selectedZoneId]
  )

  useEffect(() => {
    if (selectedZone && selectedZoneId !== selectedZone.id) onSelectZone(selectedZone.id)
  }, [selectedZone, selectedZoneId, onSelectZone])

  useEffect(() => {
    if (selectedZone) setSeverity(selectedZone.severity)
  }, [selectedZone?.id])

  async function submitEvent(event: FormEvent) {
    event.preventDefault()
    if (!selectedZone) return
    setSaving(true)
    try {
      await onCreateEvent({
        zone_id: selectedZone.id,
        event_type: eventType,
        severity,
        subject_name: subjectName || undefined,
        subject_type: subjectType,
        source,
        notes: notes || undefined,
      })
      setEventType('entry')
      setSeverity(selectedZone.severity)
      setSubjectName('')
      setSubjectType('persona')
      setSource('manual_qr')
      setNotes('')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="grid grid-cols-1 gap-6 xl:grid-cols-[0.85fr_1.15fr]">
      <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
        <div className="mb-4 flex items-center gap-2 text-white">
          <Fence className="h-5 w-5 text-[#00FF85]" /> Geofencing v1 · {siteLabel}
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Zonas activas</div>
            <div className="mt-2 text-2xl font-bold text-white">{summary?.zones.active ?? zones.filter((zone) => zone.is_active).length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Eventos abiertos</div>
            <div className="mt-2 text-2xl font-bold text-white">{summary?.events.abiertas ?? events.filter((item) => item.status === 'open').length}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-900/40 p-4">
            <div className="text-xs uppercase tracking-[0.22em] text-slate-500">Eventos críticos</div>
            <div className="mt-2 text-2xl font-bold text-white">{summary?.events.criticas ?? events.filter((item) => item.severity === 'high' && item.status !== 'closed').length}</div>
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {zones.map((zone) => (
            <button
              key={zone.id}
              onClick={() => onSelectZone(zone.id)}
              className={`w-full rounded-2xl border p-4 text-left transition ${selectedZone?.id === zone.id ? 'border-[#00FF85] bg-slate-900/70' : 'border-slate-800 bg-slate-900/40 hover:border-slate-700'}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className={`rounded-full border px-2 py-1 text-xs ${toneBySeverity(zone.severity)}`}>{ZONE_TYPE_LABEL[zone.zone_type]}</span>
                <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">{zone.allowed_profiles.join(' · ') || 'Sin perfiles'}</span>
              </div>
              <div className="mt-3 flex items-center gap-2 text-sm font-semibold text-white">
                <MapPinned className="h-4 w-4" /> {zone.zone_name}
              </div>
              <div className="mt-1 text-xs text-slate-400">{zone.schedule?.start || '00:00'} - {zone.schedule?.end || '23:59'} · {zone.is_active ? 'Activa' : 'Inactiva'}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
          <div className="mb-4 flex items-center gap-2 text-white">
            <QrCode className="h-5 w-5 text-[#00FF85]" /> Registrar evento de zona
          </div>
          <div className="mb-4 rounded-xl border border-slate-800 bg-slate-900/40 p-4 text-sm text-slate-300">
            <div className="font-semibold text-white">{selectedZone?.zone_name || 'Selecciona una zona'}</div>
            {selectedZone ? <div className="mt-1">{ZONE_TYPE_LABEL[selectedZone.zone_type]} · {selectedZone.allowed_profiles.join(' · ') || 'Sin perfiles declarados'}</div> : null}
          </div>
          <form onSubmit={submitEvent} className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <select value={eventType} onChange={(e) => setEventType(e.target.value as GeofenceEvent['event_type'])} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
              <option value="entry">Ingreso</option>
              <option value="exit">Salida</option>
              <option value="dwell">Permanencia excesiva</option>
              <option value="after_hours">Fuera de horario</option>
              <option value="unauthorized_access">Acceso no autorizado</option>
            </select>
            <select value={severity} onChange={(e) => setSeverity(e.target.value as GeofenceEvent['severity'])} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
              <option value="low">Criticidad baja</option>
              <option value="medium">Criticidad media</option>
              <option value="high">Criticidad alta</option>
            </select>
            <input value={subjectName} onChange={(e) => setSubjectName(e.target.value)} placeholder="Persona / vehículo / contratista" className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white" />
            <select value={subjectType} onChange={(e) => setSubjectType(e.target.value as GeofenceEvent['subject_type'])} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
              <option value="persona">Persona</option>
              <option value="vehiculo">Vehículo</option>
              <option value="contratista">Contratista</option>
              <option value="visita">Visita</option>
            </select>
            <select value={source} onChange={(e) => setSource(e.target.value as GeofenceEvent['source'])} className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white">
              <option value="manual_qr">QR</option>
              <option value="manual_guard">Guardia</option>
              <option value="gps">GPS</option>
              <option value="access_control">Control de acceso</option>
            </select>
            <div className="rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-slate-300">Zona activa: {selectedZone ? selectedZone.zone_name : '—'}</div>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Observación, autorización, ticket o anomalía detectada" className="min-h-[120px] rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-3 text-sm text-white md:col-span-2" />
            <button disabled={!selectedZone || saving} className="inline-flex items-center gap-2 rounded-xl bg-[#00FF85] px-5 py-3 text-sm font-bold text-[#0A0F1C] disabled:opacity-60 md:col-span-2">
              <ShieldCheck className="h-4 w-4" /> {saving ? 'Registrando...' : 'Registrar evento geofence'}
            </button>
          </form>
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#111927] p-5">
          <div className="mb-4 flex items-center gap-2 text-white">
            <ShieldAlert className="h-5 w-5 text-[#00FF85]" /> Bitácora de eventos de zona
          </div>
          <div className="space-y-3">
            {events.length ? events.map((event) => (
              <div key={event.id} className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`rounded-full border px-2 py-1 text-xs ${toneBySeverity(event.severity)}`}>{EVENT_TYPE_LABEL[event.event_type]}</span>
                  <span className={`rounded-full border px-2 py-1 text-xs ${toneByStatus(event.status)}`}>{event.status === 'open' ? 'Abierto' : event.status === 'reviewed' ? 'Revisado' : 'Cerrado'}</span>
                  <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">{SOURCE_LABEL[event.source]}</span>
                </div>
                <div className="mt-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-white">{event.zone_name}</div>
                    <div className="mt-1 text-sm text-slate-400">{event.subject_name || 'Sin sujeto declarado'} · {SUBJECT_TYPE_LABEL[event.subject_type]}</div>
                    {event.notes ? <div className="mt-1 text-sm text-slate-500">{event.notes}</div> : null}
                    <div className="mt-2 text-xs text-slate-500">{formatDate(event.occurred_at)}</div>
                  </div>
                  <div className="flex flex-col gap-2">
                    {event.status !== 'reviewed' ? <button onClick={() => onUpdateEvent(event.id, { status: 'reviewed' })} className="rounded-lg border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-200">Marcar revisado</button> : null}
                    {event.status !== 'closed' ? <button onClick={() => onUpdateEvent(event.id, { status: 'closed' })} className="rounded-lg border border-emerald-500/40 px-3 py-2 text-xs font-semibold text-emerald-200">Cerrar</button> : null}
                    <button onClick={() => onSelectZone(event.zone_id)} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-semibold text-slate-200">Ir a zona</button>
                  </div>
                </div>
              </div>
            )) : <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-900/30 p-4 text-sm text-slate-400">Aún no hay eventos geofence para esta sede.</div>}
          </div>
          {summary?.top_event_types?.length ? (
            <div className="mt-4 rounded-2xl border border-slate-800 bg-slate-900/30 p-4">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-white"><AlertTriangle className="h-4 w-4 text-[#00FF85]" /> Tendencias recientes</div>
              <div className="flex flex-wrap gap-2">
                {summary.top_event_types.map((item) => (
                  <span key={item.event_type} className="rounded-full border border-slate-700 px-3 py-2 text-xs text-slate-300">{EVENT_TYPE_LABEL[item.event_type]} · {item.count}</span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
