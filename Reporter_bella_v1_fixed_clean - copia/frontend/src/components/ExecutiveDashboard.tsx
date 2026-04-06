import { useEffect, useMemo, useState } from 'react';
import { Activity, AlertTriangle, Clock3, Radar, ShieldAlert, ShieldCheck, Target, Thermometer, Wifi } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { apiService, AnalyticsResponse, IncidentRecord, ActionItem, DashboardData } from '../services/apiService';
import { MetricChart } from './MetricChart';
import { StatPanel } from './StatPanel';

function shortDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CL', { day: '2-digit', month: 'short' });
}

function shortDateTime(iso: string) {
  return new Date(iso).toLocaleString('es-CL', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
}

function labelStatus(value: string) {
  if (value === 'open') return 'Abierto';
  if (value === 'in_progress') return 'En curso';
  if (value === 'closed') return 'Cerrado';
  if (value === 'blocked') return 'Bloqueado';
  return value;
}

function labelSeverity(value: string) {
  if (value === 'high') return 'Crítica';
  if (value === 'medium') return 'Media';
  if (value === 'low') return 'Baja';
  return value;
}

function withFallbackHistory(data: DashboardData | null) {
  if (!data) return [];
  const ordered = [...data.history].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  if (ordered.length >= 2) return ordered;
  const now = new Date();
  const base = data.current;
  return [
    { timestamp: new Date(now.getTime() - 15 * 60 * 1000).toISOString(), ...base },
    { timestamp: now.toISOString(), ...base },
  ];
}

export default function ExecutiveDashboard() {
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [incidents, setIncidents] = useState<IncidentRecord[]>([]);
  const [actions, setActions] = useState<ActionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const from = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();
      const params = new URLSearchParams({ from, to: new Date().toISOString(), region_code: '13' });
      const [a, dashboard, i, act] = await Promise.all([
        apiService.getAnalytics(params),
        apiService.getDashboardData(),
        apiService.getIncidents(params),
        apiService.getActionItems(new URLSearchParams({})),
      ]);
      setAnalytics(a);
      setDashboardData(dashboard);
      setIncidents(i);
      setActions(act);
    } catch (e: any) {
      setError(e?.message || 'No se pudo cargar el Home');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const securityScore = useMemo(() => {
    if (!analytics) return 0;
    return Math.max(0, Math.round(100 - analytics.kpis.total * 2 - analytics.kpis.abiertos * 4 - analytics.kpis.criticos * 8));
  }, [analytics]);

  const trendData = useMemo(() => (analytics?.series_daily || []).map((item) => ({ day: shortDate(item.day), count: item.count })), [analytics]);
  const severityBreakdown = useMemo(
    () => (analytics?.breakdown.severity || []).map((item) => ({ label: labelSeverity(item.key), count: item.count })),
    [analytics]
  );
  const actionsOpen = actions.filter((item) => item.status !== 'closed').length;
  const chartHistory = useMemo(() => withFallbackHistory(dashboardData), [dashboardData]);

  function getStatus(metric: string, value: number): 'ok' | 'warning' | 'critical' {
    switch (metric) {
      case 'ups':
        return value > 40 ? 'ok' : value > 30 ? 'warning' : 'critical';
      case 'latency':
        return value < 30 ? 'ok' : value < 50 ? 'warning' : 'critical';
      case 'temperature':
        return value < 24 ? 'ok' : value < 26 ? 'warning' : 'critical';
      case 'incidents':
        return value === 0 ? 'ok' : value < 3 ? 'warning' : 'critical';
      default:
        return 'ok';
    }
  }

  if (loading) {
    return <div className="rounded-2xl border border-slate-800 bg-[#071510] p-8 text-slate-300">Cargando Home...</div>;
  }

  if (error || !analytics || !dashboardData) {
    return <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-8 text-red-100">{error || 'Sin datos'}</div>;
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-slate-800 bg-[#071510] p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.25em] text-[#00FF85]">
              <Radar className="h-4 w-4" /> Home
            </div>
            <h2 className="text-3xl font-bold text-white">Vista ejecutiva en vivo de Reporter</h2>
            <p className="mt-2 max-w-3xl text-sm text-slate-400">Lectura rápida del estado operacional, presión de incidentes, criticidad, tickets activos y monitoreo técnico base.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-emerald-200">Security score</div>
              <div className="mt-2 text-3xl font-bold text-white">{securityScore}</div>
            </div>
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-red-200">Críticos</div>
              <div className="mt-2 text-3xl font-bold text-white">{analytics.kpis.criticos}</div>
            </div>
            <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-amber-200">Abiertos</div>
              <div className="mt-2 text-3xl font-bold text-white">{analytics.kpis.abiertos}</div>
            </div>
            <div className="rounded-2xl border border-sky-500/30 bg-sky-500/10 p-4">
              <div className="text-xs uppercase tracking-[0.2em] text-sky-200">Acciones vivas</div>
              <div className="mt-2 text-3xl font-bold text-white">{actionsOpen}</div>
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
          <div className="mb-4 flex items-center gap-2 text-white"><Target className="h-5 w-5 text-[#00FF85]" /> Tendencia últimos 28 días</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData}>
                <CartesianGrid stroke="#15362a" strokeDasharray="3 3" />
                <XAxis dataKey="day" stroke="#8bb8a3" />
                <YAxis stroke="#8bb8a3" allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#00FF85" strokeWidth={3} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
          <div className="mb-4 flex items-center gap-2 text-white"><ShieldAlert className="h-5 w-5 text-[#00FF85]" /> Distribución por severidad</div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={severityBreakdown} layout="vertical" margin={{ left: 20, right: 20 }}>
                <CartesianGrid stroke="#15362a" strokeDasharray="3 3" />
                <XAxis type="number" stroke="#8bb8a3" allowDecimals={false} />
                <YAxis dataKey="label" type="category" stroke="#8bb8a3" width={84} />
                <Tooltip />
                <Bar dataKey="count" fill="#00FF85" radius={[0, 8, 8, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <p className="mt-3 text-sm text-slate-400">La lectura territorial sale del Home. Aquí solo queda una síntesis ejecutiva clara de riesgo y carga.</p>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
        <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="flex items-center gap-2 text-white"><Activity className="h-5 w-5 text-[#00FF85]" /> Monitoreo técnico integrado</div>
            <p className="mt-2 text-sm text-slate-400">La capa técnica sigue aquí para lectura ejecutiva, pero queda marcada como base actual hasta conectar fuentes reales.</p>
          </div>
          <div className="rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-sm text-slate-300">Base técnica actual · sin conector en tiempo real aún</div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          <StatPanel title="Autonomía UPS" value={dashboardData.current.ups_autonomy} unit="min" icon={<Activity className="h-5 w-5" />} status={getStatus('ups', dashboardData.current.ups_autonomy)} />
          <StatPanel title="Latencia de Red" value={dashboardData.current.network_latency} unit="ms" icon={<Wifi className="h-5 w-5" />} status={getStatus('latency', dashboardData.current.network_latency)} />
          <StatPanel title="Temperatura Sala" value={dashboardData.current.temperature} unit="°C" icon={<Thermometer className="h-5 w-5" />} status={getStatus('temperature', dashboardData.current.temperature)} />
          <StatPanel title="Eventos Seguridad" value={dashboardData.current.security_incidents} unit="eventos" icon={<ShieldAlert className="h-5 w-5" />} status={getStatus('incidents', dashboardData.current.security_incidents)} />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <MetricChart title="Autonomía UPS - últimas 24 horas" data={chartHistory.map((s) => ({ timestamp: s.timestamp, value: s.ups_autonomy }))} color="#00FF85" unit="min" yAxisDomain={[30, 100]} />
          <MetricChart title="Incidentes de seguridad - últimas 24 horas" data={chartHistory.map((s) => ({ timestamp: s.timestamp, value: s.security_incidents }))} color="#ef4444" unit="eventos" yAxisDomain={[0, 10]} />
        </div>
      </section>

      <section className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
        <div className="mb-4 flex items-center gap-2 text-white"><Clock3 className="h-5 w-5 text-[#00FF85]" /> Watchlist reciente</div>
        <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
          {incidents.slice(0, 6).map((incident) => (
            <div key={incident.id} className="rounded-2xl border border-slate-800 bg-slate-900/40 p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">{incident.comuna || 'Sin comuna'}</span>
                <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">{labelSeverity(incident.severity)}</span>
                <span className="rounded-full border border-slate-700 px-2 py-1 text-xs text-slate-300">{labelStatus(incident.status)}</span>
                {incident.ticket_code ? <span className="rounded-full border border-[#00FF85]/30 bg-[#00FF85]/10 px-2 py-1 text-xs text-[#00FF85]">{incident.ticket_code}</span> : null}
              </div>
              <div className="mt-3 text-sm font-semibold text-white">{incident.category}</div>
              <div className="mt-1 text-sm text-slate-400">{incident.description}</div>
              <div className="mt-2 text-xs text-slate-500">{shortDateTime(incident.occurred_at)}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
          <div className="flex items-center gap-2 text-white"><ShieldCheck className="h-5 w-5 text-emerald-400" /> Cierre</div>
          <div className="mt-3 text-3xl font-bold text-white">{analytics.breakdown.status.find((item) => item.key === 'closed')?.count || 0}</div>
          <div className="mt-2 text-sm text-slate-400">Incidentes cerrados en ventana analizada.</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
          <div className="flex items-center gap-2 text-white"><AlertTriangle className="h-5 w-5 text-amber-400" /> Presión semanal</div>
          <div className="mt-3 text-3xl font-bold text-white">{analytics.kpis.ultima_semana_pct}%</div>
          <div className="mt-2 text-sm text-slate-400">Variación semanal de registros. Si sube mucho, la presión operativa crece.</div>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
          <div className="flex items-center gap-2 text-white"><Radar className="h-5 w-5 text-sky-400" /> Cadencia</div>
          <div className="mt-3 text-3xl font-bold text-white">{analytics.kpis.promedio_diario}</div>
          <div className="mt-2 text-sm text-slate-400">Promedio diario de incidentes en el período analizado.</div>
        </div>
      </section>
    </div>
  );
}
