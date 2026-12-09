import { motion } from 'framer-motion'
import { AlertCircle, ArrowUpRight } from 'lucide-react'
import type { MemberLoad, RiskItem } from '../data/types'
import { fmtDate, memberById } from '../data/derive'
import { Avatar, MiniBar, ProjectChip } from './ui'

export function TeamLoadList({ load }: { load: MemberLoad[] }) {
  return (
    <div className="space-y-1 px-5 pb-5 pt-3">
      {load.map((l, i) => {
        const overloaded = l.ratio > 1
        return (
          <motion.div
            key={l.member.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 * i, duration: 0.35 }}
            className="grid grid-cols-[26px_1fr_62px] items-center gap-3 rounded-[9px] px-1.5 py-2 transition-colors hover:bg-veil/[0.04]"
          >
            <Avatar member={l.member} size={26} />
            <div className="min-w-0">
              <div className="flex items-baseline gap-2">
                <span className="text-[12.5px] text-ink">{l.member.name}</span>
                <span className="text-[10.5px] text-faint">{l.member.role}</span>
                <span className="ml-auto font-mono text-[10px] text-faint">{l.tasks} 项</span>
              </div>
              <div className="mt-1.5">
                <MiniBar ratio={Math.max(l.ratio, 0.02)} />
              </div>
            </div>
            <div className="text-right leading-tight">
              <div className={`num text-[12.5px] ${overloaded ? 'text-rose' : 'text-ink/85'}`}>
                {l.remaining}
                <span className="ml-0.5 text-[10px] text-faint">人日</span>
              </div>
              <div className="text-[9.5px] text-faint">
                {overloaded ? `超载 ${Math.round(l.ratio * 100)}%` : `/${l.capacity} 产能`}
              </div>
            </div>
          </motion.div>
        )
      })}
    </div>
  )
}

const KIND_META = {
  blocked: { label: '阻塞', color: 'var(--color-rose)' },
  overdue: { label: '逾期', color: 'var(--color-sand)' },
  high: { label: '高风险', color: 'var(--color-copper-soft)' },
} as const

export function RiskList({
  items,
  code,
  onSelect,
}: {
  items: RiskItem[]
  code?: string
  onSelect?: (id: string) => void
}) {
  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
        <div className="grid h-9 w-9 place-items-center rounded-full bg-mint/10">
          <span className="h-1.5 w-1.5 rounded-full bg-mint" />
        </div>
        <p className="text-[12px] text-muted">本周没有风险项</p>
        <p className="text-[11px] text-faint">所有任务按计划推进</p>
      </div>
    )
  }
  return (
    <div className="divide-y divide-line/60 px-2 pb-3 pt-1">
      {items.map((item, i) => {
        const meta = KIND_META[item.kind]
        return (
          <motion.button
            key={item.task.id}
            initial={{ opacity: 0, x: -4 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.04 * i, duration: 0.3 }}
            onClick={() => onSelect?.(item.task.id)}
            className="focus-ring group flex w-full items-start gap-3 rounded-[9px] px-3 py-3 text-left transition-colors hover:bg-veil/[0.03]"
          >
            <span className="mt-1 h-8 w-[2px] shrink-0 rounded-full" style={{ background: meta.color }} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="truncate text-[12.5px] text-ink">{item.task.title}</span>
                <span
                  className="shrink-0 rounded-[4px] px-1.5 py-[1px] font-mono text-[9px] tracking-wide"
                  style={{ color: meta.color, background: `color-mix(in srgb, ${meta.color} 14%, transparent)` }}
                >
                  {meta.label}
                </span>
              </div>
              <p className="mt-1 line-clamp-2 text-[11px] leading-relaxed text-faint">{item.reason}</p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
              <span className="font-mono text-[9.5px] text-faint">{code}</span>
              <Avatar member={memberById(item.task.assigneeId)} size={20} />
            </div>
          </motion.button>
        )
      })}
    </div>
  )
}

export function UpcomingList({
  tasks,
  onSelect,
}: {
  tasks: { id: string; title: string; projectId: string; assigneeId: string; due: string; priority: string }[]
  onSelect?: (id: string) => void
}) {
  return (
    <div className="space-y-1 px-3 pb-4 pt-1">
      {tasks.map((t) => (
        <button
          key={t.id}
          onClick={() => onSelect?.(t.id)}
          className="focus-ring group flex w-full items-center gap-3 rounded-[9px] px-2.5 py-2 text-left transition-colors hover:bg-veil/[0.03]"
        >
          <span className="font-mono text-[10px] text-faint">{fmtDate(t.due)}</span>
          <span className="min-w-0 flex-1 truncate text-[12px] text-muted group-hover:text-ink">{t.title}</span>
          <ArrowUpRight className="h-3 w-3 shrink-0 text-faint opacity-0 transition-opacity group-hover:opacity-100" />
        </button>
      ))}
      {!tasks.length && (
        <div className="flex items-center gap-2 px-2.5 py-6 text-[11.5px] text-faint">
          <AlertCircle className="h-3.5 w-3.5" /> 暂无后续排期
        </div>
      )}
    </div>
  )
}

export function MilestoneTrack({
  items,
}: {
  items: { date: string; title: string; detail: string; tone: string }[]
}) {
  const toneMap: Record<string, string> = {
    copper: 'var(--color-copper)',
    mint: 'var(--color-mint)',
    sky: 'var(--color-sky)',
    faint: 'var(--color-faint)',
  }
  return (
    <div className="relative px-5 pb-5 pt-4">
      <div className="absolute bottom-7 left-[84px] top-6 w-px bg-line/70" />
      <div className="space-y-3.5">
        {items.map((m) => {
          const c = toneMap[m.tone] ?? 'var(--color-faint)'
          return (
            <div key={`${m.date}-${m.title}`} className="grid grid-cols-[44px_16px_1fr] items-start gap-3">
              <span className="pt-[2px] text-right font-mono text-[10.5px] text-faint">{m.date}</span>
              <span
                className="relative z-10 mt-[5px] h-[7px] w-[7px] justify-self-center rounded-full"
                style={{ background: c, boxShadow: '0 0 0 4px var(--color-surface)' }}
              />
              <div className="min-w-0">
                <div className="text-[12px] leading-snug text-ink/90">{m.title}</div>
                <div className="mt-0.5 text-[10.5px] text-faint">{m.detail}</div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
