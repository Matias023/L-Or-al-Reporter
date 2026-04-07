import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  BarChart3,
  Download,
  FileText,
  Filter,
  MapPin,
  Search,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { apiService, ActionItem } from '../services/apiService'
import { stopReportService } from '../services/stopReportService'

type Kv = { key: string; count: number }

type AnalyticsResponse = {
  filters: {
    region_code: string | null
    province_code: string | null
    comuna_code: string | null
    region: string | null
    province: string | null
    comuna: string | null
    barrio: string | null
    from: string
    to: string
  }
  kpis: {
    tasa_registro: number
    total: number
    abiertos: number
    criticos: number
    promedio_diario: number
    ultima_semana_pct: number
    ultima_semana_delta: number
    ultimos_28_pct: number
    ultimos_28_delta: number
    ytd_pct: number
    ytd_delta: number
  }
  top_categories: { category: string; count: number; pct: number }[]
  top_comunas: { comuna: string; count: number }[]
  breakdown: {
    status: Kv[]
    severity: Kv[]
  }
  series_daily: { day: string; count: number }[]
  latest: {
    id: string
    occurred_at: string
    category: string
    severity: string
    status: string
    region: string
    province: string | null
    comuna: string | null
    barrio: string | null
    description: string
  }[]
}

type Region = { code: string; name: string }
type Province = { code: string; name: string; region_code: string }
type Comuna = { code: string; name: string; province_code: string; region_code: string }
type WeekOption = { key: string; start: string; end: string; label: string; short: string }
type AnalyticsTab = 'estadistica' | 'registros' | 'especialidades'

async function getJSON<T>(url: string): Promise<T> {
  const r = await fetch(url)
  if (!r.ok) throw new Error(`HTTP ${r.status}`)
  return r.json()
}

function labelStatus(s: string) {
  if (s === 'open') return 'Abierto'
  if (s === 'in_progress') return 'En curso'
  if (s === 'closed') return 'Cerrado'
  return s
}

function labelSeverity(s: string) {
  if (s === 'low') return 'Baja'
  if (s === 'medium') return 'Media'
  if (s === 'high') return 'Crítica'
  return s
}

function badgeTone(kind: 'status' | 'severity', v: string) {
  if (kind === 'status') {
    if (v === 'open') return 'border-red-500/30 bg-red-500/10 text-red-200'
    if (v === 'in_progress') return 'border-amber-500/30 bg-amber-500/10 text-amber-200'
    if (v === 'closed') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
  }
  if (kind === 'severity') {
    if (v === 'high') return 'border-red-500/30 bg-red-500/10 text-red-200'
    if (v === 'medium') return 'border-amber-500/30 bg-amber-500/10 text-amber-200'
    if (v === 'low') return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
  }
  return 'border-slate-700 bg-slate-900/40 text-slate-200'
}

function fmtSignedPct(v: number) {
  if (!Number.isFinite(v)) return 'N/D'
  const sign = v > 0 ? '+' : ''
  return `${sign}${v.toFixed(1)}%`
}

function pctLabel(v: number) {
  if (!Number.isFinite(v)) return 'Sin datos comparables'
  if (v > 0) return 'Tendencia al alza'
  if (v < 0) return 'Tendencia a la baja'
  return 'Sin variación'
}

function startOfWeekMonday(date: Date) {
  const d = new Date(date)
  const day = d.getDay()
  const diff = day === 0 ? -6 : 1 - day
  d.setHours(0, 0, 0, 0)
  d.setDate(d.getDate() + diff)
  return d
}

function addDays(date: Date, days: number) {
  const d = new Date(date)
  d.setDate(d.getDate() + days)
  return d
}

function toIso(date: Date) {
  return new Date(date.getTime()).toISOString()
}

function fmtDate(date: Date) {
  return new Intl.DateTimeFormat('es-CL', { day: '2-digit', month: '2-digit', year: 'numeric' }).format(date)
}

function fmtMonthYear(date: Date) {
  return new Intl.DateTimeFormat('es-CL', { month: '2-digit', year: 'numeric' }).format(date)
}

function generateWeekOptions(count = 12): WeekOption[] {
  const currentStart = startOfWeekMonday(new Date())
  return Array.from({ length: count }).map((_, index) => {
    const start = addDays(currentStart, -7 * index)
    const end = addDays(start, 7)
    const key = start.toISOString().slice(0, 10)
    return {
      key,
      start: toIso(start),
      end: toIso(end),
      label: `${fmtDate(start)} al ${fmtDate(addDays(end, -1))}`,
      short: `Semana ${index === 0 ? 'actual' : `-${index}`}`,
    }
  })
}

