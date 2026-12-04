import { useState } from 'react'
import type { Status, Task } from '../data/types'
import { boardColumns, memberById, projectById } from '../data/derive'
import { CURRENT_WEEK, projects } from '../data/mock'
import { TaskCard } from '../components/TaskCard'
import { STATUS_META, StatusDot } from '../components/ui'
import { cn } from '../lib/utils'

export function Board({
  weekIdx,
  tasks,
  query,
  onSelect,
  onStatus,
}: {
  weekIdx: number
  tasks: Task[]
  query: string
  onSelect: (id: string) => void
  onStatus: (id: string, status: Status) => void
}) {
  const [dragging, setDragging] = useState<string | null>(null)
  const [hoverCol, setHoverCol] = useState<Status | null>(null)
  const [projectFilter, setProjectFilter] = useState('all')
  const readOnly = weekIdx !== CURRENT_WEEK

  const q = query.trim().toLowerCase()
  const columns = boardColumns(weekIdx, tasks).map((col) => ({
    ...col,
    tasks: col.tasks.filter((t) => {
      const byProject = projectFilter === 'all' || t.projectId === projectFilter
      const byQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (memberById(t.assigneeId)?.name ?? '').toLowerCase().includes(q) ||
        (projectById(t.projectId)?.name ?? '').toLowerCase().includes(q)
      return byProject && byQuery
    }),
  }))

  const total = columns.reduce((sum, c) => sum + c.tasks.length, 0)

  return (
    <div className="px-8 py-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <FilterChip active={projectFilter === 'all'} onClick={() => setProjectFilter('all')}>
          全部项目
        </FilterChip>
        {projects.map((p) => (
          <FilterChip key={p.id} active={projectFilter === p.id} onClick={() => setProjectFilter(p.id)} tint={p.tint}>
            {p.name}
          </FilterChip>
        ))}
        <span className="ml-auto flex items-center gap-2 font-mono text-[10.5px] text-faint">
          {readOnly && (
            <span className="rounded-full border border-sand/25 bg-sand/[0.07] px-2 py-[2px] text-sand/80">
              历史快照 · 只读
            </span>
          )}
          {total} 个任务
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
        {columns.map((col) => (
          <section
            key={col.key}
            onDragOver={(e) => {
              if (readOnly) return
              e.preventDefault()
              setHoverCol(col.key)
            }}
            onDragLeave={() => setHoverCol(null)}
            onDrop={(e) => {
              e.preventDefault()
              if (readOnly || !dragging) return
              onStatus(dragging, col.key)
              setDragging(null)
              setHoverCol(null)
            }}
            className={cn(
              'flex min-h-[240px] flex-col rounded-[16px] border border-line/45 bg-white/[0.012] p-2.5 transition-colors',
              hoverCol === col.key && 'border-copper/40 bg-copper/[0.045]',
            )}
          >
            <header className="flex items-center gap-2 px-1.5 pb-2.5 pt-1">
              <StatusDot status={col.key} />
              <span className="text-[12.5px] text-ink">{col.title}</span>
              <span className="num rounded-full bg-white/[0.05] px-1.5 text-[10px] text-muted">
                {col.tasks.length}
              </span>
              <span className="ml-auto text-[10px] text-faint/80">{col.hint}</span>
            </header>

            <div className="flex-1 space-y-2">
              {col.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  project={projectById(task.projectId)}
                  status={col.key}
                  dragging={dragging === task.id}
                  onOpen={() => onSelect(task.id)}
                  onDragStart={() => setDragging(task.id)}
                />
              ))}

              {!col.tasks.length && (
                <div className="grid h-[92px] place-items-center rounded-[12px] border border-dashed border-line/60">
                  <span className="text-[11px] text-faint">拖拽任务到这里</span>
                </div>
              )}
            </div>

            <footer className="mt-2 flex items-center gap-1.5 px-1.5 pt-1">
              <span className="h-1 w-1 rounded-full" style={{ background: STATUS_META[col.key].color }} />
              <span className="text-[10px] text-faint/70">
                {col.key === 'done' ? `本周交付 ${col.tasks.length} 项` : `共 ${col.tasks.length} 项`}
              </span>
            </footer>
          </section>
        ))}
      </div>
    </div>
  )
}

function FilterChip({
  active,
  onClick,
  tint,
  children,
}: {
  active: boolean
  onClick: () => void
  tint?: string
  children: React.ReactNode
}) {
  return (
    <button
      onClick={onClick}
      className={cn(
        'focus-ring flex items-center gap-1.5 rounded-full border px-3 py-[5px] text-[11.5px] transition-colors',
        active
          ? 'border-line bg-white/[0.06] text-ink'
          : 'border-line/60 text-muted hover:border-line hover:text-ink/80',
      )}
    >
      {tint && <span className="h-1.5 w-1.5 rounded-full" style={{ background: tint }} />}
      {children}
    </button>
  )
}
