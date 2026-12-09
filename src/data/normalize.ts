import type { Project, Task } from './types'
import { todayISO } from './weeks'

/** 旧数据把周次写成了日历周（42–49）。已知演示项目按起始周折回项目内周次。 */
const LEGACY_START: Record<string, { origin: number; createdAt: string }> = {
  p_mob: { origin: 41, createdAt: '2026-10-12' },
  p_pay: { origin: 41, createdAt: '2026-10-12' },
  p_dash: { origin: 42, createdAt: '2026-10-19' },
}

export function normalizeTasks(tasks: Task[]): Task[] {
  const legacy = tasks.some((task) => task.createdWeek >= 40 || (task.doneWeek ?? 0) >= 40)
  if (!legacy) return tasks
  return tasks.map((task) => {
    const origin = LEGACY_START[task.projectId]?.origin
    if (!origin) return task
    return {
      ...task,
      createdWeek: task.createdWeek - origin,
      doneWeek: task.doneWeek == null ? null : task.doneWeek - origin,
    }
  })
}

export function normalizeProjects(projects: Project[]): Project[] {
  return projects.map((project) => ({
    ...project,
    summary: project.summary ?? '',
    createdAt: project.createdAt || LEGACY_START[project.id]?.createdAt || todayISO(),
    tint: project.tint || 'var(--tint-p-mob)',
  }))
}
