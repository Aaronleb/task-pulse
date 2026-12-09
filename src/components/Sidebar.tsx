import { motion } from 'framer-motion'
import { LayoutDashboard, FileText, LayoutGrid, Settings, Activity, Plus, Pencil, Archive } from 'lucide-react'
import { cn } from '../lib/utils'
import type { WeekStats } from '../data/derive'
import type { Project } from '../data/types'
import { projectWeekIndex } from '../data/weeks'

export type ViewKey = 'overview' | 'report' | 'board' | 'archive'

const NAV: { key: ViewKey; label: string; icon: typeof Activity; hint: string }[] = [
  { key: 'overview', label: '总览', icon: LayoutDashboard, hint: '进度与风险' },
  { key: 'report', label: '周报', icon: FileText, hint: '一键生成' },
  { key: 'board', label: '看板', icon: LayoutGrid, hint: '任务流转' },
]

export function Sidebar({
  view,
  onChange,
  stats,
  projects,
  activeId,
  currentWeek,
  online = false,
  onOpenSettings,
  onSelectProject,
  onCreateProject,
  onEditProject,
  archiveCount = 0,
}: {
  view: ViewKey
  onChange: (v: ViewKey) => void
  stats: WeekStats | null
  projects: Project[]
  activeId: string | null
  currentWeek: number
  online?: boolean
  onOpenSettings?: () => void
  onSelectProject: (id: string) => void
  onCreateProject: () => void
  onEditProject: (project: Project) => void
  archiveCount?: number
}) {
  return (
    <aside className="sticky top-0 z-40 hidden h-screen w-[248px] shrink-0 flex-col border-r border-line/80 bg-canvas/75 px-4 pb-4 pt-6 backdrop-blur-xl lg:flex">
      <div className="flex items-center gap-2.5 px-2">
        <div className="relative grid h-9 w-9 place-items-center overflow-hidden rounded-[11px] bg-gradient-to-br from-copper to-[#c2441c] shadow-[0_6px_18px_-8px_rgba(255,122,69,.9)]">
          <Activity className="h-4 w-4 text-on-copper" strokeWidth={2.6} />
        </div>
        <div className="leading-none">
          <div className="text-[14.5px] font-medium tracking-[-0.015em] text-ink">Task Pulse</div>
          <div className="eyebrow mt-1 !text-[8.5px] !tracking-[0.24em]">Weekly Signal</div>
        </div>
      </div>

      <nav className="mt-8 space-y-1">
        <div className="eyebrow px-2 pb-2">工作台</div>
        {NAV.map((item) => {
          const active = view === item.key
          return (
            <button
              key={item.key}
              onClick={() => onChange(item.key)}
              className={cn(
                'focus-ring group relative flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-2 text-left transition-colors',
                active ? 'bg-veil/[0.055]' : 'hover:bg-veil/[0.03]',
              )}
            >
              {active && (
                <motion.span
                  layoutId="nav-active"
                  className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-copper"
                  transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                />
              )}
              <item.icon
                className={cn('h-4 w-4 transition-colors', active ? 'text-copper' : 'text-faint group-hover:text-muted')}
                strokeWidth={1.8}
              />
              <span className={cn('text-[13px]', active ? 'text-ink' : 'text-muted group-hover:text-ink/80')}>
                {item.label}
              </span>
              <span className="ml-auto text-[10px] text-faint opacity-0 transition-opacity group-hover:opacity-100">
                {item.hint}
              </span>
            </button>
          )
        })}
      </nav>

      <div className="mt-6 flex min-h-0 flex-1 flex-col">
        <div className="flex items-center px-2 pb-2">
          <span className="eyebrow">项目</span>
          <button
            type="button"
            onClick={onCreateProject}
            aria-label="新建项目"
            className="focus-ring ml-auto grid h-5 w-5 place-items-center rounded-full text-faint transition-colors hover:bg-veil/[0.06] hover:text-ink"
          >
            <Plus className="h-3.5 w-3.5" strokeWidth={2} />
          </button>
        </div>
        <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-0.5">
          {projects.map((project) => {
            const active = project.id === activeId
            const week = projectWeekIndex(project.createdAt)
            return (
              <div key={project.id} className="group relative">
                <button
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  className={cn(
                    'focus-ring flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left transition-colors',
                    active ? 'bg-veil/[0.06]' : 'hover:bg-veil/[0.03]',
                  )}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: project.tint }} />
                  <span className={cn('min-w-0 flex-1 truncate text-[12.5px]', active ? 'text-ink' : 'text-muted')}>
                    {project.name}
                  </span>
                  <span className="font-mono text-[9px] text-faint group-hover:invisible">第{week}周</span>
                </button>
                <button
                  type="button"
                  aria-label={`编辑${project.name}`}
                  onClick={() => onEditProject(project)}
                  className="focus-ring absolute right-1.5 top-1/2 hidden h-6 w-6 -translate-y-1/2 place-items-center rounded-full text-faint hover:bg-veil/[0.08] hover:text-ink group-hover:grid"
                >
                  <Pencil className="h-3 w-3" strokeWidth={1.8} />
                </button>
              </div>
            )
          })}
          {!projects.length && <p className="px-2.5 py-2 text-[11.5px] text-faint">还没有项目</p>}
        </div>
        <button
          type="button"
          onClick={() => onChange('archive')}
          className={cn(
            'focus-ring mt-2 flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-left text-[12.5px] transition-colors',
            view === 'archive' ? 'bg-veil/[0.06] text-ink' : 'text-muted hover:bg-veil/[0.03] hover:text-ink',
          )}
        >
          <Archive className="h-3.5 w-3.5 text-faint" strokeWidth={1.8} />
          已归档
          <span className="ml-auto font-mono text-[9px] text-faint">{archiveCount}</span>
        </button>
      </div>

      <div className="mt-4">
        <div className="eyebrow px-2 pb-2.5">
          {stats && stats.week.index === currentWeek ? '本周脉搏' : stats ? `第 ${stats.week.index} 周` : '本周脉搏'}
        </div>
        <div className="rounded-[12px] border border-line/70 bg-veil/[0.018] p-3">
          <div className="flex items-baseline justify-between">
            <span className="text-[11.5px] text-muted">交付率</span>
            <span className="num text-[17px] text-ink">{stats?.rate ?? 0}%</span>
          </div>
          <div className="mt-2 h-[4px] overflow-hidden rounded-full bg-track">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-copper to-[#ffc79e]"
              initial={{ width: 0 }}
              animate={{ width: `${stats?.rate ?? 0}%` }}
              transition={{ duration: 1, ease: [0.16, 1, 0.3, 1] }}
            />
          </div>
          <div className="mt-3 space-y-1.5">
            <Row label="交付" value={`${stats?.done.length ?? 0} 项`} tone="var(--color-mint)" />
            <Row label="在办" value={`${stats?.open.length ?? 0} 项`} tone="var(--color-copper-soft)" />
            <Row label="逾期" value={`${stats?.overdue.length ?? 0} 项`} tone="var(--color-rose)" />
          </div>
        </div>
      </div>

      <div className="mt-auto space-y-2 pt-6">
        <button
          onClick={onOpenSettings}
          className="focus-ring flex w-full items-center gap-2 rounded-[10px] px-2.5 py-2 text-[12.5px] text-muted transition-colors hover:bg-veil/[0.03] hover:text-ink"
        >
          <Settings className="h-4 w-4 text-faint" strokeWidth={1.8} />
          设置
          <span className="ml-auto flex items-center gap-1.5 font-mono text-[9px] text-faint">
            <span className={cn('h-1 w-1 rounded-full', online ? 'bg-mint' : 'bg-faint')} />
            {online ? '在线' : '本地'}
          </span>
        </button>
        <div className="flex items-center gap-2.5 rounded-[10px] border border-line/60 bg-veil/[0.02] px-2.5 py-2">
          <span className="grid h-7 w-7 place-items-center rounded-full border border-copper/30 bg-copper/10 text-[11px] text-copper">
            陈
          </span>
          <div className="leading-tight">
            <div className="text-[12px] text-ink">陈可</div>
            <div className="text-[10.5px] text-faint">
              {projects.find((project) => project.id === activeId)?.name ?? '未选择项目'}
            </div>
          </div>
        </div>
      </div>
    </aside>
  )
}

function Row({ label, value, tone }: { label: string; value: string; tone: string }) {
  return (
    <div className="flex items-center justify-between text-[11.5px]">
      <span className="flex items-center gap-1.5 text-faint">
        <span className="h-1 w-1 rounded-full" style={{ background: tone }} />
        {label}
      </span>
      <span className="num text-[11.5px] text-muted">{value}</span>
    </div>
  )
}
