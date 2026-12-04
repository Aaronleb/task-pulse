import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Member, Priority, Project, Status } from '../data/types'
import { cn } from '../lib/utils'

export const STATUS_META: Record<Status, { label: string; color: string }> = {
  todo: { label: '待开始', color: '#9a9288' },
  doing: { label: '进行中', color: '#ff9a6c' },
  review: { label: '待评审', color: '#86a9d6' },
  done: { label: '已完成', color: '#62d3a0' },
}

export const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string }> = {
  P0: { label: 'P0', color: '#ff5e78', bg: 'rgba(255,94,120,.12)' },
  P1: { label: 'P1', color: '#e9d3ae', bg: 'rgba(233,211,174,.1)' },
  P2: { label: 'P2', color: '#8d867c', bg: 'rgba(141,134,124,.1)' },
}

export function Avatar({
  member,
  size = 26,
  className,
}: {
  member?: Member
  size?: number
  className?: string
}) {
  if (!member) return null
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-medium num',
        className,
      )}
      style={{
        width: size,
        height: size,
        fontSize: size * 0.36,
        color: member.tint,
        background: `${member.tint}1a`,
        border: `1px solid ${member.tint}30`,
        letterSpacing: 0,
      }}
      title={`${member.name} · ${member.role}`}
    >
      {member.name.slice(0, 1)}
    </span>
  )
}

export function ProjectChip({ project }: { project?: Project }) {
  if (!project) return null
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-white/[0.02] px-2 py-[3px]">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: project.tint }} />
      <span className="eyebrow !text-[9.5px] !tracking-[0.12em] !text-muted">{project.code}</span>
    </span>
  )
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const meta = PRIORITY_META[priority]
  return (
    <span
      className="rounded-[5px] px-1.5 py-[2px] font-mono text-[9.5px] font-medium tracking-wider"
      style={{ color: meta.color, background: meta.bg }}
    >
      {meta.label}
    </span>
  )
}

export function StatusDot({ status, size = 6 }: { status: Status; size?: number }) {
  return (
    <span
      className="inline-block rounded-full"
      style={{ width: size, height: size, background: STATUS_META[status].color }}
    />
  )
}

export function DeltaChip({ value, unit = '' }: { value: number; unit?: string }) {
  const positive = value >= 0
  const color = value === 0 ? '#8d867c' : positive ? '#62d3a0' : '#ff5e78'
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] font-mono text-[10px] num"
      style={{ color, background: `${color}14` }}
    >
      {positive ? '▲' : '▼'} {Math.abs(value)}
      {unit}
    </span>
  )
}

export function Sparkline({
  data,
  tone = '#ff7a45',
  className,
  height = 34,
}: {
  data: number[]
  tone?: string
  className?: string
  height?: number
}) {
  const uid = useId().replace(/[:]/g, '')
  const w = 120
  const max = Math.max(...data)
  const min = Math.min(...data)
  const span = Math.max(1, max - min)
  const pts = data.map((v, i) => {
    const x = (i / Math.max(1, data.length - 1)) * w
    const y = height - 4 - ((v - min) / span) * (height - 10)
    return [x, y] as const
  })
  const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ')
  const area = `${d} L${w},${height} L0,${height} Z`
  const last = pts[pts.length - 1]

  return (
    <svg viewBox={`0 0 ${w} ${height}`} className={cn('w-full', className)} preserveAspectRatio="none">
      <defs>
        <linearGradient id={`fill${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={tone} stopOpacity="0.24" />
          <stop offset="100%" stopColor={tone} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#fill${uid})`} />
      <path d={d} fill="none" stroke={tone} strokeWidth="1.4" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={last[0]} cy={last[1]} r="2.2" fill={tone} />
    </svg>
  )
}

export function ProgressRing({
  value,
  size = 150,
  stroke = 9,
  tone = '#ff7a45',
  children,
}: {
  value: number
  size?: number
  stroke?: number
  tone?: string
  children?: React.ReactNode
}) {
  const uid = useId().replace(/[:]/g, '')
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={`ring${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={tone} />
            <stop offset="100%" stopColor="#ffd7b8" />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#221f1c" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#ring${uid})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - Math.min(100, Math.max(0, value)) / 100) }}
          transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
          style={{ filter: `drop-shadow(0 0 6px ${tone}55)` }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Counter({ value, className, decimals = 0 }: { value: number; className?: string; decimals?: number }) {
  const [display, setDisplay] = useState(value)
  const fromRef = useRef(value)
  useEffect(() => {
    const from = fromRef.current
    const start = performance.now()
    const duration = 800
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - p, 3)
      setDisplay(from + (value - from) * eased)
      if (p < 1) raf = requestAnimationFrame(tick)
      else fromRef.current = value
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <span className={cn('num', className)}>{display.toFixed(decimals)}</span>
}

export function SectionHeader({
  title,
  hint,
  right,
}: {
  title: string
  hint?: string
  right?: React.ReactNode
}) {
  return (
    <div className="flex items-start justify-between gap-3 px-5 pt-4">
      <div>
        <h2 className="text-[13.5px] font-medium tracking-[-0.01em] text-ink">{title}</h2>
        {hint && <p className="mt-0.5 text-[11.5px] text-faint">{hint}</p>}
      </div>
      {right}
    </div>
  )
}

export function MiniBar({ ratio, tone = '#ff7a45' }: { ratio: number; tone?: string }) {
  const over = ratio > 1
  const width = Math.min(100, ratio * 100)
  return (
    <div className="h-[5px] w-full overflow-hidden rounded-full bg-[#221f1c]">
      <motion.div
        className="h-full rounded-full"
        style={{ background: over ? '#ff5e78' : tone }}
        initial={{ width: 0 }}
        animate={{ width: `${width}%` }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  )
}
