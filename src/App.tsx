import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { FileText, Plus } from 'lucide-react'
import { Sidebar, type ViewKey } from './components/Sidebar'
import { Topbar } from './components/Topbar'
import { TaskDrawer } from './components/TaskDrawer'
import { SettingsModal } from './components/SettingsModal'
import { ProjectModal, type ProjectDraft } from './components/ProjectModal'
import type { IssueDraft } from './components/IssueModal'
import { Overview } from './views/Overview'
import { Report } from './views/Report'
import { Board } from './views/Board'
import { ArchiveView } from './views/Archive'
import { members, projects as seedProjects, seedTasks } from './data/mock'
import { isOpenAt, weekStats } from './data/derive'
import { normalizeProjects, normalizeTasks } from './data/normalize'
import type { Project, Status, Task } from './data/types'
import { makeClock, projectWeekIndex, todayISO, weekAt } from './data/weeks'
import { api, type Delivery, type PublicSettings } from './lib/api'
import { cn } from './lib/utils'

const TASKS_KEY = 'task-pulse.tasks.v1'
const PROJECTS_KEY = 'task-pulse.projects.v1'
const ACTIVE_KEY = 'task-pulse.activeProject'

const TITLES: Record<ViewKey, string> = {
  overview: '项目总览',
  report: '本周周报',
  board: '工作看板',
  archive: '已归档',
}

