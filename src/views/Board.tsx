import { useEffect, useState } from 'react'
import { MessageSquare } from 'lucide-react'
import type { Status, Task } from '../data/types'
import { boardColumns, memberById, projectById } from '../data/derive'
import { CURRENT_WEEK, projects } from '../data/mock'
import { TaskCard } from '../components/TaskCard'
import { IssueDrawer } from '../components/IssueDrawer'
import { SourceTabs } from '../components/SourceTabs'
import { STATUS_META, StatusDot } from '../components/ui'
import { ISSUE_COLUMNS, STATUS_COLOR, STATUS_LABEL, TYPE_COLOR, TYPE_LABEL } from '../lib/issue-meta'
import { api, type Issue, type IssueDetail, type IssueSummary, type SourceMeta } from '../lib/api'
import { cn } from '../lib/utils'

type Mode = 'issues' | 'tasks'

export function Board({
  weekIdx,
  tasks,
  query,
  sources,
  sourceKey,
  issueData,
  issueLoading,
  onSourceChange,
  onSelect,
  onStatus,
}: {
  weekIdx: number
  tasks: Task[]
  query: string
  sources: SourceMeta[]
  sourceKey: string
  issueData: { issues: Issue[]; summary: IssueSummary } | null
  issueLoading: boolean
  onSourceChange: (key: string) => void
  onSelect: (id: string) => void
  onStatus: (id: string, status: Status) => void
}) {
  const [mode, setMode] = useState<Mode>('issues')
  const [dragging, setDragging] = useState<string | null>(null)
  const [hoverCol, setHoverCol] = useState<Status | null>(null)
  const [projectFilter, setProjectFilter] = useState('all')
  const [detail, setDetail] = useState<IssueDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const readOnly = weekIdx !== CURRENT_WEEK
  const q = query.trim().toLowerCase()

  useEffect(() => {
    setDetail(null)
  }, [sourceKey])

  const openDetail = async (seq: number) => {
    setDetailLoading(true)
    setDetail(null)
    try {
      setDetail(await api.issueDetail(seq, sourceKey))
    } catch {
      /* 静默失败，列表仍可用 */
    } finally {
      setDetailLoading(false)
    }
  }

  const columns = boardColumns(weekIdx, tasks).map((col) => ({
    ...col,
    tasks: col.tasks.filter((t) => {
      const byProject = projectFilter === 'all' || t.projectId === projectFilter
      const byQuery =
        !q ||
        t.title.toLowerCase().includes(q) ||
        (memberById(t.assigneeId)?.name ?? '').toLowerCase().includes(q)
      return byProject && byQuery
    }),
  }))

  const issues = (issueData?.issues ?? []).filter(
    (issue) => !q || issue.title.toLowerCase().includes(q) || String(issue.seq).includes(q),
  )

  const total = mode === 'tasks' ? columns.reduce((sum, c) => sum + c.tasks.length, 0) : issues.length

  return (
    <div className="px-8 py-6">
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border border-line/80 bg-white/[0.022] p-0.5">
          {(
            [
              { key: 'issues', label: '线上问题' },
              { key: 'tasks', label: '示例任务' },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              onClick={() => setMode(item.key)}
              className={cn(
                'focus-ring rounded-full px-3 py-1 text-[11.5px] transition-colors',
                mode === item.key ? 'bg-white/[0.07] text-ink' : 'text-faint hover:text-muted',
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {mode === 'issues' ? (
          <>
            <SourceTabs sources={sources} value={sourceKey} onChange={onSourceChange} />
            <span className="flex items-center gap-1.5 rounded-full border border-line/60 px-2 py-[3px] font-mono text-[9px] text-faint">
              <span className="h-1 w-1 rounded-full bg-mint" />
              只读
            </span>
          </>
        ) : (
          <>
            <FilterChip active={projectFilter === 'all'} onClick={() => setProjectFilter('all')}>
              全部项目
            </FilterChip>
            {projects.map((p) => (
              <FilterChip key={p.id} active={projectFilter === p.id} onClick={() => setProjectFilter(p.id)} tint={p.tint}>
                {p.name}
              </FilterChip>
            ))}
          </>
        )}

        <span className="ml-auto flex items-center gap-2 font-mono text-[10.5px] text-faint">
          {mode === 'tasks' && readOnly && (
            <span className="rounded-full border border-sand/25 bg-sand/[0.07] px-2 py-[2px] text-sand/80">
              历史快照 · 只读
            </span>
          )}
          {issueLoading && mode === 'issues' ? '读取中…' : `${total} 个${mode === 'issues' ? '问题' : '任务'}`}
        </span>
      </div>

      {mode === 'issues' ? (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-5">
          {ISSUE_COLUMNS.map((col) => {
            const items = issues
              .filter((issue) => col.statuses.includes(issue.status))
              .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
            return (
              <section
                key={col.key}
                className="flex min-h-[240px] flex-col rounded-[16px] border border-line/45 bg-white/[0.012] p-2.5"
              >
                <header className="flex items-center gap-2 px-1.5 pb-2.5 pt-1">
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: col.color }} />
                  <span className="text-[12.5px] text-ink">{col.title}</span>
                  <span className="num rounded-full bg-white/[0.05] px-1.5 text-[10px] text-muted">{items.length}</span>
                  <span className="ml-auto text-[9.5px] text-faint/80">{col.hint}</span>
                </header>

                <div className="max-h-[560px] flex-1 space-y-2 overflow-y-auto pr-0.5">
                  {items.map((issue) => (
                    <button
                      key={issue.id}
                      onClick={() => openDetail(issue.seq)}
                      className="group w-full rounded-[12px] border border-line/80 bg-[#131110] p-2.5 text-left transition-all duration-150 hover:-translate-y-[1px] hover:border-line hover:bg-[#171513]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[9.5px] text-faint">#{issue.seq}</span>
                        <span className="flex items-center gap-1.5 text-[9.5px] text-faint">
                          {issue.priority === 'high' && (
                            <span className="rounded-[3px] bg-rose/12 px-1 font-mono text-[8.5px] text-rose">高</span>
                          )}
                          <span className="flex items-center gap-1">
                            <span className="h-1 w-1 rounded-full" style={{ background: TYPE_COLOR[issue.itype] }} />
                            {TYPE_LABEL[issue.itype]}
                          </span>
                        </span>
                      </div>
                      <p className="mt-1.5 line-clamp-2 text-[12px] leading-[1.45] text-ink/90 group-hover:text-ink">
                        {issue.title}
                      </p>
                      <div className="mt-2 flex items-center justify-between">
                        <span
                          className="rounded-[4px] px-1.5 py-[1px] text-[9px]"
                          style={{ color: STATUS_COLOR[issue.status], background: `${STATUS_COLOR[issue.status]}14` }}
                        >
                          {STATUS_LABEL[issue.status]}
                        </span>
                        <span className="flex items-center gap-2 font-mono text-[9.5px] text-faint">
                          {issue.comment_count > 0 && (
                            <span className="flex items-center gap-0.5">
                              <MessageSquare className="h-2.5 w-2.5" />
                              {issue.comment_count}
                            </span>
                          )}
                          {issue.updated_at.slice(5, 10)}
                        </span>
                      </div>
                    </button>
                  ))}
                  {!items.length && (
                    <div className="grid h-[80px] place-items-center rounded-[12px] border border-dashed border-line/60">
                      <span className="text-[11px] text-faint">没有数据</span>
                    </div>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      ) : (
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
      )}

      <IssueDrawer detail={detail} loading={detailLoading} onClose={() => setDetail(null)} />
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
