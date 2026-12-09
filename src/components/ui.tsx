import { useEffect, useId, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import type { Member, Priority, Project, Status, TaskImage } from '../data/types'
import { cn } from '../lib/utils'

export const STATUS_META: Record<Status, { label: string; color: string }> = {
  todo: { label: '待处理', color: 'var(--color-muted)' },
  doing: { label: '处理中', color: 'var(--color-copper-soft)' },
  review: { label: '已处理', color: 'var(--color-sky)' },
  done: { label: '已发布', color: 'var(--color-mint)' },
}

export const PRIORITY_META: Record<Priority, { label: string; color: string; bg: string }> = {
  P0: { label: 'P0', color: 'var(--color-rose)', bg: 'color-mix(in srgb, var(--color-rose) 14%, transparent)' },
  P1: { label: 'P1', color: 'var(--color-sand)', bg: 'color-mix(in srgb, var(--color-sand) 14%, transparent)' },
  P2: { label: 'P2', color: 'var(--color-faint)', bg: 'color-mix(in srgb, var(--color-faint) 14%, transparent)' },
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
        background: `color-mix(in srgb, ${member.tint} 12%, transparent)`,
        border: `1px solid color-mix(in srgb, ${member.tint} 28%, transparent)`,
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
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line/80 bg-veil/[0.02] px-2 py-[3px]">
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
  const color = value === 0 ? 'var(--color-faint)' : positive ? 'var(--color-mint)' : 'var(--color-rose)'
  return (
    <span
      className="inline-flex items-center gap-1 rounded-full px-2 py-[3px] font-mono text-[10px] num"
      style={{ color, background: `color-mix(in srgb, ${color} 14%, transparent)` }}
    >
      {positive ? '▲' : '▼'} {Math.abs(value)}
      {unit}
    </span>
  )
}

export function Sparkline({
  data,
  tone = 'var(--color-copper)',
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
  tone = 'var(--color-copper)',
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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-track)" strokeWidth={stroke} />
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

export function taskImages(images?: TaskImage[]) {
  return (images ?? []).filter((image) => image.url.startsWith('/api/uploads/'))
}

export function TaskImageGrid({ images, compact = false }: { images?: TaskImage[]; compact?: boolean }) {
  const list = taskImages(images)
  if (!list.length) return null
  if (compact) {
    const [first, ...rest] = list
    return (
      <div className="relative mt-2 overflow-hidden rounded-[8px] border border-line/80">
        <img src={first.url} alt={first.name} className="h-16 w-full object-cover" />
        {rest.length > 0 && (
          <span className="absolute bottom-1 right-1 rounded-full bg-black/55 px-1.5 py-[1px] font-mono text-[9px] text-white">
            +{rest.length}
          </span>
        )}
      </div>
    )
  }
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      {list.map((image) => (
        <a
          key={image.id}
          href={image.url}
          target="_blank"
          rel="noreferrer"
          className="focus-ring block overflow-hidden rounded-[8px] border border-line/80"
        >
          <img src={image.url} alt={image.name} className="h-20 w-full object-cover" />
        </a>
      ))}
    </div>
  )
}

export function MiniBar({ ratio, tone = 'var(--color-copper)' }: { ratio: number; tone?: string }) {
  const over = ratio > 1
  const width = Math.min(100, ratio * 100)
  return (
    <div className="h-[5px] w-full overflow-hidden rounded-full bg-track">
      <motion.div
        className="h-full rounded-full"
        style={{ background: over ? 'var(--color-rose)' : tone }}
        initial={{ width: 0 }}
        animate={{ width: `${width}%` }}
        transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
      />
    </div>
  )
}
