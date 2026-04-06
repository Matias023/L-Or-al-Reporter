import { useState, useEffect } from 'react';
import { Search, FileText, Calendar, User, Clock } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import type { Report } from '../lib/database.types';
import { apiService } from '../services/apiService';

export function HistoricalReports() {
  const [reports, setReports] = useState<Report[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadReports();
  }, []);

  const loadReports = async () => {
    try {
      const data = await apiService.getReports();
      setReports(data);
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredReports = reports.filter(
    (report) =>
      report.narrative.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.reporter_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.shift.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar en historial por narrativa, responsable o turno..."
            className="w-full pl-10 pr-4 py-3 bg-[#111927] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-[#00FF85] focus:outline-none focus:ring-2 focus:ring-[#00FF85]/20"
          />
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-[#00FF85]"></div>
          <p className="text-gray-400 mt-4">Cargando reportes...</p>
        </div>
      ) : filteredReports.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="w-16 h-16 text-gray-600 mx-auto mb-4" />
          <p className="text-gray-400">
            {searchTerm ? 'No se encontraron reportes que coincidan con la búsqueda.' : 'No hay reportes guardados en el historial aún.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredReports.map((report) => (
            <div
              key={report.id}
              className="bg-[#111927] border border-gray-700 rounded-lg p-5 hover:border-[#00FF85]/50 transition-colors"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <FileText className="w-5 h-5 text-[#00FF85]" />
                  <h3 className="text-lg font-semibold text-white">{report.shift}</h3>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-400 font-mono">
                  <Calendar className="w-4 h-4" />
                  {format(new Date(report.report_date), 'dd/MM/yyyy', { locale: es })}
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 p-4 bg-[#0A0F1C] rounded-lg">
                <div>
                  <p className="text-xs text-gray-500 mb-1">UPS Promedio</p>
                  <p className="text-sm font-mono text-white">
                    {report.ups_autonomy_avg?.toFixed(1) || 'N/A'} min
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Latencia Promedio</p>
                  <p className="text-sm font-mono text-white">
                    {report.network_latency_avg?.toFixed(1) || 'N/A'} ms
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Temperatura Promedio</p>
                  <p className="text-sm font-mono text-white">
                    {report.temperature_avg?.toFixed(1) || 'N/A'} °C
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Incidentes</p>
                  <p className="text-sm font-mono text-white">
                    {report.security_incidents_total}
                  </p>
                </div>
              </div>

              <div className="mb-4">
                <p className="text-sm text-gray-400 mb-2">Narrativa:</p>
                <p className="text-sm text-gray-300 leading-relaxed">{report.narrative}</p>
              </div>

              <div className="flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4" />
                  {report.reporter_name}
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Creado: {format(new Date(report.created_at), "dd/MM/yyyy HH:mm 'hrs'", { locale: es })}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
