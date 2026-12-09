import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import type { Project, Task } from '../src/data/types'
import { projects as seedProjects, seedTasks } from '../src/data/mock'
import { normalizeProjects, normalizeTasks } from '../src/data/normalize'

const DATA_DIR = join(process.cwd(), 'data')
const TASKS_FILE = join(DATA_DIR, 'tasks.json')
const PROJECTS_FILE = join(DATA_DIR, 'projects.json')
const SETTINGS_FILE = join(DATA_DIR, 'settings.json')
const DELIVERIES_FILE = join(DATA_DIR, 'deliveries.json')

export interface Schedule {
  enabled: boolean
  weekday: number // 0 = 周日, 1 = 周一 … 6 = 周六
  hour: number
  minute: number
}

export interface Settings {
  channel: 'feishu' | 'generic'
  webhookUrl: string
  schedule: Schedule
  updatedAt: string | null
}

export interface Delivery {
  id: string
  at: string
  week: number
  channel: 'feishu' | 'generic'
  mode: 'webhook' | 'outbox'
  ok: boolean
  detail: string
  triggeredBy: 'manual' | 'schedule' | 'test'
}

export const DEFAULT_SETTINGS: Settings = {
  channel: 'feishu',
  webhookUrl: '',
  schedule: { enabled: false, weekday: 5, hour: 17, minute: 30 },
  updatedAt: null,
}

function ensureDir(path: string) {
  const dir = dirname(path)
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true })
}

function readJson<T>(path: string, fallback: T): T {
  try {
    if (!existsSync(path)) return fallback
    return JSON.parse(readFileSync(path, 'utf8')) as T
  } catch {
    return fallback
  }
}

function writeJson(path: string, value: unknown) {
  ensureDir(path)
  const tmp = `${path}.tmp`
  writeFileSync(tmp, JSON.stringify(value, null, 2))
  renameSync(tmp, path)
}

export function getTasks(): Task[] {
  const stored = readJson<Task[]>(TASKS_FILE, [])
  const tasks = normalizeTasks(stored.length ? stored : seedTasks)
  if (stored.length && JSON.stringify(stored) !== JSON.stringify(tasks)) saveTasks(tasks)
  return tasks
}

export function getProjects(): Project[] {
  const stored = readJson<Project[]>(PROJECTS_FILE, [])
  const projects = normalizeProjects(stored.length ? stored : seedProjects)
  if (stored.length && JSON.stringify(stored) !== JSON.stringify(projects)) saveProjects(projects)
  return projects
}

export function saveProjects(projects: Project[]) {
  writeJson(PROJECTS_FILE, projects)
}

export function deleteProject(id: string) {
  saveProjects(getProjects().filter((project) => project.id !== id))
  saveTasks(getTasks().filter((task) => task.projectId !== id))
}

export function saveTasks(tasks: Task[]) {
  writeJson(TASKS_FILE, tasks)
}

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...readJson<Partial<Settings>>(SETTINGS_FILE, {}) }
}

export function saveSettings(next: Settings): Settings {
  const merged: Settings = {
    ...next,
    updatedAt: new Date().toISOString(),
  }
  writeJson(SETTINGS_FILE, merged)
  return merged
}

export function getDeliveries(): Delivery[] {
  return readJson<Delivery[]>(DELIVERIES_FILE, [])
}

export function addDelivery(delivery: Delivery): Delivery[] {
  const list = [delivery, ...getDeliveries()].slice(0, 30)
  writeJson(DELIVERIES_FILE, list)
  return list
}

export function writeOutbox(name: string, payload: unknown) {
  const path = join(DATA_DIR, 'outbox', `${name}.json`)
  writeJson(path, payload)
  return path
}

export function maskWebhook(url: string) {
  if (!url) return ''
  try {
    const parsed = new URL(url)
    const tail = parsed.pathname.slice(-6)
    return `${parsed.origin}${parsed.pathname.slice(0, 12)}…${tail}`
  } catch {
    return '已配置'
  }
}
