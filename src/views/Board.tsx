import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { Project, Status, Task } from '../data/types'
import { boardColumns, memberById } from '../data/derive'
import { TaskCard } from '../components/TaskCard'
import { IssueModal, type IssueDraft } from '../components/IssueModal'
import { STATUS_META, StatusDot } from '../components/ui'
import { cn } from '../lib/utils'

export function Board({
  weekIdx,
  currentWeek,
  tasks,
  project,
  query,
  onSelect,
  onStatus,
  onCreate,
  onArchive,
}: {
  weekIdx: number
  currentWeek: number
  tasks: Task[]
  project: Project
  query: string
  onSelect: (id: string) => void
  onStatus: (id: string, status: Status) => void
  onCreate: (draft: IssueDraft) => void
  onArchive: (id: string) => void
}) {
  const [dragging, setDragging] = useState<string | null>(null)
  const [hoverCol, setHoverCol] = useState<Status | null>(null)
  const [creating, setCreating] = useState(false)

  const readOnly = weekIdx !== currentWeek
  const q = query.trim().toLowerCase()

  const columns = boardColumns(weekIdx, tasks, currentWeek).map((col) => ({
    ...col,
    tasks: col.tasks.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        (t.note ?? '').toLowerCase().includes(q) ||
        (memberById(t.assigneeId)?.name ?? '').toLowerCase().includes(q),
    ),
  }))

  const total = columns.reduce((sum, c) => sum + c.tasks.length, 0)

  return (
    <div className="px-8 py-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full border border-line/80 bg-veil/[0.03] px-3 py-[5px] text-[11.5px] text-ink">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: project.tint }} />
          {project.name}
        </span>
        <button
          type="button"
          disabled={readOnly}
          onClick={() => setCreating(true)}
          className="focus-ring flex h-7 items-center gap-1 rounded-full bg-copper px-3 text-[11.5px] font-medium text-on-copper disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus className="h-3 w-3" strokeWidth={2.4} />
          新建问题
        </button>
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
              'flex min-h-[240px] flex-col rounded-[16px] border border-line/45 bg-veil/[0.012] p-2.5 transition-colors',
              hoverCol === col.key && 'border-copper/40 bg-copper/[0.045]',
            )}
          >
            <header className="flex items-center gap-2 px-1.5 pb-2.5 pt-1">
              <StatusDot status={col.key} />
              <span className="text-[12.5px] text-ink">{col.title}</span>
              <span className="num rounded-full bg-veil/[0.05] px-1.5 text-[10px] text-muted">
                {col.tasks.length}
              </span>
              <span className="ml-auto text-[10px] text-faint/80">{col.hint}</span>
            </header>

            <div className="flex-1 space-y-2">
              {col.tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  project={project}
                  status={col.key}
                  dragging={dragging === task.id}
                  onOpen={() => onSelect(task.id)}
                  onDragStart={() => setDragging(task.id)}
                  onArchive={col.key === 'done' ? () => onArchive(task.id) : undefined}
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

      {creating && (
        <IssueModal
          takenSeqs={tasks.flatMap((task) => (task.seq == null ? [] : [task.seq]))}
          onClose={() => setCreating(false)}
          onSubmit={(draft) => {
            onCreate(draft)
            setCreating(false)
          }}
        />
      )}
    </div>
  )
}
