import { AlertCircle } from 'lucide-react'
import type { Project, Status, Task } from '../data/types'
import { fmtDate, memberById } from '../data/derive'
import { Avatar, MiniBar, PriorityBadge, ProjectChip } from './ui'
import { cn } from '../lib/utils'

export function TaskCard({
  task,
  project,
  status,
  onOpen,
  onDragStart,
  dragging,
}: {
  task: Task
  project?: Project
  status: Status
  onOpen: () => void
  onDragStart: () => void
  dragging: boolean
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
        'group cursor-grab rounded-[13px] border border-line/80 bg-[#131110] p-3 transition-all duration-150',
        'hover:-translate-y-[1px] hover:border-line hover:bg-[#171513] hover:shadow-[0_14px_28px_-20px_rgba(0,0,0,.9)]',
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
        {task.title}
      </p>

      {!done && task.progress > 0 && (
        <div className="mt-2.5 flex items-center gap-2">
          <MiniBar ratio={task.progress / 100} tone={project?.tint ?? '#ff7a45'} />
          <span className="num w-[26px] shrink-0 text-right text-[9.5px] text-faint">{task.progress}%</span>
        </div>
      )}

      <div className="mt-2.5 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Avatar member={member} size={19} />
          <span className="font-mono text-[10px] text-faint">{fmtDate(task.due)}</span>
        </div>
        {done ? (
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
