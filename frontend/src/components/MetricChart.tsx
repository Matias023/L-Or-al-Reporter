import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface MetricChartProps {
  title: string;
  data: Array<{ timestamp: string; value: number }>;
  color: string;
  unit: string;
  yAxisDomain?: [number, number];
}

export function MetricChart({ title, data, color, unit, yAxisDomain }: MetricChartProps) {
  const ordered = [...data].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());
  const safeData = ordered.length
    ? ordered
    : [{ timestamp: new Date().toISOString(), value: 0 }];

  const formattedData = safeData.map((item) => ({
    time: format(new Date(item.timestamp), 'HH:mm', { locale: es }),
    value: Number(item.value),
  }));

  const values = formattedData.map((item) => item.value);
  const minValue = values.length ? Math.min(...values) : 0;
  const maxValue = values.length ? Math.max(...values) : 0;
  const spread = Math.max(1, maxValue - minValue);
  const padding = Math.max(1, spread * 0.25);
  const resolvedDomain: [number, number] = yAxisDomain
    ? [Math.min(yAxisDomain[0], Math.floor(minValue - padding)), Math.max(yAxisDomain[1], Math.ceil(maxValue + padding))]
    : [Math.floor(minValue - padding), Math.ceil(maxValue + padding)];

  const gradientId = `gradient-${String(color).replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div className="rounded-lg border-2 border-[#111927] bg-[#0A0F1C] p-4">
      <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wide mb-4">
        {title}
      </h3>
      <div className="h-[220px] min-h-[220px] w-full min-w-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={formattedData} margin={{ top: 10, right: 10, left: 0, bottom: 5 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#1F2937" />
          <XAxis
            dataKey="time"
            stroke="#6B7280"
            style={{ fontSize: '10px', fontFamily: 'monospace' }}
          />
          <YAxis
            stroke="#6B7280"
            style={{ fontSize: '10px', fontFamily: 'monospace' }}
            domain={resolvedDomain}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0A0F1C',
              border: '1px solid #00FF85',
              borderRadius: '6px',
              fontSize: '12px',
              fontFamily: 'monospace',
            }}
            labelStyle={{ color: '#00FF85' }}
            formatter={(value: number) => [`${value.toFixed(2)} ${unit}`, '']}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke={color}
            strokeWidth={2.5}
            fill={`url(#${gradientId})`}
            dot={{ r: 2, strokeWidth: 0, fill: color }}
            activeDot={{ r: 4 }}
            isAnimationActive={false}
          />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
