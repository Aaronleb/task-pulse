import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AlertCircle, Check, MessageSquare, Send, X } from 'lucide-react'
import type { Project, Status, Task } from '../data/types'
import { fmtDate, memberById } from '../data/derive'
import { Avatar, PRIORITY_META, ProjectChip, STATUS_META, TaskImageGrid, taskImages } from './ui'
import { cn } from '../lib/utils'

const STATUS_ORDER: Status[] = ['todo', 'doing', 'review', 'done']

export function TaskDrawer({
  task,
  project,
  onClose,
  onStatus,
  onProgress,
  onComment,
  onArchive,
  readOnly,
}: {
  task: Task | null
  project?: Project
  onClose: () => void
  onStatus: (id: string, status: Status) => void
  onProgress: (id: string, value: number) => void
  onComment?: (id: string, content: string) => void
  onArchive?: (id: string, archived: boolean) => void
  readOnly?: boolean
}) {
  const [commentText, setCommentText] = useState('')

  useEffect(() => {
    setCommentText('')
  }, [task?.id])

  const submitComment = () => {
    if (!task || !onComment || readOnly) return
    const text = commentText.trim()
    if (!text) return
    onComment(task.id, text)
    setCommentText('')
  }

  const comments = task?.comments ?? []

  return (
    <AnimatePresence>
      {task && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <motion.aside
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[440px] flex-col border-l border-line bg-canvas"
            initial={{ x: 440 }}
            animate={{ x: 0 }}
            exit={{ x: 440 }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="flex items-center justify-between border-b border-line/70 px-6 py-4">
              <div className="flex items-center gap-2">
                <ProjectChip project={project} />
                <span
                  className="rounded-[5px] px-1.5 py-[2px] font-mono text-[9.5px] tracking-wider"
                  style={{
                    color: PRIORITY_META[task.priority].color,
                    background: PRIORITY_META[task.priority].bg,
                  }}
                >
                  {task.priority}
                </span>
                <span className="font-mono text-[10px] text-faint">{task.id}</span>
              </div>
              <button
                onClick={onClose}
                aria-label="关闭"
                className="focus-ring grid h-7 w-7 place-items-center rounded-full text-faint transition-colors hover:bg-veil/[0.06] hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              <h2 className="text-[19px] font-medium leading-snug tracking-[-0.02em] text-ink">{task.title}</h2>
              {task.tags.length > 0 && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {task.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-line/80 bg-veil/[0.02] px-2 py-[2px] text-[10.5px] text-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              )}

              {task.blocked && (
                <div className="mt-4 flex gap-2.5 rounded-[11px] border border-rose/25 bg-rose/[0.07] p-3">
                  <AlertCircle className="mt-[1px] h-3.5 w-3.5 shrink-0 text-rose" />
                  <div>
                    <div className="text-[11.5px] font-medium text-rose">阻塞中</div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-rose/75">{task.blocked}</p>
                  </div>
                </div>
              )}

              <div className="mt-6">
                <div className="eyebrow mb-2.5">状态</div>
                <div className="grid grid-cols-4 gap-1.5">
                  {STATUS_ORDER.map((s) => {
                    const active = task.status === s
                    const meta = STATUS_META[s]
                    return (
                      <button
                        key={s}
                        disabled={readOnly}
                        onClick={() => onStatus(task.id, s)}
                        className={cn(
                          'focus-ring flex flex-col items-center gap-1.5 rounded-[9px] border px-1 py-2.5 text-[11px] transition-all',
                          active ? 'text-ink' : 'border-line/70 text-muted hover:border-line hover:text-ink/80',
                          readOnly && 'cursor-not-allowed opacity-60',
                        )}
                        style={
                          active
                            ? { borderColor: `${meta.color}55`, background: `${meta.color}14` }
                            : undefined
                        }
                      >
                        <span className="h-1.5 w-1.5 rounded-full" style={{ background: meta.color }} />
                        {meta.label}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="mt-6">
                <div className="mb-2.5 flex items-baseline justify-between">
                  <span className="eyebrow">进度</span>
                  <span className="num text-[15px] text-ink">
                    {task.status === 'done' ? 100 : task.progress}
                    <span className="ml-0.5 text-[11px] text-faint">%</span>
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={task.status === 'done' ? 100 : task.progress}
                  disabled={readOnly || task.status === 'done'}
                  onChange={(e) => onProgress(task.id, Number(e.target.value))}
                  className="w-full disabled:opacity-40"
                  style={
                    {
                      '--pct': `${task.status === 'done' ? 100 : task.progress}%`,
                    } as React.CSSProperties
                  }
                />
                <div className="mt-1.5 flex justify-between font-mono text-[9px] text-faint">
                  <span>0</span>
                  <span>50</span>
                  <span>100</span>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3.5">
                <Meta label="负责人">
                  <span className="flex items-center gap-1.5">
                    <Avatar member={memberById(task.assigneeId)} size={19} />
                    <span className="text-[12px] text-ink/85">{memberById(task.assigneeId)?.name}</span>
                  </span>
                </Meta>
                <Meta label="评审人">
                  <span className="text-[12px] text-ink/85">{memberById(task.reviewer ?? '')?.name ?? '—'}</span>
                </Meta>
                <Meta label="预估">
                  <span className="num text-[12px] text-ink/85">{task.estimate} 人日</span>
                </Meta>
                <Meta label="已投入">
                  <span className="num text-[12px] text-ink/85">{task.spent} 人日</span>
                </Meta>
                <Meta label="截止">
                  <span className="num text-[12px] text-ink/85">{fmtDate(task.due)}</span>
                </Meta>
                <Meta label="进入周期">
                  <span className="num text-[12px] text-ink/85">
                    {task.doneWeek ? `W${task.doneWeek} 完成` : `W${task.createdWeek}`}
                  </span>
                </Meta>
              </div>

              <div className="mt-6 rounded-[11px] border border-line/70 bg-veil/[0.018] p-3">
                <div className="eyebrow mb-1.5">详情</div>
                {task.note ? (
                  <p className="whitespace-pre-wrap text-[12px] leading-relaxed text-ink/85">{task.note}</p>
                ) : (
                  <p className="text-[11.5px] text-faint">暂无详情描述</p>
                )}
                {taskImages(task.images).length > 0 && (
                  <>
                    <div className="eyebrow mb-1.5 mt-3">图片</div>
                    <TaskImageGrid images={task.images} />
                  </>
                )}
              </div>

              <div className="mt-6">
                <div className="mb-2.5 flex items-center justify-between">
                  <div className="eyebrow flex items-center gap-1.5">
                    <MessageSquare className="h-3 w-3" />
                    评论
                  </div>
                  <span className="font-mono text-[10px] text-faint">{comments.length}</span>
                </div>

                {comments.length > 0 ? (
                  <div className="space-y-2">
                    {comments.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-[10px] border border-line/70 bg-veil/[0.018] px-3 py-2.5"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-medium text-ink/90">{item.author}</span>
                          <span className="font-mono text-[10px] text-faint">{fmtCommentTime(item.createdAt)}</span>
                        </div>
                        <p className="mt-1 whitespace-pre-wrap text-[12px] leading-relaxed text-muted">
                          {item.content}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-[10px] border border-dashed border-line/70 px-3 py-3 text-center text-[11.5px] text-faint">
                    还没有评论
                  </p>
                )}

                {onComment && (
                  <div className="mt-3">
                    <textarea
                      value={commentText}
                      onChange={(event) => setCommentText(event.target.value)}
                      onKeyDown={(event) => {
                        if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                          event.preventDefault()
                          submitComment()
                        }
                      }}
                      disabled={readOnly}
                      rows={3}
                      maxLength={2000}
                      placeholder={readOnly ? '历史周期或已归档问题不可评论' : '添加评论…（⌘/Ctrl + Enter 发送）'}
                      className="w-full resize-none rounded-[10px] border border-line/80 bg-surface px-3 py-2 text-[12px] text-ink outline-none placeholder:text-faint focus:border-copper/60 disabled:cursor-not-allowed disabled:opacity-45"
                    />
                    <div className="mt-2 flex justify-end">
                      <button
                        type="button"
                        disabled={readOnly || !commentText.trim()}
                        onClick={submitComment}
                        className="focus-ring inline-flex h-8 items-center gap-1.5 rounded-full bg-copper px-3.5 text-[12px] font-medium text-on-copper transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Send className="h-3 w-3" />
                        发表评论
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-line/70 px-6 py-4">
              {task.archived ? (
                <button
                  onClick={() => onArchive?.(task.id, false)}
                  className="focus-ring flex h-9 flex-1 items-center justify-center rounded-full border border-line text-[12.5px] text-ink hover:bg-veil/[0.04]"
                >
                  还原到已发布
                </button>
              ) : task.status === 'done' ? (
                <button
                  onClick={() => onArchive?.(task.id, true)}
                  className="focus-ring flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-copper text-[12.5px] font-medium text-on-copper transition-all hover:brightness-110"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  移入已归档
                </button>
              ) : (
                <button
                  disabled={readOnly}
                  onClick={() => onStatus(task.id, 'done')}
                  className="focus-ring flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-copper text-[12.5px] font-medium text-on-copper transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={3} />
                  标记完成
                </button>
              )}
              <button
                onClick={onClose}
                className="focus-ring h-9 rounded-full border border-line px-4 text-[12.5px] text-muted transition-colors hover:border-line hover:text-ink"
              >
                关闭
              </button>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="eyebrow mb-1.5 !text-[9px]">{label}</div>
      {children}
    </div>
  )
}

function fmtCommentTime(iso: string) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}
