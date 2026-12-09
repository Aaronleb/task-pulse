import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X } from 'lucide-react'
import type { Project } from '../data/types'
import { makeClock, todayISO } from '../data/weeks'

const TINTS = [
  'var(--tint-p-mob)',
  'var(--tint-p-dash)',
  'var(--tint-p-pay)',
  'var(--tint-m5)',
  'var(--tint-m6)',
  'var(--tint-m1)',
]

export interface ProjectDraft {
  id?: string
  name: string
  code: string
  tint: string
  createdAt: string
  summary: string
}

export function ProjectModal({
  initial,
  projects,
  taskCount,
  onClose,
  onSubmit,
  onDelete,
}: {
  initial: Project | null
  projects: Project[]
  taskCount: number
  onClose: () => void
  onSubmit: (draft: ProjectDraft) => void
  onDelete?: () => void
}) {
  const [name, setName] = useState(initial?.name ?? '')
  const [code, setCode] = useState(initial?.code ?? '')
  const [summary, setSummary] = useState(initial?.summary ?? '')
  const [createdAt, setCreatedAt] = useState(initial?.createdAt ?? todayISO())
  const [tint, setTint] = useState(initial?.tint ?? TINTS[projects.length % TINTS.length])
  const [error, setError] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const clock = makeClock(createdAt || todayISO())
  const preview = clock.at(clock.current)

  const submit = () => {
    const nextName = name.trim()
    const nextCode = code.trim().toUpperCase()
    if (!nextName) {
      setError('请填写项目名称')
      return
    }
    if (!/^[A-Z0-9]{2,8}$/.test(nextCode)) {
      setError('代号用 2–8 位字母或数字')
      return
    }
    const duplicated = projects.some(
      (project) => project.id !== initial?.id && project.code.toUpperCase() === nextCode,
    )
    if (duplicated) {
      setError('代号已被其他项目使用')
      return
    }
    if (!createdAt || createdAt > todayISO()) {
      setError('起始日不能晚于今天')
      return
    }
    onSubmit({
      id: initial?.id,
      name: nextName,
      code: nextCode,
      tint,
      createdAt,
      summary: summary.trim(),
    })
  }

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[60] bg-black/55 backdrop-blur-[3px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        role="dialog"
        aria-labelledby="project-dialog-title"
        className="fixed left-1/2 top-1/2 z-[61] w-[min(94vw,480px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_40px_120px_-40px_rgba(0,0,0,.45)]"
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8 }}
      >
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
          <div>
            <h2 id="project-dialog-title" className="text-[15px] font-medium text-ink">
              {initial ? '编辑项目' : '新建项目'}
            </h2>
            <p className="mt-0.5 text-[11.5px] text-faint">
              第 1 周从起始日所在的那一周开始
              {initial ? '。改起始日会平移各周对应的日期，已记录的周次编号不变' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="focus-ring grid h-7 w-7 place-items-center rounded-full text-faint hover:bg-veil/[0.06] hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 px-5 py-4">
          <Field label="名称">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={40}
              placeholder="例如 移动端改版"
              className="h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 text-[12.5px] text-ink outline-none"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="代号">
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={8}
                placeholder="MOB"
                className="h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 font-mono text-[12.5px] uppercase text-ink outline-none"
              />
            </Field>
            <Field label="起始日">
              <input
                type="date"
                value={createdAt}
                max={todayISO()}
                onChange={(e) => setCreatedAt(e.target.value)}
                className="h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 text-[12.5px] text-ink outline-none"
              />
            </Field>
          </div>
          <Field label="简介">
            <textarea
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={200}
              rows={2}
              placeholder="这个项目在做什么"
              className="w-full resize-none rounded-[9px] border border-line/80 bg-raised px-2.5 py-2 text-[12.5px] text-ink outline-none"
            />
          </Field>
          <div>
            <span className="eyebrow">颜色</span>
            <div className="mt-2 flex gap-2">
              {TINTS.map((item) => (
                <button
                  key={item}
                  type="button"
                  aria-label="选择颜色"
                  onClick={() => setTint(item)}
                  className="grid h-7 w-7 place-items-center rounded-full border border-line/70"
                  style={{ boxShadow: tint === item ? '0 0 0 2px var(--color-copper)' : undefined }}
                >
                  <span className="h-3.5 w-3.5 rounded-full" style={{ background: item }} />
                </button>
              ))}
            </div>
          </div>
          <p className="rounded-[10px] border border-line/70 bg-veil/[0.03] px-3 py-2 text-[11.5px] text-muted">
            今天是这个项目的 <span className="text-ink">{preview.label}</span>
            <span className="font-mono text-faint"> · {preview.range}</span>
          </p>
          {error && <p className="text-[12px] text-rose">{error}</p>}
        </div>

        <div className="flex items-center gap-2 border-t border-line/70 px-5 py-3.5">
          {initial && onDelete && (
            confirmDelete ? (
              <button
                type="button"
                onClick={onDelete}
                className="focus-ring h-9 rounded-full bg-rose/15 px-3 text-[12px] text-rose"
              >
                确认删除{taskCount ? ` ${taskCount} 条任务` : ''}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="focus-ring h-9 rounded-full px-3 text-[12px] text-faint hover:text-rose"
              >
                删除项目
              </button>
            )
          )}
          <button
            type="button"
            onClick={onClose}
            className="focus-ring ml-auto h-9 rounded-full px-3 text-[12.5px] text-muted hover:text-ink"
          >
            取消
          </button>
          <button
            type="button"
            onClick={submit}
            className="focus-ring h-9 rounded-full bg-copper px-4 text-[12.5px] font-medium text-on-copper"
          >
            保存
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}
