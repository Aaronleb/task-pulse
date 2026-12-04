import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FileText } from 'lucide-react'
import { Sidebar, type ViewKey } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { TaskDrawer } from './components/TaskDrawer'
import { Overview } from './views/Overview'
import { Report } from './views/Report'
import { Board } from './views/Board'
import { CURRENT_WEEK, seedTasks, weekByIndex, weeks } from './data/mock'
import { isOpenAt, weekStats } from './data/derive'
import type { Status, Task } from './data/types'
import { cn } from './lib/utils'

const STORAGE_KEY = 'task-pulse.tasks.v1'

const TITLES: Record<ViewKey, string> = {
  overview: '团队总览',
  report: '本周周报',
  board: '任务看板',
}

export function App() {
  const [view, setView] = useState<ViewKey>('overview')
  const [weekIdx, setWeekIdx] = useState(CURRENT_WEEK)
  const [tasks, setTasks] = useState<Task[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) {
        const parsed = JSON.parse(raw)
        if (Array.isArray(parsed) && parsed.length) return parsed as Task[]
      }
    } catch {
      /* ignore */
    }
    return seedTasks
  })
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks))
    } catch {
      /* ignore */
    }
  }, [tasks])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedId(null)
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

  const openCount = tasks.filter((t) => isOpenAt(t, CURRENT_WEEK)).length

  const subtitle =
    view === 'overview'
      ? `${week.range} · 6 名成员 · 3 个项目在跑`
      : view === 'report'
        ? `自动汇总 · ${week.range} · 复制后可直接发群`
        : `${openCount} 个任务在流转 · 拖动卡片可改状态`

  return (
    <div className="grain relative flex min-h-screen">
      <div className="ambient" />

      <Sidebar view={view} onChange={setView} stats={stats} />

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
          {(['overview', 'report', 'board'] as ViewKey[]).map((key) => (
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
              {view === 'report' && <Report weekIdx={weekIdx} tasks={tasks} />}
              {view === 'board' && (
                <Board
                  weekIdx={weekIdx}
                  tasks={tasks}
                  query={query}
                  onSelect={setSelectedId}
                  onStatus={changeStatus}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <footer className="mt-auto flex items-center justify-between px-8 py-5 font-mono text-[9.5px] tracking-wide text-faint/60">
          <span>TASK PULSE · WEEKLY SIGNAL</span>
          <span>数据同步 · 2026.12.04 17:46 · 本地演示数据</span>
        </footer>
      </main>

      <TaskDrawer
        task={selected}
        onClose={() => setSelectedId(null)}
        onStatus={changeStatus}
        onProgress={changeProgress}
        readOnly={readOnly}
      />
    </div>
  )
}
