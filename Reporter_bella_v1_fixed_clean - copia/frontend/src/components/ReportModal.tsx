import { useState } from 'react';
import { X, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    shift: string;
    reporter: string;
    narrative: string;
  }) => void;
}

export function ReportModal({ isOpen, onClose, onSubmit }: ReportModalProps) {
  const [shift, setShift] = useState('Turno Mañana');
  const [reporter, setReporter] = useState('');
  const [narrative, setNarrative] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmit({ shift, reporter, narrative });
    setShift('Turno Mañana');
    setReporter('');
    setNarrative('');
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-[#0A0F1C] border-2 border-[#00FF85] rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-[#0A0F1C] border-b border-[#00FF85]/30 p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <FileText className="w-6 h-6 text-[#00FF85]" />
            <h2 className="text-xl font-bold text-[#00FF85]">Generar Reporte de Turno</h2>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Fecha del Reporte
            </label>
            <input
              type="text"
              value={format(new Date(), 'dd/MM/yyyy', { locale: es })}
              disabled
              className="w-full px-4 py-2 bg-[#111927] border border-gray-700 rounded-lg text-white font-mono"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Turno <span className="text-[#EF4444]">*</span>
            </label>
            <select
              value={shift}
              onChange={(e) => setShift(e.target.value)}
              required
              className="w-full px-4 py-2 bg-[#111927] border border-gray-700 rounded-lg text-white focus:border-[#00FF85] focus:outline-none focus:ring-2 focus:ring-[#00FF85]/20"
            >
              <option value="Turno Mañana">Turno Mañana (08:00 - 16:00)</option>
              <option value="Turno Tarde">Turno Tarde (16:00 - 00:00)</option>
              <option value="Turno Noche">Turno Noche (00:00 - 08:00)</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Nombre del Reportero <span className="text-[#EF4444]">*</span>
            </label>
            <input
              type="text"
              value={reporter}
              onChange={(e) => setReporter(e.target.value)}
              required
              placeholder="Ingrese su nombre completo"
              className="w-full px-4 py-2 bg-[#111927] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-[#00FF85] focus:outline-none focus:ring-2 focus:ring-[#00FF85]/20"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Narrativa del Turno <span className="text-[#EF4444]">*</span>
            </label>
            <textarea
              value={narrative}
              onChange={(e) => setNarrative(e.target.value)}
              required
              rows={8}
              placeholder="Describa los eventos, observaciones, incidentes y actividades realizadas durante el turno..."
              className="w-full px-4 py-2 bg-[#111927] border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:border-[#00FF85] focus:outline-none focus:ring-2 focus:ring-[#00FF85]/20 resize-none"
            />
            <p className="text-xs text-gray-500 mt-1">
              Incluya información sobre: estado de sistemas, mantenimientos, incidentes, visitas, y observaciones relevantes.
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-800">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors font-medium"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-6 py-3 bg-[#00FF85] hover:bg-[#00D66F] text-[#0A0F1C] rounded-lg transition-colors font-bold"
            >
              Generar Reporte PDF
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
