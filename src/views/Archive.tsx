import { Archive } from 'lucide-react'
import type { Project, Task } from '../data/types'
import { PriorityBadge, ProjectChip } from '../components/ui'

export function ArchiveView({
  tasks,
  project,
  onSelect,
  onRestore,
  onOpenBoard,
}: {
  tasks: Task[]
  project: Project
  onSelect: (id: string) => void
  onRestore: (id: string) => void
  onOpenBoard: () => void
}) {
  const archived = tasks
    .filter((task) => task.archived)
    .sort((a, b) => (a.seq ?? Number.MAX_SAFE_INTEGER) - (b.seq ?? Number.MAX_SAFE_INTEGER))

  return (
    <div className="px-8 py-6">
      <div className="mb-4 flex items-center gap-2">
        <span className="flex items-center gap-1.5 rounded-full border border-line/80 bg-veil/[0.03] px-3 py-[5px] text-[11.5px] text-ink">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: project.tint }} />
          {project.name}
        </span>
        <span className="font-mono text-[10.5px] text-faint">{archived.length} 个已归档</span>
        <button
          type="button"
          onClick={onOpenBoard}
          className="focus-ring ml-auto h-7 rounded-full border border-line px-3 text-[11.5px] text-muted hover:text-ink"
        >
          返回看板
        </button>
      </div>

      {!archived.length ? (
        <div className="grid min-h-[280px] place-items-center rounded-[16px] border border-dashed border-line/70">
          <div className="max-w-xs text-center">
            <Archive className="mx-auto h-5 w-5 text-faint" strokeWidth={1.6} />
            <p className="mt-3 text-[13px] text-ink">还没有归档</p>
            <p className="mt-1 text-[12px] leading-relaxed text-faint">已发布的问题可以在看板上点「归档」，收进这里。</p>
            <button
              type="button"
              onClick={onOpenBoard}
              className="focus-ring mt-5 h-9 rounded-full bg-copper px-4 text-[12.5px] font-medium text-on-copper"
            >
              返回看板
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {archived.map((task) => (
            <div
              key={task.id}
              className="flex items-center gap-3 rounded-[14px] border border-line/80 bg-surface px-3.5 py-3"
            >
              <button type="button" onClick={() => onSelect(task.id)} className="focus-ring min-w-0 flex-1 text-left">
                <div className="flex items-center gap-2">
                  <ProjectChip project={project} />
                  <PriorityBadge priority={task.priority} />
                  {task.tags[0] && <span className="text-[10px] text-faint">{task.tags[0]}</span>}
                </div>
                <p className="mt-1.5 truncate text-[13px] text-ink/90">
                  {task.seq != null && <span className="mr-1 font-mono text-[10.5px] text-faint">#{task.seq}</span>}
                  {task.title}
                </p>
              </button>
              <button
                type="button"
                onClick={() => onRestore(task.id)}
                className="focus-ring shrink-0 rounded-full border border-line px-3 py-1.5 text-[11.5px] text-muted hover:text-ink"
              >
                还原
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
