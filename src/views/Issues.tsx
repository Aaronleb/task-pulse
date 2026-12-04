import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ExternalLink, Loader2, MessageSquare, RefreshCw, Search, X } from 'lucide-react'
import { api, type Issue, type IssueDetail, type IssueSummary, type SourceMeta } from '../lib/api'
import { cn } from '../lib/utils'

const STATUS_LABEL: Record<string, string> = {
  todo: '待处理',
  doing: '处理中',
  done: '开发完成',
  tested: '测试通过',
  torelease: '待发布',
  regressed: '已回归',
  closed: '已关闭',
  suspended: '已挂起',
}

const STATUS_COLOR: Record<string, string> = {
  todo: '#9a9288',
  doing: '#ff9a6c',
  done: '#86a9d6',
  tested: '#b7a4e8',
  torelease: '#e9d3ae',
  regressed: '#ff5e78',
  closed: '#5f7a6a',
  suspended: '#6b6459',
}

const TYPE_LABEL: Record<string, string> = {
  feature: '新功能',
  bug: '缺陷',
  test: '测试',
  optimize: '优化',
}

const TYPE_COLOR: Record<string, string> = {
  feature: '#86a9d6',
  bug: '#ff5e78',
  test: '#e9d3ae',
  optimize: '#62d3a0',
}

type Filter = 'all' | 'open' | 'torelease' | 'regressed' | 'closed'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '全部' },
  { key: 'open', label: '未关闭' },
  { key: 'torelease', label: '待发布' },
  { key: 'regressed', label: '已回归' },
  { key: 'closed', label: '已关闭' },
]

