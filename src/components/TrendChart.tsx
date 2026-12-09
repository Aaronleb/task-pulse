import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TrendPoint } from '../data/derive'

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null
  const point: TrendPoint | undefined = payload[0]?.payload
  return (
    <div className="min-w-[136px] rounded-[10px] border border-line bg-raised px-3 py-2.5 shadow-[0_18px_40px_-20px_rgba(40,24,12,.35)]">
      <div className="eyebrow mb-2 !text-[9px]">{label}</div>
      <div className="space-y-1.5">
        <TipRow color="var(--color-copper)" label="交付" value={point?.done ?? 0} />
        <TipRow color="var(--color-faint)" label="新增" value={point?.created ?? 0} />
        <div className="mt-1.5 border-t border-line/70 pt-1.5">
          <TipRow color="var(--color-sand)" label="交付率" value={`${point?.rate ?? 0}%`} />
        </div>
      </div>
    </div>
  )
}

function TipRow({ color, label, value }: { color: string; label: string; value: number | string }) {
  return (
    <div className="flex items-center gap-2 text-[11.5px]">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />
      <span className="text-muted">{label}</span>
      <span className="num ml-auto text-ink">{value}</span>
    </div>
  )
}

export function TrendChart({ data }: { data: TrendPoint[] }) {
  const peak = Math.max(...data.map((d) => Math.max(d.done, d.created)), 1)
  const ceiling = Math.max(4, Math.ceil((peak + 1) / 4) * 4)

  return (
    <div className="mt-3 h-[214px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 10, right: 10, bottom: 0, left: -20 }}>
          <defs>
            <linearGradient id="barDone" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#ffa87a" />
              <stop offset="100%" stopColor="#e05414" />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--color-track)" strokeDasharray="2 6" vertical={false} />
          <XAxis
            dataKey="short"
            axisLine={false}
            tickLine={false}
            tick={{ fill: 'var(--color-faint)', fontSize: 10, fontFamily: 'JetBrains Mono Variable' }}
            dy={6}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            width={40}
            allowDecimals={false}
            domain={[0, ceiling]}
            tick={{ fill: 'var(--color-faint)', fontSize: 10, fontFamily: 'JetBrains Mono Variable' }}
          />
          <Tooltip content={<ChartTooltip />} cursor={{ fill: 'color-mix(in srgb, var(--color-veil) 6%, transparent)' }} />
          <Line
            type="monotone"
            dataKey="created"
            stroke="var(--color-faint)"
            strokeWidth={1.3}
            strokeDasharray="4 4"
            dot={false}
            activeDot={{ r: 3, fill: 'var(--color-faint)', stroke: 'var(--color-surface)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
          <Bar
            dataKey="done"
            fill="url(#barDone)"
            radius={[4, 4, 0, 0]}
            barSize={20}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  )
}
