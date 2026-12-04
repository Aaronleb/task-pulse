import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Loader2, X } from 'lucide-react'
import type { IssueDetail } from '../lib/api'
import { STATUS_COLOR, STATUS_LABEL, TYPE_COLOR, TYPE_LABEL } from '../lib/issue-meta'
import { cn } from '../lib/utils'

export function IssueDrawer({
  detail,
  loading,
  onClose,
}: {
  detail: IssueDetail | null
  loading: boolean
  onClose: () => void
}) {
  const open = Boolean(detail) || loading

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  return (
    <AnimatePresence>
      {open && (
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
            className="fixed right-0 top-0 z-50 flex h-full w-full max-w-[460px] flex-col border-l border-line bg-[#0e0d0b]"
            initial={{ x: 460 }}
            animate={{ x: 0 }}
            exit={{ x: 460 }}
            transition={{ type: 'spring', stiffness: 320, damping: 34 }}
          >
            <div className="flex items-center justify-between border-b border-line/70 px-6 py-4">
              <div className="flex items-center gap-2">
                {detail && (
                  <>
                    <span className="font-mono text-[10px] text-faint">#{detail.seq}</span>
                    <span
                      className="rounded-[5px] px-1.5 py-[2px] text-[10px]"
                      style={{ color: STATUS_COLOR[detail.status], background: `${STATUS_COLOR[detail.status]}14` }}
                    >
                      {STATUS_LABEL[detail.status]}
                    </span>
                    <span className="flex items-center gap-1 text-[10px] text-faint">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: TYPE_COLOR[detail.itype] }} />
                      {TYPE_LABEL[detail.itype]}
                    </span>
                  </>
                )}
              </div>
              <button
                onClick={onClose}
                aria-label="关闭"
                className="focus-ring grid h-7 w-7 place-items-center rounded-full text-faint transition-colors hover:bg-white/[0.06] hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5">
              {loading || !detail ? (
                <div className="flex items-center gap-2 text-[12px] text-faint">
                  <Loader2 className="h-3.5 w-3.5 animate-spin" /> 读取中…
                </div>
              ) : (
                <>
                  <h2 className="text-[17px] font-medium leading-snug tracking-[-0.015em] text-ink">{detail.title}</h2>
                  <div className="mt-2 flex gap-4 font-mono text-[10px] text-faint">
                    <span>创建 {detail.created_at.slice(0, 16)}</span>
                    <span>更新 {detail.updated_at.slice(0, 16)}</span>
                  </div>

                  {detail.description && <Block title="问题描述" text={detail.description} />}
                  {detail.solution && <Block title="解决方案" text={detail.solution} tone="mint" />}

                  {detail.attachments.length > 0 && (
                    <div className="mt-5">
                      <div className="eyebrow mb-2">截图 · {detail.attachments.length}</div>
                      <div className="grid grid-cols-3 gap-2">
                        {detail.attachments.map((a) => (
                          <a
                            key={a.id}
                            href={`${detail.remote}/uploads/${a.filepath}`}
                            target="_blank"
                            rel="noreferrer"
                            className="overflow-hidden rounded-[8px] border border-line/70 transition-colors hover:border-copper/40"
                          >
                            <img
                              src={`${detail.remote}/uploads/${a.filepath}`}
                              alt={a.filename ?? ''}
                              loading="lazy"
                              className="h-[74px] w-full object-cover"
                            />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="mt-5">
                    <div className="eyebrow mb-2">评论 · {detail.comments.length}</div>
                    <div className="space-y-2.5">
                      {detail.comments.map((c) => (
                        <div key={c.id} className="rounded-[10px] border border-line/60 bg-white/[0.018] p-3">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] text-ink/80">{c.author || '匿名'}</span>
                            <span className="font-mono text-[9.5px] text-faint">{c.created_at.slice(0, 16)}</span>
                          </div>
                          <p className="mt-1.5 whitespace-pre-wrap text-[11.5px] leading-relaxed text-muted">
                            {c.content}
                          </p>
                        </div>
                      ))}
                      {!detail.comments.length && <p className="text-[11.5px] text-faint">还没有评论</p>}
                    </div>
                  </div>

                  <a
                    href={`${detail.remote}`}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-6 inline-flex h-8 items-center rounded-full border border-line px-3.5 text-[11.5px] text-muted transition-colors hover:text-ink"
                  >
                    在原看板中打开
                  </a>
                </>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

function Block({ title, text, tone }: { title: string; text: string; tone?: 'mint' }) {
  return (
    <div className="mt-5">
      <div className="eyebrow mb-2">{title}</div>
      <div
        className={cn(
          'max-h-[260px] overflow-y-auto whitespace-pre-wrap rounded-[10px] border p-3 text-[11.5px] leading-[1.75]',
          tone === 'mint' ? 'border-mint/20 bg-mint/[0.04] text-muted' : 'border-line/60 bg-white/[0.018] text-muted',
        )}
      >
        {text}
      </div>
    </div>
  )
}
