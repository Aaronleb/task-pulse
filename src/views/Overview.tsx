import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Check, Pencil, X } from 'lucide-react'
import { milestones } from '../data/mock'
import { risks, trend, upcoming, weekStats } from '../data/derive'
import type { Project, Task, Week } from '../data/types'
import type { WeekAt } from '../data/weeks'
import { TrendChart } from '../components/TrendChart'
import { MilestoneTrack, RiskList, UpcomingList } from '../components/Panels'
import { Counter, DeltaChip, ProgressRing, SectionHeader, Sparkline } from '../components/ui'

export function Overview({
  weekIdx,
  tasks,
  project,
  weeks,
  at,
  onSelect,
  onSaveNotes,
}: {
  weekIdx: number
  tasks: Task[]
  project: Project
  weeks: Week[]
  at: WeekAt
  onSelect: (id: string) => void
  onSaveNotes: (projectId: string, notes: string) => void
}) {
  const projectId = project.id
  const code = project.code
  const [editingNotes, setEditingNotes] = useState(false)
  const [draftNotes, setDraftNotes] = useState(project.notes ?? '')

  useEffect(() => {
    setEditingNotes(false)
    setDraftNotes(project.notes ?? '')
  }, [project.id, project.notes])

  const saveNotes = () => {
    onSaveNotes(project.id, draftNotes.trim())
    setEditingNotes(false)
  }
  const stats = weekStats(weekIdx, tasks, at)
  const prev = weekIdx > 1 ? weekStats(weekIdx - 1, tasks, at) : null
  const series = trend(tasks, weeks, at)
  const riskItems = risks(weekIdx, tasks, at)
  const next = upcoming(weekIdx, tasks, at)
  const rateDelta = prev ? stats.rate - prev.rate : 0
  const p0Open = stats.open.filter((t) => t.priority === 'P0').length
  const riskBreakdown = {
    blocked: riskItems.filter((r) => r.kind === 'blocked').length,
    overdue: riskItems.filter((r) => r.kind === 'overdue').length,
    high: riskItems.filter((r) => r.kind === 'high').length,
  }

  return (
    <div className="space-y-4 px-8 py-7">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="card overflow-hidden"
      >
        <SectionHeader
          title="项目信息"
          hint={[project.code, `起始 ${project.createdAt}`, project.summary].filter(Boolean).join(' · ')}
          right={
            editingNotes ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setDraftNotes(project.notes ?? '')
                    setEditingNotes(false)
                  }}
                  className="focus-ring inline-flex h-7 items-center gap-1 rounded-full border border-line px-2.5 text-[11.5px] text-muted hover:text-ink"
                >
                  <X className="h-3 w-3" />
                  取消
                </button>
                <button
                  type="button"
                  onClick={saveNotes}
                  className="focus-ring inline-flex h-7 items-center gap-1 rounded-full bg-copper px-3 text-[11.5px] font-medium text-on-copper hover:brightness-110"
                >
                  <Check className="h-3 w-3" strokeWidth={2.5} />
                  保存
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setEditingNotes(true)}
                className="focus-ring inline-flex h-7 items-center gap-1 rounded-full border border-line/80 px-2.5 text-[11.5px] text-muted transition-colors hover:border-line hover:text-ink"
              >
                <Pencil className="h-3 w-3" />
                编辑信息
              </button>
            )
          }
        />
        <div className="px-5 pb-4 pt-3">
          {editingNotes ? (
            <textarea
              value={draftNotes}
              onChange={(event) => setDraftNotes(event.target.value)}
              rows={4}
              maxLength={4000}
              placeholder="维护项目环境地址、测试账号、关键文档链接等…"
              className="w-full resize-y rounded-[10px] border border-line/80 bg-raised px-3 py-2 font-mono text-[12px] leading-relaxed text-ink outline-none placeholder:text-faint focus:border-copper/60"
            />
          ) : project.notes ? (
            <pre className="whitespace-pre-wrap break-words rounded-[10px] border border-line/60 bg-veil/[0.018] px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-ink/85">
              {project.notes}
            </pre>
          ) : (
            <p className="rounded-[10px] border border-dashed border-line/70 px-3.5 py-3 text-[12px] text-faint">
              暂无项目信息，点击右上角「编辑信息」维护环境入口、测试账号等。
            </p>
          )}
        </div>
      </motion.section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          index={0}
          eyebrow="交付任务"
          value={stats.done.length}
          unit="项 / 本周"
          delta={stats.delta}
          series={series.map((s) => s.done)}
          tone="var(--color-copper)"
        />
        <Kpi
          index={1}
          eyebrow="交付率"
          value={stats.rate}
          unit="%"
          delta={rateDelta}
          deltaUnit="pt"
          series={series.map((s) => s.rate)}
          tone="var(--color-sand)"
          variant="bar"
        />
        <Kpi
          index={2}
          eyebrow="在办任务"
          value={stats.open.length}
          unit={`项 · P0 ${p0Open}`}
          series={series.map((s) => s.open)}
          tone="var(--color-sky)"
        />
        <Kpi
          index={3}
          eyebrow="风险项"
          value={riskItems.length}
          unit={`阻塞 ${stats.blocked.length} / 逾期 ${stats.overdue.length}`}
          series={series.map((s) => s.overdue)}
          tone={riskItems.length ? 'var(--color-rose)' : 'var(--color-mint)'}
          alert={riskItems.length > 0}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.05 }}
          className="card overflow-hidden"
        >
          <SectionHeader
            title="交付节奏"
            hint={`近 8 周 · 本周交付 ${stats.done.length} 项，新增 ${stats.created.length} 项`}
            right={
              <div className="flex items-center gap-3.5 pt-1">
                <Legend color="var(--color-copper)" label="交付" />
                <Legend color="var(--color-faint)" label="新增" outline />
              </div>
            }
          />
          <TrendChart data={series} />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="card flex flex-col overflow-hidden"
        >
          <SectionHeader title="本周期交付率" hint="完成 / (完成 + 逾期)" />
          <div className="flex flex-1 items-center justify-center py-3">
            <ProgressRing value={stats.rate} size={150} stroke={9}>
              <div className="text-center">
                <div className="flex items-baseline justify-center">
                  <Counter value={stats.rate} className="text-[32px] font-medium leading-none text-ink" />
                  <span className="ml-0.5 text-[13px] text-faint">%</span>
                </div>
                <div className="eyebrow mt-2 !text-[9px]">Delivery</div>
              </div>
            </ProgressRing>
          </div>
          <div className="grid grid-cols-3 divide-x divide-line/60 border-t border-line/60 py-3">
            <RingStat label="完成" value={stats.done.length} />
            <RingStat label="在办" value={stats.open.length} />
            <RingStat label="逾期" value={stats.overdue.length} tone="var(--color-rose)" />
          </div>
        </motion.section>
      </div>

      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.15 }}
        className="card flex flex-col overflow-hidden"
      >
        <SectionHeader
          title="风险与阻塞"
          hint="需要本周内解决"
          right={
            <span
              className={
                riskItems.length
                  ? 'rounded-full bg-rose/10 px-2 py-[3px] font-mono text-[9.5px] text-rose'
                  : 'rounded-full bg-mint/10 px-2 py-[3px] font-mono text-[9.5px] text-mint'
              }
            >
              {riskItems.length} 项
            </span>
          }
        />
        <div className="flex-1">
          <RiskList items={riskItems} code={code} onSelect={onSelect} />
        </div>
        {riskItems.length > 0 && (
          <div className="mt-auto flex items-center gap-3.5 border-t border-line/60 px-5 py-3 text-[10px] text-faint">
            <RiskTally color="var(--color-rose)" label="阻塞" value={riskBreakdown.blocked} />
            <RiskTally color="var(--color-sand)" label="逾期" value={riskBreakdown.overdue} />
            <RiskTally color="var(--color-copper-soft)" label="高风险" value={riskBreakdown.high} />
            <span className="ml-auto font-mono text-[9.5px] text-faint/70">按严重程度排序</span>
          </div>
        )}
      </motion.section>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.25 }}
          className="card overflow-hidden"
        >
          <SectionHeader title="本周节奏" hint="里程碑与关键节点" />
          <MilestoneTrack items={milestones.filter((item) => item.projectId === projectId)} />
        </motion.section>

        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.3 }}
          className="card overflow-hidden"
        >
          <SectionHeader title="即将到期" hint="未来两周内的排期" />
          <UpcomingList tasks={next} onSelect={onSelect} />
        </motion.section>
      </div>
    </div>
  )
}

