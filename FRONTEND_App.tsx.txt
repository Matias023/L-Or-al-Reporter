import { useEffect, useState } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Toaster, toast } from 'react-hot-toast';
import { Activity, BarChart3, History, MapPinned, Plus, Radar, Sparkles, LogOut } from 'lucide-react';
import { StatPanel } from './components/StatPanel';
import { MetricChart } from './components/MetricChart';
import { ReportModal } from './components/ReportModal';
import AnalyticsDashboard from './components/AnalyticsDashboard';
import ExecutiveDashboard from './components/ExecutiveDashboard';
import SantiagoSecurityHub from './components/SantiagoSecurityHub';
import { HistoricalReports } from './components/HistoricalReports';
import ExpansionModulesPanel from './components/ExpansionModulesPanel';
import BellaWorkspace from './components/BellaWorkspace';
import Login from './pages/Login';
import PrivateRoute from './components/PrivateRoute';
import ErrorBoundary from './components/ErrorBoundary';
import LanguageToggle from './components/LanguageToggle';
import { apiService, DashboardData } from './services/apiService';
import { pdfService } from './services/pdfService';
import { format } from 'date-fns';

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

type TabKey = 'home' | 'operations' | 'analytics' | 'technical' | 'history';

function Dashboard() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [isBellaOpen, setIsBellaOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('auth_token');
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_role');
    navigate('/login');
  };

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', 'dark');
    document.title = 'Reporter';
  }, []);

  useEffect(() => {
    loadDashboardData();
    const interval = setInterval(() => {
      simulateDataUpdate();
    }, 10000);

    return () => clearInterval(interval);
  }, [dashboardData]);

  const loadDashboardData = async () => {
    try {
      const data = await apiService.getDashboardData();
      setDashboardData(data);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      toast.error('Error al cargar datos del dashboard. Reintentando...', {
        duration: 3000,
      });
      // Reintentar después de 5 segundos
      setTimeout(loadDashboardData, 5000);
    } finally {
      setLoading(false);
    }
  };

  const simulateDataUpdate = async () => {
    if (!dashboardData) return;

    const variation = {
      ups_autonomy: (Math.random() - 0.5) * 2,
      network_latency: (Math.random() - 0.5) * 3,
      temperature: (Math.random() - 0.5) * 0.5,
      security_incidents: Math.random() > 0.95 ? 1 : 0,
    };

    const newSnapshot = {
      ups_autonomy: Math.max(30, Math.min(60, dashboardData.current.ups_autonomy + variation.ups_autonomy)),
      network_latency: Math.max(5, Math.min(50, dashboardData.current.network_latency + variation.network_latency)),
      temperature: Math.max(18, Math.min(28, dashboardData.current.temperature + variation.temperature)),
      security_incidents: dashboardData.current.security_incidents + variation.security_incidents,
    };

    try {
      await apiService.saveSnapshot(newSnapshot);
      await loadDashboardData();
    } catch (error) {
      console.error('Error saving snapshot:', error);
    }
  };

  const handleGenerateReport = async (reportData: { shift: string; reporter: string; narrative: string }) => {
    if (!dashboardData) return;

    const reportDate = format(new Date(), 'yyyy-MM-dd');

    await apiService.saveReport({
      report_date: reportDate,
      shift: reportData.shift,
      narrative: reportData.narrative,
      reporter_name: reportData.reporter,
      ups_autonomy_avg: dashboardData.current.ups_autonomy,
      network_latency_avg: dashboardData.current.network_latency,
      temperature_avg: dashboardData.current.temperature,
      security_incidents_total: dashboardData.current.security_incidents,
    });

    pdfService.generateReport({
      date: reportDate,
      shift: reportData.shift,
      reporter: reportData.reporter,
      narrative: reportData.narrative,
      metrics: dashboardData.current,
    });

    setIsReportModalOpen(false);
  };

  const getStatus = (metric: string, value: number): 'ok' | 'warning' | 'critical' => {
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
  };

  const chartHistory = withFallbackHistory(dashboardData);

  if (loading) {
    return (
      <div className="app-shell min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-[var(--accent)]"></div>
          <p className="text-gray-400 mt-4">Cargando Reporter...</p>
        </div>
      </div>
    );
  }

  if (isBellaOpen) {
    return <BellaWorkspace activeTab={activeTab} onBack={() => setIsBellaOpen(false)} />;
  }

  return (
    <div className="app-shell min-h-screen text-white">
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[rgba(3,10,7,0.92)] backdrop-blur-xl">
        <div className="mx-auto max-w-[1800px] px-6 py-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="brand-logo text-3xl font-black uppercase tracking-[0.26em]">REPORTER</div>
              <p className="mt-2 max-w-3xl text-sm text-gray-400">
                Plataforma operacional de seguridad, monitoreo, tickets, trazabilidad y reportería viva.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button onClick={() => setIsReportModalOpen(true)} className="brand-primary-button flex items-center gap-2 rounded-lg px-6 py-3 font-bold transition-colors">
                <Plus className="h-5 w-5" /> {t('nav.generateReport')}
              </button>
              <button onClick={() => setIsBellaOpen(true)} className="rounded-lg border border-[var(--border-strong)] bg-[rgba(0,255,133,0.08)] px-6 py-3 font-bold text-[var(--text-soft)] transition hover:bg-[rgba(0,255,133,0.14)]">
                <span className="inline-flex items-center gap-2"><Sparkles className="h-5 w-5 text-[var(--accent)]" /> {t('nav.bella')}</span>
              </button>
              <LanguageToggle />
              <button onClick={handleLogout} className="rounded-lg border border-red-500/50 bg-red-500/10 px-6 py-3 font-bold text-red-400 transition hover:bg-red-500/20">
                <span className="inline-flex items-center gap-2"><LogOut className="h-5 w-5" /> {t('auth.logout')}</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1800px] px-6 py-6">
        <div className="mb-6 flex flex-wrap gap-4 border-b border-gray-800">
          <button onClick={() => setActiveTab('home')} className={`flex items-center gap-2 border-b-2 px-6 py-3 font-medium transition-colors ${activeTab === 'home' ? 'brand-tab-active' : 'border-transparent text-gray-400 hover:text-gray-300'}`}><Radar className="h-5 w-5" />Home</button>
          <button onClick={() => setActiveTab('operations')} className={`flex items-center gap-2 border-b-2 px-6 py-3 font-medium transition-colors ${activeTab === 'operations' ? 'brand-tab-active' : 'border-transparent text-gray-400 hover:text-gray-300'}`}><MapPinned className="h-5 w-5" />Mesa Operativa</button>
          <button onClick={() => setActiveTab('analytics')} className={`flex items-center gap-2 border-b-2 px-6 py-3 font-medium transition-colors ${activeTab === 'analytics' ? 'brand-tab-active' : 'border-transparent text-gray-400 hover:text-gray-300'}`}><BarChart3 className="h-5 w-5" />Analytics</button>
          <button onClick={() => setActiveTab('technical')} className={`flex items-center gap-2 border-b-2 px-6 py-3 font-medium transition-colors ${activeTab === 'technical' ? 'brand-tab-active' : 'border-transparent text-gray-400 hover:text-gray-300'}`}><Activity className="h-5 w-5" />Monitoreo Técnico</button>
          <button onClick={() => setActiveTab('history')} className={`flex items-center gap-2 border-b-2 px-6 py-3 font-medium transition-colors ${activeTab === 'history' ? 'brand-tab-active' : 'border-transparent text-gray-400 hover:text-gray-300'}`}><History className="h-5 w-5" />Historial</button>
        </div>

        {activeTab === 'home' && (
          <div className="space-y-6">
            <ExecutiveDashboard />
            <ExpansionModulesPanel />
          </div>
        )}
        {activeTab === 'operations' && <SantiagoSecurityHub />}
        {activeTab === 'analytics' && <AnalyticsDashboard />}

        {activeTab === 'technical' && dashboardData && (
          <div className="space-y-6">
            <section className="rounded-2xl border border-slate-800 bg-[#071510] p-5">
              <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <h2 className="text-xl font-semibold text-white">Monitoreo técnico de infraestructura</h2>
                  <p className="mt-1 text-sm text-gray-400">Vista operativa dura: UPS, red, temperatura y eventos acumulados del entorno.</p>
                </div>
                <div className="rounded-xl border border-slate-700 bg-slate-900/40 px-4 py-3 text-sm text-slate-300">Base técnica actual · simulación visible hasta conectar fuentes reales</div>
              </div>
            </section>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              <StatPanel title="Autonomía UPS" value={dashboardData.current.ups_autonomy} unit="minutos" icon={<Activity className="h-5 w-5" />} status={getStatus('ups', dashboardData.current.ups_autonomy)} />
              <StatPanel title="Latencia de Red" value={dashboardData.current.network_latency} unit="ms" icon={<Activity className="h-5 w-5" />} status={getStatus('latency', dashboardData.current.network_latency)} />
              <StatPanel title="Temperatura Sala" value={dashboardData.current.temperature} unit="°C" icon={<Activity className="h-5 w-5" />} status={getStatus('temperature', dashboardData.current.temperature)} />
              <StatPanel title="Incidentes Seguridad" value={dashboardData.current.security_incidents} unit="eventos" icon={<Activity className="h-5 w-5" />} status={getStatus('incidents', dashboardData.current.security_incidents)} />
            </div>
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <MetricChart title="Autonomía UPS - Últimas 24 Horas" data={chartHistory.map((s) => ({ timestamp: s.timestamp, value: s.ups_autonomy }))} color="#00ff85" unit="min" yAxisDomain={[30, 100]} />
              <MetricChart title="Latencia de Red - Últimas 24 Horas" data={chartHistory.map((s) => ({ timestamp: s.timestamp, value: s.network_latency }))} color="#38bdf8" unit="ms" yAxisDomain={[0, 100]} />
              <MetricChart title="Temperatura Sala Servidores - Últimas 24 Horas" data={chartHistory.map((s) => ({ timestamp: s.timestamp, value: s.temperature }))} color="#22c55e" unit="°C" yAxisDomain={[15, 30]} />
              <MetricChart title="Incidentes de Seguridad - Últimas 24 Horas" data={chartHistory.map((s) => ({ timestamp: s.timestamp, value: s.security_incidents }))} color="#ef4444" unit="eventos" yAxisDomain={[0, 10]} />
            </div>
          </div>
        )}

        {activeTab === 'history' && <HistoricalReports />}
      </div>

      <ReportModal isOpen={isReportModalOpen} onClose={() => setIsReportModalOpen(false)} onSubmit={handleGenerateReport} />
    </div>
  );
}

function App() {
  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            background: '#1e293b',
            color: '#fff',
            border: '1px solid #334155',
          },
          success: {
            iconTheme: {
              primary: '#00ff85',
              secondary: '#030a07',
            },
          },
          error: {
            iconTheme: {
              primary: '#ef4444',
              secondary: '#fff',
            },
          },
        }}
      />
      <ErrorBoundary>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/*"
            element={
              <PrivateRoute>
                <Dashboard />
              </PrivateRoute>
            }
          />
        </Routes>
      </ErrorBoundary>
    </>
  );
}

export default App;
