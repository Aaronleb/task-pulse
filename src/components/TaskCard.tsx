import { AlertCircle } from 'lucide-react'
import type { Project, Status, Task } from '../data/types'
import { fmtDate, memberById } from '../data/derive'
import { Avatar, MiniBar, PriorityBadge, ProjectChip, TaskImageGrid } from './ui'
import { cn } from '../lib/utils'

export function TaskCard({
  task,
  project,
  status,
  onOpen,
  onDragStart,
  dragging,
  onArchive,
}: {
  task: Task
  project?: Project
  status: Status
  onOpen: () => void
  onDragStart: () => void
  dragging: boolean
  onArchive?: () => void
}) {
  const member = memberById(task.assigneeId)
  const done = status === 'done'

  return (
    <div
      draggable
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = 'move'
        onDragStart()
      }}
      onClick={onOpen}
      className={cn(
        'group cursor-grab rounded-[13px] border border-line/80 bg-surface p-3 transition-all duration-150',
        'hover:-translate-y-[1px] hover:border-line hover:bg-raised hover:shadow-[0_14px_28px_-20px_rgba(40,24,12,.35)]',
        'active:cursor-grabbing',
        dragging && 'opacity-40',
        done && 'opacity-70 hover:opacity-100',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <ProjectChip project={project} />
        <div className="flex items-center gap-1.5">
          {task.blocked && <AlertCircle className="h-3 w-3 text-rose" strokeWidth={2} />}
          <PriorityBadge priority={task.priority} />
        </div>
      </div>

      <p className={cn('mt-2 text-[12.5px] leading-[1.45]', done ? 'text-muted' : 'text-ink/90')}>
        {task.seq != null && <span className="mr-1 font-mono text-[10.5px] text-faint">#{task.seq}</span>}
        {task.title}
      </p>
      <TaskImageGrid images={task.images} compact />

      {!done && task.progress > 0 && (
        <div className="mt-2.5 flex items-center gap-2">
          <MiniBar ratio={task.progress / 100} tone={project?.tint ?? 'var(--color-copper)'} />
          <span className="num w-[26px] shrink-0 text-right text-[9.5px] text-faint">{task.progress}%</span>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Avatar member={member} size={19} />
          <span className="font-mono text-[10px] text-faint">{fmtDate(task.due)}</span>
        </div>
        {done && onArchive ? (
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onArchive()
            }}
            className="focus-ring rounded-full border border-mint/30 px-2 py-[1px] text-[10px] text-mint hover:bg-mint/10"
          >
            归档
          </button>
        ) : done ? (
          <span className="font-mono text-[9px] tracking-wide text-mint/80">DONE</span>
        ) : (
          task.tags[0] && (
            <span className="rounded border border-line/70 px-1.5 py-[1px] text-[9.5px] text-faint">{task.tags[0]}</span>
          )
        )}
      </div>
    </div>
  )
}
