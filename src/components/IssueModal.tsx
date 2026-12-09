import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ImagePlus, X } from 'lucide-react'
import type { Priority, TaskImage } from '../data/types'
import { api } from '../lib/api'

const TYPES = [
  { id: 'feature', label: '新需求' },
  { id: 'bug', label: 'Bug' },
  { id: 'test', label: '自测' },
  { id: 'optimize', label: '优化' },
] as const

const PRIORITIES: { id: string; label: string; priority: Priority }[] = [
  { id: 'low', label: '低', priority: 'P2' },
  { id: 'mid', label: '中', priority: 'P1' },
  { id: 'high', label: '高', priority: 'P0' },
]

const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']
const MAX_IMAGES = 6
const MAX_BYTES = 8 * 1024 * 1024

export interface IssueDraft {
  title: string
  seq: number | null
  typeLabel: string
  priority: Priority
  description: string
  images: TaskImage[]
}

export function IssueModal({
  takenSeqs,
  onClose,
  onSubmit,
}: {
  takenSeqs: number[]
  onClose: () => void
  onSubmit: (draft: IssueDraft) => void
}) {
  const [title, setTitle] = useState('')
  const [seqText, setSeqText] = useState('')
  const [typeId, setTypeId] = useState<(typeof TYPES)[number]['id']>('feature')
  const [priorityId, setPriorityId] = useState('mid')
  const [description, setDescription] = useState('')
  const [images, setImages] = useState<TaskImage[]>([])
  const [uploading, setUploading] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const pending = useRef(0)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const submit = () => {
    const nextTitle = title.trim()
    if (!nextTitle) {
      setError('标题不能为空')
      return
    }
    let seq: number | null = null
    if (seqText.trim() !== '') {
      if (!/^\d+$/.test(seqText.trim())) {
        setError('序号必须是正整数')
        return
      }
      seq = Number(seqText.trim())
      if (seq < 1) {
        setError('序号必须是正整数')
        return
      }
      if (takenSeqs.includes(seq)) {
        setError(`序号 ${seq} 已被占用`)
        return
      }
    }
    if (uploading > 0) {
      setError('图片还在上传')
      return
    }
    const typeLabel = TYPES.find((item) => item.id === typeId)?.label ?? '新需求'
    const priority = PRIORITIES.find((item) => item.id === priorityId)?.priority ?? 'P1'
    onSubmit({ title: nextTitle, seq, typeLabel, priority, description: description.trim(), images })
  }

  const addFiles = async (list: File[]) => {
    const accepted: File[] = []
    for (const file of list) {
      if (!IMAGE_TYPES.includes(file.type)) {
        setError('只支持 png、jpg、gif、webp')
        continue
      }
      if (file.size > MAX_BYTES) {
        setError('单张图片不能超过 8MB')
        continue
      }
      accepted.push(file)
    }
    const room = MAX_IMAGES - images.length - pending.current
    const batch = accepted.slice(0, Math.max(0, room))
    if (!batch.length) {
      if (accepted.length) setError(`最多 ${MAX_IMAGES} 张图片`)
      return
    }
    if (accepted.length === batch.length) setError(null)
    else setError(`最多 ${MAX_IMAGES} 张图片`)
    pending.current += batch.length
    setUploading(pending.current)
    await Promise.all(
      batch.map(async (file) => {
        try {
          const image = await api.uploadImage(file)
          setImages((current) => (current.length >= MAX_IMAGES || current.some((item) => item.id === image.id) ? current : [...current, image]))
        } catch (uploadError) {
          setError(uploadError instanceof Error ? uploadError.message : '图片上传失败')
        } finally {
          pending.current -= 1
          setUploading(pending.current)
        }
      }),
    )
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
        aria-labelledby="issue-dialog-title"
        className="fixed left-1/2 top-1/2 z-[61] flex max-h-[min(92vh,760px)] w-[min(94vw,480px)] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_40px_120px_-40px_rgba(0,0,0,.45)]"
        onPaste={(event) => {
          const files = [...event.clipboardData.files].filter((file) => file.type.startsWith('image/'))
          if (!files.length) return
          event.preventDefault()
          void addFiles(files)
        }}
        onDragOver={(event) => {
          if ([...event.dataTransfer.types].includes('Files')) event.preventDefault()
        }}
        onDrop={(event) => {
          event.preventDefault()
          void addFiles([...event.dataTransfer.files])
        }}
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 8 }}
      >
        <div className="flex items-center justify-between border-b border-line/70 px-5 py-4">
          <div>
            <h2 id="issue-dialog-title" className="text-[15px] font-medium text-ink">
              新建问题
            </h2>
            <p className="mt-0.5 text-[11.5px] text-faint">保存后进入「待处理」，序号越小越靠前</p>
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

        <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto px-5 py-4">
          <Field label="标题 *">
            <input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={120}
              placeholder="一句话说明问题"
              className={inputClass}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="序号">
              <input
                value={seqText}
                onChange={(event) => setSeqText(event.target.value)}
                inputMode="numeric"
                placeholder="留空则自动编号"
                className={inputClass}
              />
            </Field>
            <Field label="类型">
              <select value={typeId} onChange={(event) => setTypeId(event.target.value as typeof typeId)} className={inputClass}>
                {TYPES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="优先级">
            <select value={priorityId} onChange={(event) => setPriorityId(event.target.value)} className={inputClass}>
              {PRIORITIES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="描述">
            <textarea
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
              maxLength={2000}
              placeholder="问题的详细描述、复现步骤等"
              className="w-full resize-none rounded-[9px] border border-line/80 bg-raised px-2.5 py-2 text-[12.5px] text-ink outline-none"
            />
          </Field>
          <div>
            <div className="flex items-center justify-between">
              <span className="eyebrow">图片</span>
              <span className="text-[11px] text-faint">
                {images.length}/{MAX_IMAGES} · 可粘贴截图
              </span>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept={IMAGE_TYPES.join(',')}
              multiple
              className="sr-only"
              onChange={(event) => {
                void addFiles([...(event.target.files ?? [])])
                event.target.value = ''
              }}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={images.length + uploading >= MAX_IMAGES}
              className="focus-ring mt-1.5 flex h-9 w-full items-center justify-center gap-1.5 rounded-[9px] border border-dashed border-line text-[12.5px] text-muted hover:border-copper/50 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              上传图片
            </button>
            {(images.length > 0 || uploading > 0) && (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {images.map((image) => (
                  <div key={image.id} className="relative overflow-hidden rounded-[8px] border border-line/80">
                    <img src={image.url} alt={image.name} className="h-16 w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`移除${image.name}`}
                      onClick={() => setImages((current) => current.filter((item) => item.id !== image.id))}
                      className="focus-ring absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/55 text-white"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                ))}
                {uploading > 0 && (
                  <div className="grid h-16 place-items-center rounded-[8px] border border-dashed border-line text-[11px] text-faint">
                    上传中…
                  </div>
                )}
              </div>
            )}
          </div>
          {error && <p className="text-[12px] text-rose">{error}</p>}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-line/70 px-5 py-3.5">
          <button type="button" onClick={onClose} className="focus-ring h-9 rounded-full px-3 text-[12.5px] text-muted hover:text-ink">
            取消
          </button>
          <button
            type="button"
            onClick={submit}
            disabled={uploading > 0}
            className="focus-ring h-9 rounded-full bg-copper px-4 text-[12.5px] font-medium text-on-copper disabled:cursor-not-allowed disabled:opacity-40"
          >
            {uploading > 0 ? '上传中…' : '保存'}
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

const inputClass = 'h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 text-[12.5px] text-ink outline-none'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="eyebrow">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  )
}