export function Issues({
  data,
  loading,
  error,
  sources,
  sourceKey,
  onSourceChange,
  onRefresh,
}: {
  data: { issues: Issue[]; summary: IssueSummary } | null
  loading: boolean
  error: string | null
  sources: SourceMeta[]
  sourceKey: string
  onSourceChange: (key: string) => void
  onRefresh: () => void
}) {
  const [filter, setFilter] = useState<Filter>('open')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [query, setQuery] = useState('')
  const [detail, setDetail] = useState<IssueDetail | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const issues = data?.issues ?? []
  const summary = data?.summary
  const source = sources.find((s) => s.key === sourceKey)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return issues
      .filter((issue) => {
        if (filter === 'open') return issue.status !== 'closed'
        if (filter !== 'all') return issue.status === filter
        return true
      })
      .filter((issue) => typeFilter === 'all' || issue.itype === typeFilter)
      .filter((issue) => !q || issue.title.toLowerCase().includes(q) || String(issue.seq).includes(q))
      .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  }, [issues, filter, typeFilter, query])

  const counts = summary?.byStatus ?? {}

  const openDetail = async (seq: number) => {
    setDetailLoading(true)
    setDetail(null)
    try {
      setDetail(await api.issueDetail(seq, sourceKey))
    } catch {
      /* 详情失败不阻断列表 */
    } finally {
      setDetailLoading(false)
    }
  }

  useEffect(() => {
    setDetail(null)
  }, [sourceKey])

  if (error) {
    return (
      <div className="px-8 py-10">
        <div className="card mx-auto max-w-[520px] p-6 text-center">
          <div className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-full bg-rose/10">
            <span className="h-1.5 w-1.5 rounded-full bg-rose" />
          </div>
          <h2 className="text-[14px] text-ink">连不上问题数据</h2>
          <p className="mt-1.5 text-[11.5px] leading-relaxed text-faint">{error}</p>
          <p className="mt-1 text-[11px] text-faint/70">
            本地快照可离线使用：<code className="font-mono">pnpm import:issues</code>
          </p>
          <button
            onClick={onRefresh}
            className="focus-ring mt-4 inline-flex h-8 items-center gap-1.5 rounded-full border border-line px-3.5 text-[12px] text-muted hover:text-ink"
          >
            <RefreshCw className="h-3.5 w-3.5" /> 重试
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4 px-8 py-7">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border border-line/80 bg-white/[0.022] p-0.5">
          {sources.map((item) => (
            <button
              key={item.key}
              onClick={() => onSourceChange(item.key)}
              className={cn(
                'focus-ring flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] transition-colors',
                sourceKey === item.key ? 'bg-white/[0.07] text-ink' : 'text-faint hover:text-muted',
              )}
            >
              {item.label}
              <span className="font-mono text-[9.5px] text-faint">{item.counts.issues}</span>
            </button>
          ))}
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[9.5px] text-faint/70">
          <span className="h-1 w-1 rounded-full bg-mint" />
          本地快照 · {source ? stamp(source.importedAt) : '—'}
        </span>
        <button
          onClick={onRefresh}
          className="focus-ring ml-auto flex items-center gap-1 rounded-full border border-line/70 px-2.5 py-[3px] font-mono text-[9.5px] text-faint transition-colors hover:text-ink"
        >
          {loading ? <Loader2 className="h-2.5 w-2.5 animate-spin" /> : <RefreshCw className="h-2.5 w-2.5" />}
          重新读取
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat label="未关闭" value={summary?.open ?? 0} hint={`共 ${summary?.total ?? 0} 条`} tone="#ff9a6c" />
        <Stat label="待发布" value={counts.torelease ?? 0} hint="已通过测试" tone="#e9d3ae" />
        <Stat label="已回归" value={counts.regressed ?? 0} hint="需要返工" tone="#ff5e78" />
        <Stat
          label="本周新建"
          value={summary?.weekly.at(-1)?.created ?? 0}
          hint={`有更新 ${summary?.weekly.at(-1)?.touched ?? 0} 条`}
          tone="#86a9d6"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1.6fr_1fr]">
        <section className="card overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-4">
            <div>
              <h2 className="text-[13.5px] font-medium text-ink">新建与更新</h2>
              <p className="mt-0.5 text-[11.5px] text-faint">近 8 周 · 历史含批量导入，趋势仅供参考</p>
            </div>
            <div className="flex items-center gap-3.5 pt-1">
              <Legend color="#e85c22" label="新建" />
              <Legend color="#6a635a" label="有更新" />
            </div>
          </div>
          <div className="mt-2 h-[168px] px-2 pb-3">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={summary?.weekly ?? []} margin={{ top: 8, right: 4, bottom: 0, left: 0 }}>
                <CartesianGrid stroke="#221f1c" strokeDasharray="2 6" vertical={false} />
                <XAxis
                  dataKey="short"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: '#6b6459', fontSize: 10, fontFamily: 'JetBrains Mono Variable' }}
                  dy={4}
                />
                <YAxis
                  yAxisId="left"
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  width={34}
                  tick={{ fill: '#4d4841', fontSize: 10, fontFamily: 'JetBrains Mono Variable' }}
                />
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                  width={30}
                  tick={{ fill: '#3f3a34', fontSize: 9.5, fontFamily: 'JetBrains Mono Variable' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(255,255,255,0.028)' }}
                  content={({ active, payload, label }: any) => {
                    if (!active || !payload?.length) return null
                    const p = payload[0].payload
                    return (
                      <div className="rounded-[10px] border border-line bg-[#171512] px-3 py-2 text-[11.5px]">
                        <div className="eyebrow mb-1.5 !text-[9px]">{label}</div>
                        <div className="flex gap-3">
                          <span className="text-muted">新建 {p.created}</span>
                          <span className="text-faint">有更新 {p.touched}</span>
                        </div>
                      </div>
                    )
                  }}
                />
                <Line
                  yAxisId="right"
                  type="monotone"
                  dataKey="touched"
                  stroke="#6a635a"
                  strokeWidth={1.3}
                  strokeDasharray="4 4"
                  dot={false}
                  isAnimationActive={false}
                />
                <Bar yAxisId="left" dataKey="created" fill="url(#issueCreated)" radius={[3, 3, 0, 0]} barSize={16} isAnimationActive={false} />
                <defs>
                  <linearGradient id="issueCreated" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ffa87a" />
                    <stop offset="100%" stopColor="#e05414" />
                  </linearGradient>
                </defs>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-4">
            <div>
              <h2 className="text-[13.5px] font-medium text-ink">状态分布</h2>
              <p className="mt-0.5 text-[11.5px] text-faint">全量 {summary?.total ?? 0} 条</p>
            </div>
          </div>
          <div className="space-y-2 px-5 pb-5 pt-3">
            {Object.keys(STATUS_LABEL).map((key) => {
              const count = counts[key] ?? 0
              const total = summary?.total ?? 1
              return (
                <div key={key} className="flex items-center gap-2.5">
                  <span className="w-[52px] shrink-0 text-[11px] text-muted">{STATUS_LABEL[key]}</span>
                  <div className="h-[4px] flex-1 overflow-hidden rounded-full bg-[#221f1c]">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.max(1, (count / total) * 100)}%`, background: STATUS_COLOR[key] }}
                    />
                  </div>
                  <span className="num w-7 shrink-0 text-right text-[11px] text-faint">{count}</span>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line/70 px-5 py-3">
          <div className="flex items-center gap-1 rounded-full border border-line/80 bg-white/[0.022] p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={cn(
                  'focus-ring rounded-full px-2.5 py-1 text-[11px] transition-colors',
                  filter === f.key ? 'bg-white/[0.07] text-ink' : 'text-faint hover:text-muted',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            {['all', 'bug', 'optimize', 'feature'].map((type) => (
              <button
                key={type}
                onClick={() => setTypeFilter(type)}
                className={cn(
                  'focus-ring flex items-center gap-1.5 rounded-full border px-2.5 py-[3px] text-[10.5px] transition-colors',
                  typeFilter === type
                    ? 'border-line bg-white/[0.05] text-ink'
                    : 'border-line/60 text-faint hover:text-muted',
                )}
              >
                {type !== 'all' && (
                  <span className="h-1.5 w-1.5 rounded-full" style={{ background: TYPE_COLOR[type] }} />
                )}
                {type === 'all' ? '全部类型' : TYPE_LABEL[type]}
              </button>
            ))}
          </div>

          <label className="ml-auto flex h-8 w-[190px] items-center gap-2 rounded-full border border-line/80 bg-white/[0.022] px-3 focus-within:border-copper/45">
            <Search className="h-3 w-3 shrink-0 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="搜索标题或编号"
              className="w-full bg-transparent text-[11.5px] text-ink outline-none placeholder:text-faint"
            />
          </label>
        </div>

        <div className="max-h-[520px] overflow-y-auto">
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-[#121110]">
              <tr className="text-left">
                <Th className="w-[64px] pl-5">编号</Th>
                <Th>标题</Th>
                <Th className="w-[76px]">类型</Th>
                <Th className="w-[84px]">状态</Th>
                <Th className="w-[64px]">评论</Th>
                <Th className="w-[92px] pr-5 text-right">更新</Th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((issue) => (
                <tr
                  key={issue.id}
                  onClick={() => openDetail(issue.seq)}
                  className="group cursor-pointer border-t border-line/45 transition-colors hover:bg-white/[0.028]"
                >
                  <td className="py-2.5 pl-5 font-mono text-[10.5px] text-faint">#{issue.seq}</td>
                  <td className="py-2.5 pr-4">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-[12px] text-ink/90 group-hover:text-ink">{issue.title}</span>
                      {issue.priority === 'high' && (
                        <span className="shrink-0 rounded-[4px] bg-rose/12 px-1 py-[1px] font-mono text-[8.5px] text-rose">
                          高
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="py-2.5">
                    <span className="flex items-center gap-1.5 text-[10.5px] text-muted">
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: TYPE_COLOR[issue.itype] }} />
                      {TYPE_LABEL[issue.itype]}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span
                      className="rounded-[5px] px-1.5 py-[2px] text-[10px]"
                      style={{ color: STATUS_COLOR[issue.status], background: `${STATUS_COLOR[issue.status]}14` }}
                    >
                      {STATUS_LABEL[issue.status]}
                    </span>
                  </td>
                  <td className="py-2.5">
                    <span className="flex items-center gap-1 font-mono text-[10.5px] text-faint">
                      <MessageSquare className="h-2.5 w-2.5" />
                      {issue.comment_count}
                    </span>
                  </td>
                  <td className="py-2.5 pr-5 text-right">
                    <span className="font-mono text-[10px] text-faint">{issue.updated_at.slice(5, 16)}</span>
                  </td>
                </tr>
              ))}
              {!filtered.length && (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[11.5px] text-faint">
                    {loading ? '加载中…' : '没有匹配的问题'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="flex items-center justify-between border-t border-line/70 px-5 py-2.5 font-mono text-[9.5px] text-faint/70">
          <span>
            {filtered.length} / {issues.length} 条 · 本地快照（{source?.database}）
          </span>
          <a
            href={summary?.source ?? '#'}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 transition-colors hover:text-muted"
          >
            打开原看板 <ExternalLink className="h-2.5 w-2.5" />
          </a>
        </div>
      </section>

      <IssueDrawer detail={detail} loading={detailLoading} onClose={() => setDetail(null)} />
    </div>
  )
}

function IssueDrawer({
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

                  {detail.description && (
                    <Block title="问题描述" text={detail.description} />
                  )}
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
          tone === 'mint'
            ? 'border-mint/20 bg-mint/[0.04] text-muted'
            : 'border-line/60 bg-white/[0.018] text-muted',
        )}
      >
        {text}
      </div>
    </div>
  )
}

function stamp(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function Stat({ label, value, hint, tone }: { label: string; value: number; hint: string; tone: string }) {
  return (
    <div className="card p-[18px]">
      <div className="flex items-center justify-between">
        <span className="eyebrow">{label}</span>
        <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} />
      </div>
      <div className="mt-2.5 flex items-baseline gap-1.5">
        <span className="num text-[28px] font-medium leading-none text-ink">{value}</span>
        <span className="pb-1 text-[10.5px] text-faint">{hint}</span>
      </div>
    </div>
  )
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-[10.5px] text-faint">
      <span className="h-2 w-2 rounded-[2px]" style={{ background: color }} />
      {label}
    </span>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return <th className={cn('py-2 text-[10px] font-normal tracking-wide text-faint', className)}>{children}</th>
}
