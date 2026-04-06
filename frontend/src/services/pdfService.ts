import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface ReportData {
  date: string;
  shift: string;
  reporter: string;
  narrative: string;
  metrics: {
    ups_autonomy: number;
    network_latency: number;
    temperature: number;
    security_incidents: number;
  };
}

export const pdfService = {
  generateReport(data: ReportData): void {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();

    doc.setFillColor(10, 15, 28);
    doc.rect(0, 0, pageWidth, 35, 'F');

    doc.setFillColor(212, 175, 55);
    doc.rect(0, 35, pageWidth, 2, 'F');

    doc.setTextColor(212, 175, 55);
    doc.setFontSize(24);
    doc.setFont('helvetica', 'bold');
    doc.text("REPORTER", pageWidth / 2, 15, { align: 'center' });

    doc.setFontSize(14);
    doc.setTextColor(255, 255, 255);
    doc.text('Reporte operacional metropolitano', pageWidth / 2, 25, { align: 'center' });
    doc.setFontSize(12);
    doc.text('Reporte de seguridad, operación y continuidad', pageWidth / 2, 32, { align: 'center' });

    let yPosition = 50;

    doc.setTextColor(0, 0, 0);
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('Información del Reporte', 15, yPosition);
    yPosition += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Fecha: ${format(new Date(data.date), 'dd/MM/yyyy', { locale: es })}`, 15, yPosition);
    yPosition += 6;
    doc.text(`Turno: ${data.shift}`, 15, yPosition);
    yPosition += 6;
    doc.text(`Reportero: ${data.reporter}`, 15, yPosition);
    yPosition += 6;
    doc.text(`Generado: ${format(new Date(), "dd/MM/yyyy HH:mm 'hrs'", { locale: es })}`, 15, yPosition);
    yPosition += 12;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Métricas del Sistema', 15, yPosition);
    yPosition += 8;

    autoTable(doc, {
      startY: yPosition,
      head: [['Parámetro', 'Valor', 'Unidad', 'Estado']],
      body: [
        [
          'Autonomía UPS',
          data.metrics.ups_autonomy.toFixed(1),
          'minutos',
          data.metrics.ups_autonomy > 30 ? 'OK' : 'ADVERTENCIA',
        ],
        [
          'Latencia de Red',
          data.metrics.network_latency.toFixed(1),
          'ms',
          data.metrics.network_latency < 50 ? 'OK' : 'ADVERTENCIA',
        ],
        [
          'Temperatura Sala Servidores',
          data.metrics.temperature.toFixed(1),
          '°C',
          data.metrics.temperature < 25 ? 'OK' : 'ADVERTENCIA',
        ],
        [
          'Incidentes de Seguridad',
          data.metrics.security_incidents.toString(),
          'eventos',
          data.metrics.security_incidents === 0 ? 'OK' : 'CRÍTICO',
        ],
      ],
      theme: 'grid',
      headStyles: {
        fillColor: [10, 15, 28],
        textColor: [212, 175, 55],
        fontSize: 10,
        fontStyle: 'bold',
      },
      bodyStyles: {
        fontSize: 9,
      },
      columnStyles: {
        3: {
          fontStyle: 'bold',
          textColor: (rowIndex) => {
            const statuses = [
              data.metrics.ups_autonomy > 30,
              data.metrics.network_latency < 50,
              data.metrics.temperature < 25,
              data.metrics.security_incidents === 0,
            ];
            return statuses[rowIndex] ? [83, 227, 122] : [239, 68, 68];
          },
        },
      },
      margin: { left: 15, right: 15 },
    });

    yPosition = (doc as any).lastAutoTable.finalY + 12;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Narrativa del Turno', 15, yPosition);
    yPosition += 8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const splitNarrative = doc.splitTextToSize(data.narrative, pageWidth - 30);
    doc.text(splitNarrative, 15, yPosition);

    yPosition += splitNarrative.length * 5 + 15;

    if (yPosition > pageHeight - 30) {
      doc.addPage();
      yPosition = 20;
    }

    doc.setFillColor(10, 15, 28);
    doc.rect(0, pageHeight - 15, pageWidth, 15, 'F');
    doc.setTextColor(212, 175, 55);
    doc.setFontSize(8);
    doc.text(
      "Reporter - Seguridad, operación y continuidad",
      pageWidth / 2,
      pageHeight - 7,
      { align: 'center' }
    );

    const fileName = `Reporter_${format(new Date(data.date), 'yyyyMMdd', { locale: es })}_${data.shift.replace(/\s+/g, '_')}.pdf`;
    doc.save(fileName);
  },
};