export function App() {
  const initialProjects = normalizeProjects(readLocalProjects() ?? seedProjects)
  const initialActive = pickActive(initialProjects, readActive())

  const [view, setView] = useState<ViewKey>('overview')
  const [projects, setProjects] = useState<Project[]>(initialProjects)
  const [activeId, setActiveId] = useState<string | null>(initialActive?.id ?? null)
  const [weekIdx, setWeekIdx] = useState(() => (initialActive ? projectWeekIndex(initialActive.createdAt) : 1))
  const [tasks, setTasks] = useState<Task[]>(() => normalizeTasks(readLocalTasks() ?? seedTasks))
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [online, setOnline] = useState(false)
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [deliveries, setDeliveries] = useState<Delivery[]>([])
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [editor, setEditor] = useState<Project | null | undefined>(undefined)
  const lastSavedTasks = useRef('')
  const lastSavedProjects = useRef('')

  const active = projects.find((project) => project.id === activeId) ?? null
  const clock = active ? makeClock(active.createdAt) : null
  const currentWeek = clock?.current ?? 0

  useEffect(() => {
    if (!currentWeek) return
    setWeekIdx(currentWeek)
  }, [active?.id, active?.createdAt, currentWeek])

  useEffect(() => {
    let cancelled = false
    api
      .state()
      .then((state) => {
        if (cancelled) return
        const nextProjects = normalizeProjects(state.projects?.length ? state.projects : seedProjects)
        const nextTasks = normalizeTasks(state.tasks)
        lastSavedTasks.current = JSON.stringify(nextTasks)
        lastSavedProjects.current = JSON.stringify(nextProjects)
        setTasks(nextTasks)
        setProjects(nextProjects)
        setActiveId((current) => {
          if (current && nextProjects.some((project) => project.id === current)) return current
          return nextProjects[0]?.id ?? null
        })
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

  useEffect(() => {
    if (online) {
      const json = JSON.stringify(tasks)
      if (json === lastSavedTasks.current) return
      const timer = window.setTimeout(() => {
        lastSavedTasks.current = json
        api.saveTasks(tasks).catch(() => setOnline(false))
      }, 450)
      return () => window.clearTimeout(timer)
    }
    try {
      localStorage.setItem(TASKS_KEY, JSON.stringify(tasks))
    } catch {
      /* ignore */
    }
    return undefined
  }, [tasks, online])

  useEffect(() => {
    if (online) {
      const json = JSON.stringify(projects)
      if (json === lastSavedProjects.current) return
      const timer = window.setTimeout(() => {
        lastSavedProjects.current = json
        api.saveProjects(projects).catch(() => setOnline(false))
      }, 450)
      return () => window.clearTimeout(timer)
    }
    try {
      localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects))
    } catch {
      /* ignore */
    }
    return undefined
  }, [projects, online])

  useEffect(() => {
    if (!activeId) return
    try {
      localStorage.setItem(ACTIVE_KEY, activeId)
    } catch {
      /* ignore */
    }
  }, [activeId])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedId(null)
        setSettingsOpen(false)
        setEditor(undefined)
      }
      if (e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault()
        document.getElementById('task-search')?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const scoped = useMemo(
    () => (active ? tasks.filter((task) => task.projectId === active.id) : []),
    [tasks, active],
  )
  const week = clock ? clock.at(weekIdx) : weekAt(todayISO(), 1)
  const stats = useMemo(
    () => (clock ? weekStats(weekIdx, scoped, clock.at) : null),
    [clock, weekIdx, scoped],
  )
  const selected = selectedId ? scoped.find((task) => task.id === selectedId) ?? null : null
  const readOnly = !clock || weekIdx !== clock.current

  const selectProject = (id: string) => {
    const project = projects.find((item) => item.id === id)
    if (!project) return
    setActiveId(id)
    setWeekIdx(projectWeekIndex(project.createdAt))
    setSelectedId(null)
    setQuery('')
    if (view === 'archive') setView('board')
  }

  const changeStatus = (id: string, status: Status) => {
    if (!clock) return
    const current = clock.current
    setTasks((list) =>
      list.map((task) =>
        task.id === id
          ? {
              ...task,
              status,
              progress: status === 'done' ? 100 : task.progress === 100 ? 90 : task.progress,
              doneWeek: status === 'done' ? current : task.doneWeek === current ? null : task.doneWeek,
            }
          : task,
      ),
    )
  }

  const changeProgress = (id: string, value: number) =>
    setTasks((list) => list.map((task) => (task.id === id ? { ...task, progress: value } : task)))

  const addComment = (id: string, content: string) => {
    const text = content.trim()
    if (!text) return
    const comment = {
      id: `C-${Date.now().toString(36)}`,
      author: members[0]?.name ?? '陈可',
      content: text,
      createdAt: new Date().toISOString(),
    }
    setTasks((list) =>
      list.map((task) => (task.id === id ? { ...task, comments: [...(task.comments ?? []), comment] } : task)),
    )
  }

  const createIssue = (draft: IssueDraft) => {
    if (!active || !clock) return
    const seq =
      draft.seq ??
      tasks.filter((task) => task.projectId === active.id).reduce((max, task) => Math.max(max, task.seq ?? 0), 0) + 1
    const task: Task = {
      id: `T-${Date.now().toString(36)}`,
      title: draft.title,
      projectId: active.id,
      assigneeId: '',
      status: 'todo',
      priority: draft.priority,
      progress: 0,
      estimate: 0,
      spent: 0,
      createdWeek: clock.current,
      doneWeek: null,
      due: week.end,
      tags: [draft.typeLabel],
      note: draft.description || undefined,
      seq,
      images: draft.images.length ? draft.images : undefined,
    }
    setTasks((list) => [task, ...list])
  }

  const setArchived = (id: string, archived: boolean) => {
    setTasks((list) => list.map((task) => (task.id === id ? { ...task, archived } : task)))
    setSelectedId(null)
    setView(archived ? 'archive' : 'board')
  }

  const saveProjectNotes = (projectId: string, notes: string) => {
    setProjects((list) =>
      list.map((project) => (project.id === projectId ? { ...project, notes: notes || undefined } : project)),
    )
  }

  const saveProject = (draft: ProjectDraft) => {
    if (draft.id) {
      setProjects((list) =>
        list.map((project) => (project.id === draft.id ? { ...project, ...draft, id: draft.id } : project)),
      )
    } else {
      const project: Project = {
        id: `p_${Date.now().toString(36)}`,
        name: draft.name,
        code: draft.code,
        tint: draft.tint,
        createdAt: draft.createdAt,
        summary: draft.summary,
      }
      setProjects((list) => [...list, project])
      setActiveId(project.id)
      setWeekIdx(projectWeekIndex(project.createdAt))
      setSelectedId(null)
      setQuery('')
    }
    setEditor(undefined)
  }

  const removeProject = (id: string) => {
    const rest = projects.filter((project) => project.id !== id)
    setProjects(rest)
    setTasks((list) => list.filter((task) => task.projectId !== id))
    if (activeId === id) {
      const next = rest[0] ?? null
      setActiveId(next?.id ?? null)
      if (next) setWeekIdx(projectWeekIndex(next.createdAt))
    }
    setSelectedId(null)
    setEditor(undefined)
  }

  const saveSettings = useCallback(
    async (payload: { channel: 'feishu' | 'generic'; webhookUrl?: string; schedule: PublicSettings['schedule'] }) => {
      const next = await api.saveSettings(payload)
      setSettings(next)
    },
    [],
  )

  const testSend = useCallback(async () => {
    if (!active || !clock) throw new Error('没有可推送的项目')
    const response = await api.send({ week: clock.current, projectId: active.id, triggeredBy: 'test' })
    setDeliveries((list) => [response.delivery, ...list].slice(0, 30))
    return response.detail
  }, [active, clock])

  const onSent = useCallback((delivery: Delivery) => {
    setDeliveries((list) => [delivery, ...list.filter((item) => item.id !== delivery.id)].slice(0, 30))
  }, [])

  const openCount = clock ? scoped.filter((task) => isOpenAt(task, clock.current)).length : 0

  const subtitle = !active
    ? '先新建一个项目，周次从起始日那一周开始'
    : view === 'overview'
      ? `${active.name} · ${week.range} · ${members.length} 名成员`
      : view === 'report'
        ? `${active.name} · ${week.label} · ${week.range}`
        : view === 'archive'
          ? `${active.name} · ${scoped.filter((task) => task.archived).length} 个已归档问题`
          : `${active.name} · ${openCount} 个在办任务`

  return (
    <div className="grain relative flex min-h-screen">
      <div className="ambient" />

      <Sidebar
        view={view}
        onChange={setView}
        stats={stats}
        projects={projects}
        activeId={active?.id ?? null}
        currentWeek={clock?.current ?? 1}
        online={online}
        onOpenSettings={() => setSettingsOpen(true)}
        onSelectProject={selectProject}
        onCreateProject={() => setEditor(null)}
        onEditProject={(project) => setEditor(project)}
        archiveCount={scoped.filter((task) => task.archived).length}
      />

      <main className="relative z-10 flex min-w-0 flex-1 flex-col">
        <Topbar
          title={TITLES[view]}
          subtitle={subtitle}
          week={week}
          onPrev={() => setWeekIdx((current) => Math.max(1, current - 1))}
          onNext={() => setWeekIdx((current) => Math.min(clock?.current ?? current, current + 1))}
          canPrev={currentWeek > 0 && weekIdx > 1}
          canNext={currentWeek > 0 && weekIdx < currentWeek}
          query={view === 'board' && active ? query : undefined}
          onQuery={view === 'board' && active ? setQuery : undefined}
          right={
            view === 'overview' && active ? (
              <button
                onClick={() => setView('report')}
                className="focus-ring flex h-9 items-center gap-1.5 rounded-full bg-copper px-4 text-[12.5px] font-medium text-on-copper transition-all hover:brightness-110"
              >
                <FileText className="h-3.5 w-3.5" strokeWidth={2.2} />
                生成周报
              </button>
            ) : undefined
          }
        />

        <div className="flex items-center gap-2 border-b border-line/50 px-4 py-2 lg:hidden">
          {projects.length > 0 && (
            <select
              aria-label="切换项目"
              value={active?.id ?? ''}
              onChange={(event) => selectProject(event.target.value)}
              className="h-8 max-w-[42vw] rounded-full border border-line/70 bg-raised px-2.5 text-[12px] text-ink outline-none"
            >
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setEditor(null)}
            className="focus-ring grid h-8 w-8 shrink-0 place-items-center rounded-full border border-line/70 text-muted"
            aria-label="新建项目"
          >
            <Plus className="h-3.5 w-3.5" />
          </button>
          <div className="ml-auto flex gap-1">
            {(['overview', 'report', 'board', 'archive'] as ViewKey[]).map((key) => (
              <button
                key={key}
                onClick={() => setView(key)}
                className={cn(
                  'rounded-full px-3 py-1.5 text-[12px]',
                  view === key ? 'bg-veil/[0.07] text-ink' : 'text-muted',
                )}
              >
                {TITLES[key]}
              </button>
            ))}
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1480px] flex-1">
          {!active || !clock ? (
            <EmptyProjects onCreate={() => setEditor(null)} />
          ) : (
            <AnimatePresence mode="wait">
              <motion.div
                key={`${active.id}-${view}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {view === 'overview' && (
                  <Overview
                    weekIdx={weekIdx}
                    tasks={scoped}
                    project={active}
                    weeks={clock.weeks}
                    at={clock.at}
                    onSelect={setSelectedId}
                    onSaveNotes={saveProjectNotes}
                  />
                )}
                {view === 'report' && (
                  <Report
                    weekIdx={weekIdx}
                    tasks={scoped}
                    project={active}
                    at={clock.at}
                    settings={settings}
                    deliveries={deliveries}
                    online={online}
                    onSent={onSent}
                    onOpenSettings={() => setSettingsOpen(true)}
                  />
                )}
                {view === 'board' && (
                  <Board
                    weekIdx={weekIdx}
                    currentWeek={clock.current}
                    tasks={scoped}
                    project={active}
                    query={query}
                    onSelect={setSelectedId}
                    onStatus={changeStatus}
                    onCreate={createIssue}
                    onArchive={(id) => setArchived(id, true)}
                  />
                )}
                {view === 'archive' && (
                  <ArchiveView
                    tasks={scoped}
                    project={active}
                    onSelect={setSelectedId}
                    onRestore={(id) => setArchived(id, false)}
                    onOpenBoard={() => setView('board')}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          )}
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
        project={active ?? undefined}
        onClose={() => setSelectedId(null)}
        onStatus={changeStatus}
        onProgress={changeProgress}
        onComment={addComment}
        onArchive={setArchived}
        readOnly={readOnly || Boolean(selected?.archived)}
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

      {editor !== undefined && (
        <ProjectModal
          initial={editor}
          projects={projects}
          taskCount={editor ? tasks.filter((task) => task.projectId === editor.id).length : 0}
          onClose={() => setEditor(undefined)}
          onSubmit={saveProject}
          onDelete={editor ? () => removeProject(editor.id) : undefined}
        />
      )}
    </div>
  )
}

function EmptyProjects({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="grid min-h-[420px] place-items-center px-6 py-16">
      <div className="max-w-sm text-center">
        <p className="eyebrow">Projects</p>
        <h2 className="mt-3 text-[22px] font-medium tracking-[-0.02em] text-ink">还没有项目</h2>
        <p className="mt-2 text-[13px] leading-relaxed text-muted">
          每个项目单独计算周次。第 1 周从新建当天所在的那一周开始。
        </p>
        <button
          type="button"
          onClick={onCreate}
          className="focus-ring mt-6 inline-flex h-9 items-center gap-1.5 rounded-full bg-copper px-4 text-[12.5px] font-medium text-on-copper"
        >
          <Plus className="h-3.5 w-3.5" />
          新建项目
        </button>
      </div>
    </div>
  )
}

function readLocalTasks(): Task[] | null {
  try {
    const raw = localStorage.getItem(TASKS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) && parsed.length ? (parsed as Task[]) : null
  } catch {
    return null
  }
}

function readLocalProjects(): Project[] | null {
  try {
    const raw = localStorage.getItem(PROJECTS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as Project[]) : null
  } catch {
    return null
  }
}

function readActive(): string | null {
  try {
    return localStorage.getItem(ACTIVE_KEY)
  } catch {
    return null
  }
}

function pickActive(projects: Project[], stored: string | null): Project | null {
  if (stored) {
    const found = projects.find((project) => project.id === stored)
    if (found) return found
  }
  return projects[0] ?? null
}
