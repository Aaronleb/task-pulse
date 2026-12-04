import { useMemo, useState } from 'react'
import { Check, Copy, Download, FileText } from 'lucide-react'
import { reportMarkdown, risks, teamLoad, weekStats } from '../data/derive'
import type { Task } from '../data/types'
import { cn } from '../lib/utils'

const SECTIONS = [
  { title: '本周概览', desc: '交付数、在办、交付率' },
  { title: '本周完成', desc: '按项目归集的交付清单' },
  { title: '进行中', desc: '进度与截止时间' },
  { title: '风险与阻塞', desc: '需本周内解决' },
  { title: '下周计划', desc: '未来 7 天排期' },
  { title: '人力投入', desc: '人日与超载情况' },
]

export function Report({ weekIdx, tasks }: { weekIdx: number; tasks: Task[] }) {
  const [tab, setTab] = useState<'preview' | 'source'>('preview')
  const [copied, setCopied] = useState(false)
  const md = useMemo(() => reportMarkdown(weekIdx, tasks), [weekIdx, tasks])
  const stats = weekStats(weekIdx, tasks)
  const riskCount = risks(weekIdx, tasks).length
  const overload = teamLoad(weekIdx, tasks).filter((l) => l.ratio > 1).length

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(md)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      /* clipboard unavailable */
    }
  }

  const download = () => {
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `产品研发组-第${weekIdx}周周报.md`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="grid grid-cols-1 gap-4 px-8 py-7 xl:grid-cols-[336px_1fr]">
      <div className="space-y-4 xl:sticky xl:top-[90px] xl:self-start">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <span className="eyebrow">本周快照</span>
            <span className="num text-[10.5px] text-faint">W{weekIdx}</span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-4">
            <Snap label="交付" value={stats.done.length} suffix="项" />
            <Snap label="在办" value={stats.open.length} suffix="项" />
            <Snap label="交付率" value={stats.rate} suffix="%" tone="#ff9a6c" />
            <Snap label="风险" value={riskCount} suffix="项" tone={riskCount ? '#ff5e78' : '#62d3a0'} />
          </div>
          <div className="mt-4 border-t border-line/60 pt-3 text-[11px] leading-relaxed text-faint">
            {overload > 0 ? `${overload} 名成员本周负载超过 100%，建议在周会调整排期。` : '本周人力负载均衡，无超载成员。'}
          </div>
        </section>

        <section className="card p-5">
          <div className="eyebrow">周报结构</div>
          <div className="mt-3 space-y-2.5">
            {SECTIONS.map((s) => (
              <div key={s.title} className="flex items-start gap-2.5">
                <span className="mt-[1px] grid h-4 w-4 shrink-0 place-items-center rounded-full bg-mint/12">
                  <Check className="h-2.5 w-2.5 text-mint" strokeWidth={3.5} />
                </span>
                <div className="leading-tight">
                  <div className="text-[11.5px] text-ink/85">{s.title}</div>
                  <div className="mt-0.5 text-[10px] text-faint">{s.desc}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <div className="eyebrow">导出</div>
          <button
            onClick={copy}
            className="focus-ring mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-copper text-[12.5px] font-medium text-[#1a0c06] transition-all hover:brightness-110"
          >
            {copied ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制到剪贴板' : '复制 Markdown'}
          </button>
          <button
            onClick={download}
            className="focus-ring mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-line text-[12.5px] text-muted transition-colors hover:border-line hover:text-ink"
          >
            <Download className="h-3.5 w-3.5" />
            下载 .md 文件
          </button>
          <p className="mt-2.5 text-center text-[10px] text-faint">内容随任务状态实时更新</p>
        </section>
      </div>

      <section className="card flex min-h-[620px] flex-col overflow-hidden">
        <div className="flex items-center justify-between gap-3 border-b border-line/70 px-6 py-3.5">
          <div className="flex items-center gap-2">
            <FileText className="h-3.5 w-3.5 text-copper" />
            <span className="text-[12.5px] text-ink">产品研发组 · 第 {weekIdx} 周周报</span>
            <span className="rounded-full border border-line/70 px-1.5 py-[1px] font-mono text-[9px] text-faint">
              auto
            </span>
          </div>
          <div className="flex items-center gap-1 rounded-full border border-line/80 bg-white/[0.022] p-0.5">
            {(['preview', 'source'] as const).map((key) => (
              <button
                key={key}
                onClick={() => setTab(key)}
                className={cn(
                  'focus-ring rounded-full px-3 py-1 text-[11px] transition-colors',
                  tab === key ? 'bg-white/[0.07] text-ink' : 'text-faint hover:text-muted',
                )}
              >
                {key === 'preview' ? '预览' : 'Markdown'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-8 py-6">
          {tab === 'preview' ? (
            <MarkdownPreview md={md} />
          ) : (
            <pre className="whitespace-pre-wrap font-mono text-[11.5px] leading-[1.85] text-muted">{md}</pre>
          )}
        </div>
      </section>
    </div>
  )
}

function Snap({
  label,
  value,
  suffix,
  tone = '#f2ede6',
}: {
  label: string
  value: number
  suffix: string
  tone?: string
}) {
  return (
    <div>
      <div className="text-[10.5px] text-faint">{label}</div>
      <div className="mt-1 flex items-baseline gap-1">
        <span className="num text-[22px] font-medium leading-none" style={{ color: tone }}>
          {value}
        </span>
        <span className="text-[10px] text-faint">{suffix}</span>
      </div>
    </div>
  )
}

function inline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g)
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-medium text-ink">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  )
}

function MarkdownPreview({ md }: { md: string }) {
  const lines = md.split('\n')
  return (
    <div>
      {lines.map((line, i) => {
        if (!line.trim()) {
          return <div key={i} className="h-1.5" />
        }
        if (line.startsWith('# ')) {
          return (
            <h1 key={i} className="text-[23px] font-medium tracking-[-0.025em] text-ink">
              {line.slice(2)}
            </h1>
          )
        }
        if (line.startsWith('**周期**')) {
          return (
            <p key={i} className="mt-2 border-b border-line/60 pb-4 font-mono text-[10.5px] tracking-wide text-faint">
              {line.replace(/\*\*/g, '')}
            </p>
          )
        }
        if (line.startsWith('## ')) {
          return (
            <h2 key={i} className="mb-2 mt-6 flex items-center gap-2 text-[13.5px] font-medium text-ink">
              <span className="h-3 w-[2px] rounded-full bg-copper" />
              {line.slice(3)}
            </h2>
          )
        }
        if (line.startsWith('- ')) {
          return (
            <div key={i} className="flex gap-2.5 py-[3px] pl-0.5">
              <span className="mt-[9px] h-[3px] w-[3px] shrink-0 rounded-full bg-copper/70" />
              <span className="text-[12.5px] leading-[1.7] text-muted">{inline(line.slice(2))}</span>
            </div>
          )
        }
        if (line.startsWith('> ')) {
          return (
            <p key={i} className="mt-6 font-mono text-[10px] tracking-wide text-faint/70">
              {line.slice(2)}
            </p>
          )
        }
        return (
          <p key={i} className="text-[12.5px] leading-[1.7] text-muted">
            {inline(line)}
          </p>
        )
      })}
    </div>
  )
}