function MiniKpiCard({ title, value, subtitle }: { title: string; value: string | number; subtitle: string }) {
  return (
    <div className="rounded-xl border border-[#14a34a]/30 bg-[linear-gradient(180deg,rgba(20,163,74,0.22),rgba(20,163,74,0.12))] p-4 text-center shadow-[inset_0_0_0_1px_rgba(255,255,255,0.02)]">
      <div className="text-sm font-semibold text-white/95">{title}</div>
      <div className="mt-2 text-4xl font-black text-white">{value}</div>
      <div className="mt-2 text-sm text-emerald-50/85">{subtitle}</div>
    </div>
  )
}

function DonutCard({
  title,
  data,
  colors,
}: {
  title: string
  data: { key: string; name: string; value: number }[]
  colors: Record<string, string>
}) {
  const total = data.reduce((acc, item) => acc + item.value, 0)
  return (
    <div className="rounded-xl border border-gray-800 bg-[#071510] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="text-sm font-semibold text-gray-200">{title}</div>
        <div className="text-right text-xs text-gray-500">
          <div>Total</div>
          <div className="text-xl font-bold text-white">{total}</div>
        </div>
      </div>
      <div className="mt-2 h-40">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="name" innerRadius={36} outerRadius={58} paddingAngle={2}>
              {data.map((entry) => (
                <Cell key={entry.key} fill={colors[entry.key] || '#64748B'} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ background: '#071510', border: '1px solid #16a34a', borderRadius: 10 }}
              labelStyle={{ color: '#86efac' }}
              formatter={(value: number) => [`${value}`, 'Casos']}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <div className="space-y-2 text-xs">
        {data.map((item) => (
          <div key={item.key} className="flex items-center justify-between gap-3 text-slate-300">
            <span className="inline-flex items-center gap-2 rounded-full border border-slate-700 bg-slate-900/40 px-2 py-1">
              <span className="h-2 w-2 rounded-full" style={{ background: colors[item.key] || '#64748B' }} />
              {item.name}
            </span>
            <span>{item.value}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

function TopBars({ rows }: { rows: { label: string; count: number; pct: number }[] }) {
  return (
    <div className="space-y-5">
      {rows.length ? rows.map((item) => (
        <div key={item.label} className="grid grid-cols-[160px_1fr_auto] items-center gap-4">
          <div className="text-sm text-gray-100">{item.label}</div>
          <div className="h-7 rounded-full border border-emerald-300/40 bg-[#0b1c14] p-1 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.03)]">
            <div className="flex h-full items-center justify-center rounded-full bg-[linear-gradient(180deg,#1f8f4a,#15703a)] text-sm font-bold text-white" style={{ width: `${Math.max(item.pct, 6)}%` }}>
              {Number.isFinite(item.pct) ? `${item.pct}%` : 'N/D'}
            </div>
          </div>
          <div className="text-sm text-gray-300">{item.count}</div>
        </div>
      )) : <div className="text-sm text-gray-500">N/D</div>}
    </div>
  )
}

export default function AnalyticsDashboard() {
  const apiRoot = (import.meta.env.VITE_API_BASE_URL as string | undefined) || (window.location.protocol === 'file:' ? 'http://127.0.0.1:3001' : 'http://localhost:3001')
  const api = `${apiRoot}/api`

  const [regions, setRegions] = useState<Region[]>([])
  const [provinces, setProvinces] = useState<Province[]>([])
  const [comunas, setComunas] = useState<Comuna[]>([])
  const [barrios, setBarrios] = useState<string[]>([])

  const [regionCode, setRegionCode] = useState('13')
  const [provinceCode, setProvinceCode] = useState('')
  const [comunaCode, setComunaCode] = useState('')
  const [barrio, setBarrio] = useState('')
  const weekOptions = useMemo(() => generateWeekOptions(14), [])
  const [selectedWeek, setSelectedWeek] = useState(weekOptions[0]?.key || '')
  const [activeTab, setActiveTab] = useState<AnalyticsTab>('estadistica')

  const [loading, setLoading] = useState(false)
  const [data, setData] = useState<AnalyticsResponse | null>(null)
  const [ytdData, setYtdData] = useState<AnalyticsResponse | null>(null)
  const [monthIncidents, setMonthIncidents] = useState<AnalyticsResponse['latest']>([])
  const [actionItems, setActionItems] = useState<ActionItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [exporting, setExporting] = useState<'pdf' | 'excel' | null>(null)
  const [lastRefresh, setLastRefresh] = useState<string | null>(null)

  const orderedComunas = useMemo(() => [...comunas].sort((a, b) => a.name.localeCompare(b.name, 'es')), [comunas])

  const currentWeek = useMemo(() => weekOptions.find((w) => w.key === selectedWeek) || weekOptions[0], [selectedWeek, weekOptions])

  const filtersLabel = useMemo(() => {
    const regionName = regions.find((r) => r.code === regionCode)?.name
    const provinceName = provinces.find((p) => p.code === provinceCode)?.name
    const comunaName = comunas.find((c) => c.code === comunaCode)?.name
    const bits = [regionName, provinceName, comunaName, barrio].filter(Boolean)
    return bits.length ? bits.join(' · ') : 'Sin filtro territorial'
  }, [regionCode, provinceCode, comunaCode, barrio, regions, provinces, comunas])

  const currentMonthLabel = useMemo(() => fmtMonthYear(new Date()), [])

  const comunaMetaByCode = useMemo(() => {
    const map = new Map<string, Comuna>()
    comunas.forEach((item) => map.set(item.code, item))
    return map
  }, [comunas])

  const provinceMetaByCode = useMemo(() => {
    const map = new Map<string, Province>()
    provinces.forEach((item) => map.set(item.code, item))
    return map
  }, [provinces])

  useEffect(() => {
    getJSON<{ regions: Region[] }>(`${api}/geo/regions`)
      .then((d) => setRegions((d.regions || []) as Region[]))
      .catch(() => setRegions([]))
  }, [api])

  useEffect(() => {
    if (!regionCode) {
      setProvinces([])
      return
    }
    getJSON<{ provinces: Province[] }>(`${api}/geo/provinces?region_code=${encodeURIComponent(regionCode)}`)
      .then((d) => {
        const list = (d.provinces || []) as Province[]
        setProvinces(list)
        if (provinceCode && list.some((p) => p.code === provinceCode)) return
        setProvinceCode('')
      })
      .catch(() => setProvinces([]))
  }, [api, regionCode, provinceCode])

  useEffect(() => {
    if (!provinceCode) {
      setComunas([])
      return
    }
    getJSON<{ comunas: Comuna[] }>(`${api}/geo/comunas?province_code=${encodeURIComponent(provinceCode)}`)
      .then((d) => setComunas((d.comunas || []) as Comuna[]))
      .catch(() => setComunas([]))
  }, [api, provinceCode])

  useEffect(() => {
    if (!comunaCode) {
      setBarrios([])
      return
    }
    getJSON<{ barrios: string[] }>(`${api}/geo/barrios?comuna_code=${encodeURIComponent(comunaCode)}`)
      .then((d) => setBarrios(d.barrios || []))
      .catch(() => setBarrios([]))
  }, [api, comunaCode])

  // ✅ FIX: Estabilizar filtros con useMemo
  const stableFilters = useMemo(() => ({
    regionCode,
    provinceCode,
    comunaCode,
    barrio
  }), [regionCode, provinceCode, comunaCode, barrio])

  const buildParams = useCallback((fromIso: string, toIso: string) => {
    const params = new URLSearchParams()
    if (stableFilters.regionCode) params.set('region_code', stableFilters.regionCode)
    if (stableFilters.provinceCode) params.set('province_code', stableFilters.provinceCode)
    if (stableFilters.comunaCode) params.set('comuna_code', stableFilters.comunaCode)
    if (stableFilters.barrio) params.set('barrio', stableFilters.barrio)
    params.set('from', fromIso)
    params.set('to', toIso)
    return params
  }, [stableFilters])

  // ✅ FIX: Memoizar comunaMetaByCode
  const stableComunaMetaByCode = useMemo(() => comunaMetaByCode, [comunas])

  const filterActionItems = useCallback((items: ActionItem[]) => {
    return items.filter((item) => {
      if (stableFilters.comunaCode && item.comuna_code !== stableFilters.comunaCode) return false
      if (stableFilters.barrio && (item.barrio || '').toLowerCase() !== stableFilters.barrio.toLowerCase()) return false
      if (stableFilters.provinceCode) {
        const comunaMeta = item.comuna_code ? stableComunaMetaByCode.get(item.comuna_code) : null
        if (!comunaMeta || comunaMeta.province_code !== stableFilters.provinceCode) return false
      }
      if (stableFilters.regionCode) {
        const comunaMeta = item.comuna_code ? stableComunaMetaByCode.get(item.comuna_code) : null
        if (!comunaMeta || comunaMeta.region_code !== stableFilters.regionCode) return false
      }
      return true
    })
  }, [stableFilters, stableComunaMetaByCode])

  const run = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const weekParams = buildParams(currentWeek.start, currentWeek.end)
      const now = new Date()
      const ytdStart = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0))
      const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1, 0, 0, 0))

      const [weekAnalytics, ytdAnalytics, monthRows, allActions] = await Promise.all([
        getJSON<AnalyticsResponse>(`${api}/analytics?${weekParams.toString()}`),
        getJSON<AnalyticsResponse>(`${api}/analytics?${buildParams(toIso(ytdStart), now.toISOString()).toString()}`),
        apiService.getIncidents(buildParams(toIso(monthStart), now.toISOString())),
        apiService.getActionItems(),
      ])

      setData(weekAnalytics)
      setYtdData(ytdAnalytics)
      setMonthIncidents(monthRows as AnalyticsResponse['latest'])
      setActionItems(filterActionItems(allActions))
      setLastRefresh(new Date().toISOString())
    } catch (e: any) {
      setError(e?.message || 'Error al cargar Analytics')
      setData(null)
      setYtdData(null)
      setMonthIncidents([])
      setActionItems([])
    } finally {
      setLoading(false)
    }
  }, [api, buildParams, currentWeek.end, currentWeek.start, filterActionItems])

  // ✅ FIX: Carga inicial separada del polling
  useEffect(() => {
    run()
  }, [stableFilters, selectedWeek])

  // ✅ FIX: Polling controlado con debounce
  useEffect(() => {
    let cancelled = false
    let timeoutId: number | null = null
    
    const scheduleNextRun = () => {
      if (cancelled) return
      timeoutId = window.setTimeout(() => {
        if (!cancelled) {
          run().finally(() => {
            if (!cancelled) scheduleNextRun()
          })
        }
      }, 30000)
    }
    
    // Iniciar polling
    scheduleNextRun()
    
    return () => {
      cancelled = true
      if (timeoutId) clearTimeout(timeoutId)
    }
  }, [stableFilters, selectedWeek])

  async function handleExport(kind: 'pdf' | 'excel') {
    if (!data) return
    setExporting(kind)
    try {
      const incidents = await apiService.getIncidents(buildParams(currentWeek.start, currentWeek.end))
      const payload = {
        filters: {
          region: data.filters.region,
          province: data.filters.province,
          comuna: data.filters.comuna,
          barrio: data.filters.barrio,
          from: currentWeek.start,
          to: currentWeek.end,
          rangeLabel: currentWeek.label,
        },
        analytics: data,
        incidents,
      }
      if (kind === 'pdf') stopReportService.generatePdf(payload)
      else stopReportService.exportExcel(payload)
    } catch (e: any) {
      setError(e?.message || `No se pudo exportar ${kind === 'pdf' ? 'PDF' : 'Excel'}`)
    } finally {
      setExporting(null)
    }
  }

  const monthlyOpen = monthIncidents.filter((item) => item.status === 'open' || item.status === 'in_progress').length
  const monthlyCritical = monthIncidents.filter((item) => item.severity === 'high').length
  const overdueActions = actionItems.filter((item) => item.status !== 'closed' && item.due_date && new Date(item.due_date).getTime() < Date.now()).length
  const openActions = actionItems.filter((item) => item.status === 'open' || item.status === 'in_progress').length
  const closedActions = actionItems.filter((item) => item.status === 'closed').length

  const severityPie = (data?.breakdown.severity || []).map((item) => ({ key: item.key, name: labelSeverity(item.key), value: item.count }))
  const statusPie = (data?.breakdown.status || []).map((item) => ({ key: item.key, name: labelStatus(item.key), value: item.count }))
  const severityColors: Record<string, string> = { high: '#ef4444', medium: '#f59e0b', low: '#16a34a' }
  const statusColors: Record<string, string> = { open: '#ef4444', in_progress: '#f59e0b', closed: '#16a34a' }

  const territorialBars = (data?.top_comunas || []).map((item) => ({
    label: item.comuna,
    count: item.count,
    pct: data?.kpis.total ? Math.round((item.count / data.kpis.total) * 1000) / 10 : 0,
  }))

  const records = data?.latest || []
  const series = (data?.series_daily || []).map((item) => ({ day: item.day.slice(5, 10), count: item.count }))

  return (
    <div className="space-y-5">
      <div className="overflow-hidden rounded-2xl border border-[#14a34a]/30 bg-[#071510] shadow-[0_0_0_1px_rgba(20,163,74,0.12)]">
        <div className="border-b border-[#14a34a]/30 bg-[linear-gradient(180deg,#188d47,#136f38)] px-5 py-4">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="flex items-center gap-2 text-white">
                <BarChart3 className="h-5 w-5" />
                <h2 className="text-xl font-bold">Analytics</h2>
              </div>
              <p className="mt-1 text-sm text-emerald-50/85">
                Analítica territorial y operativa inspirada en la lógica visual de estadísticas tipo STOP, alimentada solo con datos reales de Reporter.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-50/80">
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1">Refresh 30s</span>
              <span className="rounded-full border border-white/10 bg-black/10 px-3 py-1">{lastRefresh ? `Última actualización ${new Date(lastRefresh).toLocaleTimeString('es-CL')}` : 'Sin actualizar aún'}</span>
            </div>
          </div>
        </div>

        <div className="p-5">
          <div className="grid grid-cols-1 gap-3 xl:grid-cols-[1.1fr_1.1fr_1.1fr_1.1fr_0.9fr]">
            <div>
              <label className="text-sm text-gray-200">Semana:</label>
              <select value={selectedWeek} onChange={(e) => setSelectedWeek(e.target.value)} className="mt-2 w-full rounded-xl border border-[#1f7a43] bg-[#0b1c14] px-4 py-3 text-sm text-white">
                {weekOptions.map((week) => (
                  <option key={week.key} value={week.key}>{week.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-200">Región:</label>
              <select value={regionCode} onChange={(e) => { setRegionCode(e.target.value); setProvinceCode(''); setComunaCode(''); setBarrio('') }} className="mt-2 w-full rounded-xl border border-[#1f7a43] bg-[#0b1c14] px-4 py-3 text-sm text-white">
                <option value="">Seleccione una región</option>
                {regions.map((region) => <option key={region.code} value={region.code}>{region.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-200">Provincia:</label>
              <select value={provinceCode} onChange={(e) => { setProvinceCode(e.target.value); setComunaCode(''); setBarrio('') }} className="mt-2 w-full rounded-xl border border-[#1f7a43] bg-[#0b1c14] px-4 py-3 text-sm text-white">
                <option value="">Seleccione una provincia</option>
                {provinces.map((province) => <option key={province.code} value={province.code}>{province.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-gray-200">Comuna:</label>
              <select value={comunaCode} onChange={(e) => { setComunaCode(e.target.value); setBarrio('') }} className="mt-2 w-full rounded-xl border border-[#1f7a43] bg-[#0b1c14] px-4 py-3 text-sm text-white">
                <option value="">Seleccione una comuna</option>
                {orderedComunas.map((comuna) => <option key={comuna.code} value={comuna.code}>{comuna.name}</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <button onClick={run} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[linear-gradient(180deg,#1b9d4f,#15753b)] px-4 py-3 font-semibold text-white hover:brightness-110">
                <Search className="h-4 w-4" /> Buscar
              </button>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-gray-300">
            <div>
              <span className="font-semibold text-white">Mostrando Estadística a Nivel:</span> {filtersLabel}
            </div>
            <div className="flex flex-wrap gap-2">
              <button onClick={() => handleExport('pdf')} disabled={!data || exporting !== null} className="inline-flex items-center gap-2 rounded-lg border border-[#16a34a]/40 bg-[#16a34a]/10 px-3 py-2 text-xs font-semibold text-emerald-100 disabled:opacity-50">
                <FileText className="h-4 w-4" /> {exporting === 'pdf' ? 'Generando PDF...' : 'Generar PDF'}
              </button>
              <button onClick={() => handleExport('excel')} disabled={!data || exporting !== null} className="inline-flex items-center gap-2 rounded-lg border border-[#16a34a]/40 bg-[#16a34a]/10 px-3 py-2 text-xs font-semibold text-emerald-100 disabled:opacity-50">
                <Download className="h-4 w-4" /> {exporting === 'excel' ? 'Exportando Excel...' : 'Exportar Excel'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {error ? <div className="rounded-xl border border-red-900/60 bg-red-950/20 p-4 text-sm text-red-200">{error}</div> : null}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-4">
        <MiniKpiCard title="Tasa de Registro" value={data?.kpis.tasa_registro ?? (loading ? '...' : 0)} subtitle="(casos en semana seleccionada)" />
        <MiniKpiCard title="Última semana" value={data ? fmtSignedPct(data.kpis.ultima_semana_pct) : 'N/D'} subtitle={data ? pctLabel(data.kpis.ultima_semana_pct) : 'Sin variación'} />
        <MiniKpiCard title="Últimos 28 días" value={data ? fmtSignedPct(data.kpis.ultimos_28_pct) : 'N/D'} subtitle={data ? pctLabel(data.kpis.ultimos_28_pct) : 'Sin variación'} />
        <MiniKpiCard title="Año a la fecha" value={data ? fmtSignedPct(data.kpis.ytd_pct) : 'N/D'} subtitle={data ? pctLabel(data.kpis.ytd_pct) : 'Sin variación'} />
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-800 bg-[#071510]">
        <div className="flex flex-wrap border-b border-gray-800">
          {([
            ['estadistica', 'Estadística'],
            ['registros', 'Registros'],
            ['especialidades', 'Especialidades'],
          ] as [AnalyticsTab, string][]).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setActiveTab(key)}
              className={`min-w-[160px] px-5 py-4 text-sm font-semibold transition-colors ${activeTab === key ? 'bg-[linear-gradient(180deg,#1b9d4f,#15753b)] text-white' : 'text-gray-300 hover:bg-white/5'}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="p-5">
          {activeTab === 'estadistica' && (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.02fr_1fr]">
              <div className="rounded-xl border border-[#1f7a43] bg-[#081710] p-4">
                <div className="mb-4 text-2xl font-bold text-emerald-100">Mayores Registros <span className="text-base font-semibold text-emerald-300">(año a la fecha)</span></div>
                <TopBars rows={(ytdData?.top_categories || []).slice(0, 5).map((item) => ({ label: item.category, count: item.count, pct: item.pct }))} />
              </div>

              <div className="rounded-xl border border-[#1f7a43] bg-[#081710] p-4">
                <div className="mb-4 text-2xl font-bold text-emerald-100">Información Mensual <span className="text-base font-semibold text-emerald-300">({currentMonthLabel})</span></div>
                <div className="space-y-3">
                  <div className="rounded-xl border border-[#1f7a43] bg-[#0b1c14] p-4">
                    <div className="text-xl font-bold text-emerald-300">{monthIncidents.length} Incidencias Registradas</div>
                    <div className="mt-3 space-y-1 text-base text-gray-200">
                      <div>Abiertas / en curso: <span className="font-semibold text-white">{monthlyOpen}</span></div>
                      <div>Críticas: <span className="font-semibold text-white">{monthlyCritical}</span></div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#1f7a43] bg-[#0b1c14] p-4">
                    <div className="text-xl font-bold text-emerald-300">{actionItems.length} Planes de Acción</div>
                    <div className="mt-3 space-y-1 text-base text-gray-200">
                      <div>Abiertos / en curso: <span className="font-semibold text-white">{openActions}</span></div>
                      <div>Cerrados: <span className="font-semibold text-white">{closedActions}</span></div>
                    </div>
                  </div>
                  <div className="rounded-xl border border-[#1f7a43] bg-[#0b1c14] p-4">
                    <div className="text-xl font-bold text-emerald-300">Presión Operativa</div>
                    <div className="mt-3 space-y-1 text-base text-gray-200">
                      <div>Incidencias críticas en el mes: <span className="font-semibold text-white">{monthlyCritical}</span></div>
                      <div>Planes vencidos: <span className="font-semibold text-white">{overdueActions}</span></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'registros' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[0.92fr_1.08fr]">
                <div className="rounded-xl border border-gray-800 bg-[#081710] p-4">
                  <div className="mb-2 flex items-center gap-2 text-sm font-semibold text-gray-200"><Filter className="h-4 w-4 text-emerald-400" /> Resumen del filtro</div>
                  <div className="rounded-xl border border-[#1f7a43] bg-[#0b1c14] p-4 text-sm text-gray-200">
                    <div><span className="font-semibold text-white">Semana:</span> {currentWeek?.label || 'N/D'}</div>
                    <div className="mt-2"><span className="font-semibold text-white">Territorio:</span> {filtersLabel}</div>
                    <div className="mt-2"><span className="font-semibold text-white">Incidentes del filtro:</span> {data?.kpis.total ?? 0}</div>
                    <div className="mt-2"><span className="font-semibold text-white">Críticos:</span> {data?.kpis.criticos ?? 0}</div>
                  </div>
                </div>
                <div className="rounded-xl border border-gray-800 bg-[#081710] p-4">
                  <div className="mb-3 text-sm font-semibold text-gray-200">Evolución diaria de la semana seleccionada</div>
                  <div className="h-56">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={series} margin={{ top: 10, right: 12, left: -20, bottom: 0 }}>
                        <XAxis dataKey="day" stroke="#6B7280" style={{ fontSize: 10 }} />
                        <YAxis stroke="#6B7280" style={{ fontSize: 10 }} allowDecimals={false} />
                        <Tooltip
                          contentStyle={{ background: '#071510', border: '1px solid #16a34a', borderRadius: 8 }}
                          labelStyle={{ color: '#86efac' }}
                          formatter={(value: any) => [`${value}`, 'Casos']}
                        />
                        <Area type="monotone" dataKey="count" stroke="#22c55e" strokeWidth={2} fillOpacity={0.2} fill="#22c55e" />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-gray-800 bg-[#081710] p-4">
                <table className="w-full text-left text-sm">
                  <thead className="text-xs uppercase tracking-wide text-gray-500">
                    <tr className="border-b border-gray-800">
                      <th className="py-2 pr-4">Fecha</th>
                      <th className="py-2 pr-4">Categoría</th>
                      <th className="py-2 pr-4">Ubicación</th>
                      <th className="py-2 pr-4">Severidad</th>
                      <th className="py-2 pr-4">Estado</th>
                    </tr>
                  </thead>
                  <tbody className="text-gray-200">
                    {records.length ? (
                      records.map((item) => (
                        <tr key={item.id} className="border-b border-gray-800/70">
                          <td className="py-2 pr-4 text-xs text-gray-400">{new Date(item.occurred_at).toLocaleString()}</td>
                          <td className="py-2 pr-4">{item.category}</td>
                          <td className="py-2 pr-4 text-xs text-gray-400">{[item.comuna, item.barrio].filter(Boolean).join(' · ') || '—'}</td>
                          <td className="py-2 pr-4"><span className={`inline-flex rounded-full border px-2 py-1 text-xs ${badgeTone('severity', item.severity)}`}>{labelSeverity(item.severity)}</span></td>
                          <td className="py-2 pr-4"><span className={`inline-flex rounded-full border px-2 py-1 text-xs ${badgeTone('status', item.status)}`}>{labelStatus(item.status)}</span></td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td className="py-3 text-gray-500" colSpan={5}>{loading ? 'Cargando...' : 'Sin registros para el filtro actual.'}</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'especialidades' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
                <DonutCard title="Estado de los registros" data={statusPie} colors={statusColors} />
                <DonutCard title="Severidad operativa" data={severityPie} colors={severityColors} />
                <div className="rounded-xl border border-gray-800 bg-[#071510] p-4">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-200"><MapPin className="h-4 w-4 text-emerald-400" /> Concentración territorial</div>
                  <div className="space-y-3">
                    {territorialBars.length ? territorialBars.map((item) => (
                      <div key={item.label} className="space-y-1">
                        <div className="flex items-center justify-between gap-4 text-sm text-gray-200">
                          <div>{item.label}</div>
                          <div className="text-xs text-gray-400">{item.count}</div>
                        </div>
                        <div className="h-3 w-full rounded-full bg-[#0b1c14]">
                          <div className="h-3 rounded-full bg-[linear-gradient(180deg,#22c55e,#15803d)]" style={{ width: `${Math.max(item.pct, 6)}%` }} />
                        </div>
                      </div>
                    )) : <div className="text-sm text-gray-500">Sin concentración territorial para el filtro actual.</div>}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-gray-800 bg-[#071510] p-4">
                <div className="mb-3 text-sm font-semibold text-gray-200">Top categorías del año a la fecha</div>
                <TopBars rows={(ytdData?.top_categories || []).slice(0, 8).map((item) => ({ label: item.category, count: item.count, pct: item.pct }))} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
