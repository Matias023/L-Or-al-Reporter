import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import { format } from 'date-fns'
import { es } from 'date-fns/locale'

export interface StopReportFilters {
  region: string | null
  province: string | null
  comuna: string | null
  barrio: string | null
  from: string
  to: string
  rangeLabel: string
}

export interface StopReportAnalytics {
  kpis: {
    total: number
    abiertos: number
    criticos: number
    promedio_diario: number
    ultima_semana_pct?: number
    ultimos_28_pct?: number
    ytd_pct?: number
  }
  top_categories: { category: string; count: number; pct: number }[]
  top_comunas: { comuna: string; count: number }[]
  breakdown: {
    status: { key: string; count: number }[]
    severity: { key: string; count: number }[]
  }
  series_daily: { day: string; count: number }[]
}

export interface StopReportIncident {
  id: string
  occurred_at: string
  category: string
  severity: string
  status: string
  region?: string | null
  province?: string | null
  comuna?: string | null
  barrio?: string | null
  description: string
}

interface StopReportPayload {
  filters: StopReportFilters
  analytics: StopReportAnalytics
  incidents: StopReportIncident[]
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

function fileStamp() {
  return format(new Date(), 'yyyyMMdd_HHmmss', { locale: es })
}

function territoryLabel(filters: StopReportFilters) {
  return [filters.region, filters.province, filters.comuna, filters.barrio].filter(Boolean).join(' / ') || 'Chile'
}

function filenameBase(filters: StopReportFilters) {
  const raw = `STOP_${territoryLabel(filters)}_${filters.rangeLabel}_${fileStamp()}`
  return raw
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/_+/g, '_')
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = fileName
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

function escapeHtml(value: unknown) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export const stopReportService = {
  generatePdf(payload: StopReportPayload) {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' })
    const pageWidth = doc.internal.pageSize.getWidth()
    const pageHeight = doc.internal.pageSize.getHeight()

    doc.setFillColor(10, 15, 28)
    doc.rect(0, 0, pageWidth, 30, 'F')
    doc.setFillColor(212, 175, 55)
    doc.rect(0, 30, pageWidth, 2, 'F')

    doc.setTextColor(212, 175, 55)
    doc.setFont('helvetica', 'bold')
    doc.setFontSize(22)
    doc.text("Reporter", 14, 14)

    doc.setTextColor(255, 255, 255)
    doc.setFontSize(12)
    doc.text('Reporte Analítica Territorial', 14, 22)

    let y = 42
    doc.setTextColor(0, 0, 0)
    doc.setFontSize(11)
    doc.setFont('helvetica', 'bold')
    doc.text('Contexto de consulta', 14, y)
    y += 7

    doc.setFont('helvetica', 'normal')
    doc.setFontSize(10)
    doc.text(`Territorio: ${territoryLabel(payload.filters)}`, 14, y)
    y += 5
    doc.text(`Periodo: ${payload.filters.rangeLabel}`, 14, y)
    y += 5
    doc.text(`Desde: ${format(new Date(payload.filters.from), 'dd/MM/yyyy HH:mm', { locale: es })}`, 14, y)
    y += 5
    doc.text(`Hasta: ${format(new Date(payload.filters.to), 'dd/MM/yyyy HH:mm', { locale: es })}`, 14, y)
    y += 5
    doc.text(`Generado: ${format(new Date(), 'dd/MM/yyyy HH:mm', { locale: es })}`, 14, y)
    y += 8

    autoTable(doc, {
      startY: y,
      head: [['KPI', 'Valor']],
      body: [
        ['Incidentes totales', String(payload.analytics.kpis.total)],
        ['Abiertos / En curso', String(payload.analytics.kpis.abiertos)],
        ['Críticos', String(payload.analytics.kpis.criticos)],
        ['Promedio diario', String(payload.analytics.kpis.promedio_diario)],
      ],
      theme: 'grid',
      headStyles: { fillColor: [10, 15, 28], textColor: [212, 175, 55] },
      margin: { left: 14, right: 14 },
    })

    y = (doc as any).lastAutoTable.finalY + 8

    autoTable(doc, {
      startY: y,
      head: [['Top categorías', 'Casos', '%']],
      body: (payload.analytics.top_categories || []).map((item) => [item.category, String(item.count), `${item.pct}%`]),
      theme: 'grid',
      headStyles: { fillColor: [17, 25, 39], textColor: [255, 255, 255] },
      margin: { left: 14, right: 14 },
    })

    y = (doc as any).lastAutoTable.finalY + 8

    autoTable(doc, {
      startY: y,
      head: [['Top comunas', 'Casos']],
      body: (payload.analytics.top_comunas || []).map((item) => [item.comuna, String(item.count)]),
      theme: 'grid',
      headStyles: { fillColor: [17, 25, 39], textColor: [255, 255, 255] },
      margin: { left: 14, right: 14 },
    })

    y = (doc as any).lastAutoTable.finalY + 8

    const detailRows = payload.incidents.map((row) => [
      format(new Date(row.occurred_at), 'dd/MM/yyyy HH:mm', { locale: es }),
      row.comuna || '-',
      row.barrio || '-',
      row.category,
      labelSeverity(row.severity),
      labelStatus(row.status),
      row.description,
    ])

    autoTable(doc, {
      startY: y,
      head: [['Fecha', 'Comuna', 'Barrio', 'Categoría', 'Severidad', 'Estado', 'Descripción']],
      body: detailRows.length ? detailRows : [['-', '-', '-', '-', '-', '-', 'Sin incidentes en el filtro actual']],
      theme: 'grid',
      headStyles: { fillColor: [10, 15, 28], textColor: [212, 175, 55], fontSize: 8 },
      bodyStyles: { fontSize: 7 },
      margin: { left: 10, right: 10 },
      columnStyles: {
        0: { cellWidth: 22 },
        1: { cellWidth: 22 },
        2: { cellWidth: 20 },
        3: { cellWidth: 24 },
        4: { cellWidth: 18 },
        5: { cellWidth: 18 },
        6: { cellWidth: 'auto' },
      },
    })

    doc.setFillColor(10, 15, 28)
    doc.rect(0, pageHeight - 12, pageWidth, 12, 'F')
    doc.setTextColor(212, 175, 55)
    doc.setFontSize(8)
    doc.text("Reporter · Reporte Analítica Territorial", pageWidth / 2, pageHeight - 5, { align: 'center' })

    doc.save(`${filenameBase(payload.filters)}.pdf`)
  },

  exportExcel(payload: StopReportPayload) {
    const summaryRows = [
      ['Territorio', territoryLabel(payload.filters)],
      ['Periodo', payload.filters.rangeLabel],
      ['Desde', format(new Date(payload.filters.from), 'dd/MM/yyyy HH:mm', { locale: es })],
      ['Hasta', format(new Date(payload.filters.to), 'dd/MM/yyyy HH:mm', { locale: es })],
      ['Generado', format(new Date(), 'dd/MM/yyyy HH:mm', { locale: es })],
      ['Incidentes totales', payload.analytics.kpis.total],
      ['Abiertos / En curso', payload.analytics.kpis.abiertos],
      ['Críticos', payload.analytics.kpis.criticos],
      ['Promedio diario', payload.analytics.kpis.promedio_diario],
    ]

    const topCategoriesRows = (payload.analytics.top_categories || [])
      .map((item) => `<tr><td>${escapeHtml(item.category)}</td><td>${item.count}</td><td>${item.pct}%</td></tr>`)
      .join('')

    const incidentsRows = payload.incidents.length
      ? payload.incidents.map((row) => `
        <tr>
          <td>${escapeHtml(format(new Date(row.occurred_at), 'dd/MM/yyyy HH:mm', { locale: es }))}</td>
          <td>${escapeHtml(row.region || '')}</td>
          <td>${escapeHtml(row.province || '')}</td>
          <td>${escapeHtml(row.comuna || '')}</td>
          <td>${escapeHtml(row.barrio || '')}</td>
          <td>${escapeHtml(row.category)}</td>
          <td>${escapeHtml(labelSeverity(row.severity))}</td>
          <td>${escapeHtml(labelStatus(row.status))}</td>
          <td>${escapeHtml(row.description)}</td>
        </tr>
      `).join('')
      : '<tr><td colspan="9">Sin incidentes en el filtro actual</td></tr>'

    const summaryHtml = summaryRows
      .map((row) => `<tr><td><strong>${escapeHtml(row[0])}</strong></td><td>${escapeHtml(row[1])}</td></tr>`)
      .join('')

    const html = `
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            body { font-family: Arial, sans-serif; }
            table { border-collapse: collapse; width: 100%; margin-bottom: 18px; }
            th, td { border: 1px solid #cbd5e1; padding: 6px; font-size: 12px; vertical-align: top; }
            th { background: #111927; color: #d4af37; }
            h1 { color: #111927; }
            h2 { color: #334155; margin-top: 20px; }
          </style>
        </head>
        <body>
          <h1>Reporter · Analítica Territorial</h1>
          <h2>Resumen del filtro</h2>
          <table>${summaryHtml}</table>

          <h2>Top categorías</h2>
          <table>
            <thead><tr><th>Categoría</th><th>Casos</th><th>%</th></tr></thead>
            <tbody>${topCategoriesRows || '<tr><td colspan="3">Sin datos</td></tr>'}</tbody>
          </table>

          <h2>Detalle de incidentes</h2>
          <table>
            <thead>
              <tr>
                <th>Fecha</th>
                <th>Región</th>
                <th>Provincia</th>
                <th>Comuna</th>
                <th>Barrio</th>
                <th>Categoría</th>
                <th>Severidad</th>
                <th>Estado</th>
                <th>Descripción</th>
              </tr>
            </thead>
            <tbody>${incidentsRows}</tbody>
          </table>
        </body>
      </html>
    `

    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' })
    downloadBlob(blob, `${filenameBase(payload.filters)}.xls`)
  },
}
