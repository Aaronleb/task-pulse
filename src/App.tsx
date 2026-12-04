import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FileText } from 'lucide-react'
import { Sidebar, type ViewKey } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { TaskDrawer } from './components/TaskDrawer'
import { SettingsModal } from './components/SettingsModal'
import { Overview } from './views/Overview'
import { Report } from './views/Report'
import { Board } from './views/Board'
import { Issues } from './views/Issues'
import { CURRENT_WEEK, seedTasks, weekByIndex, weeks } from './data/mock'
import { isOpenAt, weekStats } from './data/derive'
import type { Status, Task } from './data/types'
import { api, type Delivery, type Issue, type IssueSummary, type PublicSettings, type SourceMeta } from './lib/api'
import { cn } from './lib/utils'

const STORAGE_KEY = 'task-pulse.tasks.v1'

const TITLES: Record<ViewKey, string> = {
  overview: '团队总览',
  report: '本周周报',
  board: '工作看板',
  issues: '线上问题',
}

export function App() {
  const [view, setView] = useState<ViewKey>('overview')
  const [weekIdx, setWeekIdx] = useState(CURRENT_WEEK)
  const [tasks, setTasks] = useState<Task[]>(() => readLocalTasks() ?? seedTasks)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [online, setOnline] = useState(false)
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [issueData, setIssueData] = useState<{ key: string; issues: Issue[]; summary: IssueSummary } | null>(null)
  const [issueLoading, setIssueLoading] = useState(false)
  const [issueError, setIssueError] = useState<string | null>(null)
  const [sources, setSources] = useState<SourceMeta[]>([])
  const [sourceKey, setSourceKey] = useState('')
  const lastSaved = useRef('')

  /* 启动时同步服务端状态；失败则退化为本地演示模式 */
  useEffect(() => {
    let cancelled = false
    api
      .state()
      .then((state) => {
        if (cancelled) return
        lastSaved.current = JSON.stringify(state.tasks)
        setTasks(state.tasks)
        setSettings(state.settings)
        setDeliveries(state.deliveries)
        setOnline(true)
      })
      .catch(() => {
        if (!cancelled) setOnline(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  /* 在线模式：任务变更防抖写回服务端；离线模式：写 localStorage */
  useEffect(() => {
    if (online) {
      const json = JSON.stringify(tasks)
      if (json === lastSaved.current) return
      const timer = window.setTimeout(() => {
        lastSaved.current = json
        api.saveTasks(tasks).catch(() => setOnline(false))
      }, 450)
      return () => window.clearTimeout(timer)
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch {
      /* ignore */
    }
    return undefined
  }, [tasks, online])

  /* 本地导入的问题数据源：进入「问题」或「周报」时按需读取 */
  const loadIssues = useCallback(async (key: string) => {
    setIssueLoading(true)
    setIssueError(null)
    try {
      const data = await api.issues(key)
      setIssueData({ key, ...data })
    } catch (error) {
      setIssueError(error instanceof Error ? error.message : '问题数据不可用')
    } finally {
      setIssueLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!online) return
    api
      .projects()
      .then((result) => {
        setSources(result.sources)
        setSourceKey((current) => current || result.sources[0]?.key || '')
      })
      .catch(() => setIssueError('读取数据源失败'))
  }, [online])

  useEffect(() => {
    if (!online || !sourceKey) return
    if (view !== 'issues' && view !== 'report' && view !== 'board') return
    if (issueData?.key === sourceKey) return
    void loadIssues(sourceKey)
  }, [online, view, sourceKey, issueData, loadIssues])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null)
        setSettingsOpen(false)
      }
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        document.getElementById('task-search')?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const week = weekByIndex(weekIdx)
  const stats = useMemo(() => weekStats(weekIdx, tasks), [weekIdx, tasks])
  const selected = selectedId ? tasks.find((t) => t.id === selectedId) ?? null : null
  const readOnly = weekIdx !== CURRENT_WEEK

  const changeStatus = (id: string, status: Status) =>
    setTasks((list) =>
      list.map((t) =>
        t.id === id
          ? {
              ...t,
              status,
              progress: status === 'done' ? 100 : t.progress === 100 ? 90 : t.progress,
              doneWeek: status === 'done' ? CURRENT_WEEK : t.doneWeek === CURRENT_WEEK ? null : t.doneWeek,
            }
          : t,
      ),
    )

  const changeProgress = (id: string, value: number) =>
    setTasks((list) => list.map((t) => (t.id === id ? { ...t, progress: value } : t)))

  const saveSettings = useCallback(
    async (payload: { channel: 'feishu' | 'generic'; webhookUrl?: string; schedule: PublicSettings['schedule'] }) => {
      const next = await api.saveSettings(payload)
      setSettings(next)
    },
    [],
  )

  const testSend = useCallback(async () => {
    const response = await api.send({ week: CURRENT_WEEK, triggeredBy: 'test' })
    setDeliveries((list) => [response.delivery, ...list].slice(0, 30))
    return response.detail
  }, [])

  const onSent = useCallback((delivery: Delivery) => {
    setDeliveries((list) => [delivery, ...list.filter((d) => d.id !== delivery.id)].slice(0, 30))
  }, [])

  const openCount = tasks.filter((t) => isOpenAt(t, CURRENT_WEEK)).length

  const subtitle =
    view === 'overview'
      ? `${week.range} · 6 名成员 · 3 个项目在跑`
      : view === 'report'
        ? `自动汇总 · ${week.range} · 当前周可直接推送到群`
        : view === 'issues'
          ? issueData
            ? `${issueData.summary.total} 条问题 · ${issueData.summary.open} 条未关闭 · 本地快照`
            : '读取本地导入的问题数据'
          : `${openCount} 个示例任务 · ${issueData?.summary.open ?? 0} 个未关闭问题`

  return (
    <div className="grain relative flex min-h-screen">
      <div className="ambient" />

      <Sidebar
        view={view}
        onChange={setView}
        stats={stats}
        online={online}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar
          title={TITLES[view]}
          subtitle={subtitle}
          week={week}
          onPrev={() => setWeekIdx((w) => Math.max(weeks[0].index, w - 1))}
          onNext={() => setWeekIdx((w) => Math.min(CURRENT_WEEK, w + 1))}
          canPrev={weekIdx > weeks[0].index}
          canNext={weekIdx < CURRENT_WEEK}
          query={view === 'board' ? query : undefined}
          onQuery={view === 'board' ? setQuery : undefined}
          right={
            view === 'overview' ? (
              <button
                onClick={() => setView('report')}
                className="focus-ring flex h-9 items-center gap-1.5 rounded-full bg-copper px-4 text-[12.5px] font-medium text-[#1a0c06] transition-all hover:brightness-110"
              >
                <FileText className="h-3.5 w-3.5" strokeWidth={2.2} />
                生成周报
              </button>
            ) : undefined
          }
        />

        <div className="flex gap-1 border-b border-line/50 px-4 py-2 lg:hidden">
          {(['overview', 'report', 'board', 'issues'] as ViewKey[]).map((key) => (
            <button
              key={key}
              onClick={() => setView(key)}
              className={cn(
                'rounded-full px-3 py-1.5 text-[12px]',
                view === key ? 'bg-white/[0.07] text-ink' : 'text-muted',
              )}
            >
              {TITLES[key]}
            </button>
          ))}
        </div>

        <div className="mx-auto w-full max-w-[1480px] flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            >
              {view === 'overview' && <Overview weekIdx={weekIdx} tasks={tasks} onSelect={setSelectedId} />}
              {view === 'report' && (
                <Report
                  weekIdx={weekIdx}
                  tasks={tasks}
                  settings={settings}
                  deliveries={deliveries}
                  online={online}
                  issueSummary={issueData?.key === sourceKey ? issueData.summary : null}
                  sourceKey={sourceKey}
                  onSent={onSent}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              )}
              {view === 'issues' && (
                <Issues
                  data={issueData?.key === sourceKey ? issueData : null}
                  loading={issueLoading}
                  error={issueError}
                  sources={sources}
                  sourceKey={sourceKey}
                  onSourceChange={setSourceKey}
                  onRefresh={() => loadIssues(sourceKey)}
                />
              )}
              {view === 'board' && (
                <Board
                  weekIdx={weekIdx}
                  tasks={tasks}
                  query={query}
                  sources={sources}
                  sourceKey={sourceKey}
                  issueData={issueData?.key === sourceKey ? issueData : null}
                  issueLoading={issueLoading}
                  onSourceChange={setSourceKey}
                  onSelect={setSelectedId}
                  onStatus={changeStatus}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="mt-auto flex items-center justify-between px-8 py-5 font-mono text-[9.5px] tracking-wide text-faint/60">
          <span>TASK PULSE · WEEKLY SIGNAL</span>
          <span>
            {online ? '已连接服务端 · 数据实时同步' : '本地模式 · 数据仅存于浏览器'}
          </span>
        </footer>
      </main>

      <TaskDrawer
        task={selected}
        onClose={() => setSelectedId(null)}
        onStatus={changeStatus}
        onProgress={changeProgress}
        readOnly={readOnly}
      />

      {settingsOpen && (
        <SettingsModal
          open={settingsOpen}
          onClose={() => setSettingsOpen(false)}
          settings={settings}
          onSave={saveSettings}
          onTest={testSend}
        />
      )}
    </div>
  )
}

function readLocalTasks(): Task[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length ? (parsed as Task[]) : null
  } catch {
    return null
  }
}
