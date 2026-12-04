import { useMemo, useState } from 'react'
import { Check, Copy, Download, FileText, Loader2, Send, Settings2 } from 'lucide-react'
import { reportMarkdown, risks, teamLoad, weekStats } from '../data/derive'
import type { Task } from '../data/types'
import { api, WEEKDAYS, type Delivery, type IssueSummary, type PublicSettings } from '../lib/api'
import { cn } from '../lib/utils'

export function Report({
  weekIdx,
  tasks,
  settings,
  deliveries,
  online,
  issueSummary,
  sourceKey,
  onSent,
  onOpenSettings,
}: {
  weekIdx: number
  tasks: Task[]
  settings: PublicSettings | null
  deliveries: Delivery[]
  online: boolean
  issueSummary: IssueSummary | null
  sourceKey: string
  onSent: (delivery: Delivery) => void
  onOpenSettings: () => void
}) {
  const [tab, setTab] = useState<'preview' | 'source'>('preview')
  const [copied, setCopied] = useState(false)
  const [sending, setSending] = useState<'webhook' | 'outbox' | null>(null)
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null)

  const md = useMemo(() => {
    const digest = issueSummary
      ? (() => {
          const point = issueSummary.weekly.find((w) => w.short === `W${weekIdx}`)
          return {
            created: point?.created ?? 0,
            closed: point?.closed ?? 0,
            touched: point?.touched ?? 0,
            pending: issueSummary.byStatus.torelease ?? 0,
            regressed: issueSummary.byStatus.regressed ?? 0,
            open: issueSummary.open,
            total: issueSummary.total,
          }
        })()
      : undefined
    return reportMarkdown(weekIdx, tasks, digest)
  }, [weekIdx, tasks, issueSummary])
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

  const send = async (dryRun: boolean) => {
    setSending(dryRun ? 'outbox' : 'webhook')
    setResult(null)
    try {
      const response = await api.send({
        week: weekIdx,
        source: sourceKey,
        dryRun,
        triggeredBy: dryRun ? 'test' : 'manual',
      })
      setResult({ ok: response.ok, text: response.detail })
      onSent(response.delivery)
    } catch (error) {
      setResult({ ok: false, text: error instanceof Error ? error.message : '推送失败' })
    } finally {
      setSending(null)
    }
  }

  const schedule = settings?.schedule
  const scheduleText = !schedule
    ? '—'
    : schedule.enabled
      ? `每${WEEKDAYS[schedule.weekday]} ${`${schedule.hour}`.padStart(2, '0')}:${`${schedule.minute}`.padStart(2, '0')}`
      : '未开启'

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
          <div className="flex items-center justify-between">
            <span className="eyebrow">推送到群</span>
            <span className="flex items-center gap-1.5 font-mono text-[9.5px] text-faint">
              <span
                className={cn('h-1 w-1 rounded-full', online ? 'bg-mint' : 'bg-rose')}
              />
              {online ? (settings?.channel === 'generic' ? '通用 Webhook' : '飞书机器人') : '后端未连接'}
            </span>
          </div>

          <button
            onClick={() => send(false)}
            disabled={!online || sending !== null}
            className="focus-ring mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-full bg-copper text-[12.5px] font-medium text-[#1a0c06] transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending === 'webhook' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            发送到飞书
          </button>
          <button
            onClick={() => send(true)}
            disabled={!online || sending !== null}
            className="focus-ring mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-line text-[12.5px] text-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-40"
          >
            {sending === 'outbox' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <FileText className="h-3.5 w-3.5" />}
            试运行（落盘不发送）
          </button>

          {result && (
            <div
              className={cn(
                'mt-2.5 rounded-[9px] border px-2.5 py-2 text-[10.5px] leading-relaxed',
                result.ok
                  ? 'border-mint/25 bg-mint/[0.07] text-mint/85'
                  : 'border-rose/25 bg-rose/[0.07] text-rose/85',
              )}
            >
              {result.text}
            </div>
          )}

          <div className="mt-3.5 flex items-center justify-between border-t border-line/60 pt-3">
            <div className="text-[11px] text-faint">
              定时推送 · <span className="text-muted">{scheduleText}</span>
            </div>
            <button
              onClick={onOpenSettings}
              className="focus-ring flex items-center gap-1 rounded-full px-2 py-1 text-[11px] text-muted transition-colors hover:bg-white/[0.05] hover:text-ink"
            >
              <Settings2 className="h-3 w-3" />
              设置
            </button>
          </div>

          {deliveries.length > 0 && (
            <div className="mt-3 space-y-1 border-t border-line/60 pt-2.5">
              <div className="eyebrow !text-[8.5px]">最近发送</div>
              {deliveries.slice(0, 3).map((d) => (
                <div key={d.id} className="flex items-center gap-2 py-[3px] text-[10.5px]">
                  <span className={cn('h-1 w-1 shrink-0 rounded-full', d.ok ? 'bg-mint' : 'bg-rose')} />
                  <span className="font-mono text-faint">{fmtTime(d.at)}</span>
                  <span className="truncate text-muted">
                    {d.triggeredBy === 'schedule' ? '定时' : d.triggeredBy === 'test' ? '测试' : '手动'}
                    {d.mode === 'outbox' ? ' · 落盘' : ''}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card p-5">
          <div className="eyebrow">导出</div>
          <button
            onClick={copy}
            className="focus-ring mt-3 flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-line text-[12.5px] text-muted transition-colors hover:text-ink"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-mint" strokeWidth={3} /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? '已复制到剪贴板' : '复制 Markdown'}
          </button>
          <button
            onClick={download}
            className="focus-ring mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-full border border-line text-[12.5px] text-muted transition-colors hover:text-ink"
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

function fmtTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('zh-CN', { hour12: false, hour: '2-digit', minute: '2-digit' })
  } catch {
    return '--:--'
  }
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
        if (!line.trim()) return <div key={i} className="h-1.5" />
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