function Kpi({
  eyebrow,
  value,
  unit,
  delta,
  deltaUnit,
  series,
  tone = 'var(--color-copper)',
  alert,
  index,
  variant = 'spark',
}: {
  eyebrow: string
  value: number
  unit: string
  delta?: number
  deltaUnit?: string
  series: number[]
  tone?: string
  alert?: boolean
  index: number
  variant?: 'spark' | 'bar'
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: index * 0.05 }}
      className="card group p-[18px] transition-colors hover:border-line/90"
    >
      <div className="flex items-center justify-between">
        <span className="eyebrow">{eyebrow}</span>
        {typeof delta === 'number' && <DeltaChip value={delta} unit={deltaUnit} />}
      </div>
      <div className="mt-2.5 flex items-baseline gap-1.5">
        <Counter value={value} className="text-[31px] font-medium leading-none" />
        <span className={`pb-[3px] text-[11px] ${alert ? 'text-rose/80' : 'text-faint'}`}>{unit}</span>
      </div>
      <div className="mt-3 opacity-85 transition-opacity group-hover:opacity-100">
        {variant === 'bar' ? <RateBar value={value} /> : <Sparkline data={series} tone={tone} height={30} />}
      </div>
    </motion.div>
  )
}

function RiskTally({ color, label, value }: { color: string; label: string; value: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-1 w-1 rounded-full" style={{ background: color }} />
      {label} {value}
    </span>
  )
}

function RateBar({ value, target = 80 }: { value: number; target?: number }) {
  return (
    <div className="relative h-[30px]">
      <div className="absolute inset-x-0 top-[12px] h-[4px] rounded-full bg-track" />
      <motion.div
        className="absolute top-[12px] h-[4px] rounded-full bg-gradient-to-r from-copper to-[#ffc79e]"
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, value)}%` }}
        transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
      />
      <div
        className="absolute top-[6px] h-[16px] w-px bg-sand/35"
        style={{ left: `${target}%` }}
      />
      <span
        className="absolute top-[19px] -translate-x-1/2 whitespace-nowrap font-mono text-[8.5px] tracking-wide text-faint"
        style={{ left: `${target}%` }}
      >
        目标 {target}%
      </span>
    </div>
  )
}

function RingStat({ label, value, tone = 'var(--color-ink)' }: { label: string; value: number; tone?: string }) {
  return (
    <div className="px-2 text-center">
      <div className="num text-[15px]" style={{ color: tone }}>
        {value}
      </div>
      <div className="mt-0.5 text-[10px] text-faint">{label}</div>
    </div>
  )
}

function Legend({ color, label, outline }: { color: string; label: string; outline?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 text-[10.5px] text-faint">
      <span
        className="h-2 w-2 rounded-[2px]"
        style={{
          background: outline ? 'transparent' : color,
          border: outline ? `1px solid ${color}` : 'none',
        }}
      />
      {label}
    </span>
  )
}
