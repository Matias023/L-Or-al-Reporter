import { ReactNode } from 'react'

interface StatPanelProps {
  title: string
  value: string | number
  unit: string
  icon: ReactNode
  trend?: 'up' | 'down' | 'neutral'
  status?: 'ok' | 'warning' | 'critical'
}

function formatDisplayValue(value: string | number) {
  if (typeof value !== 'number') return value
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(value >= 10 ? 1 : 2)
}

export function StatPanel({ title, value, unit, icon, trend = 'neutral', status }: StatPanelProps) {
  const accent = status
    ? status === 'ok'
      ? 'text-emerald-300'
      : status === 'warning'
        ? 'text-amber-300'
        : 'text-red-300'
    : trend === 'up'
      ? 'text-emerald-300'
      : trend === 'down'
        ? 'text-red-300'
        : 'text-sky-300'

  const border = status
    ? status === 'ok'
      ? 'border-emerald-500/30'
      : status === 'warning'
        ? 'border-amber-500/30'
        : 'border-red-500/30'
    : 'border-[#111927]'

  return (
    <div className={`rounded-lg border-2 ${border} bg-[#0A0F1C] p-4`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className={accent}>{icon}</div>
          <h3 className="text-sm font-medium text-gray-300">{title}</h3>
        </div>
      </div>
      <div className="mt-2">
        <div className="flex items-baseline space-x-1">
          <span className="text-2xl font-bold text-white">{formatDisplayValue(value)}</span>
          <span className="text-sm text-gray-400">{unit}</span>
        </div>
      </div>
    </div>
  )
}

export default StatPanel
