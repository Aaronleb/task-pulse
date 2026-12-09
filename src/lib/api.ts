import type { Project, Task, TaskImage } from '../data/types'

export interface Schedule {
  enabled: boolean
  weekday: number
  hour: number
  minute: number
}

export interface PublicSettings {
  channel: 'feishu' | 'generic'
  webhookConfigured: boolean
  webhookHint: string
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

export interface ApiState {
  tasks: Task[]
  projects: Project[]
  settings: PublicSettings
  deliveries: Delivery[]
}

const BASE = '/api'

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...(init?.headers ?? {}) },
  })
  if (!response.ok) {
    const text = await response.text().catch(() => '')
    throw new Error(text || `HTTP ${response.status}`)
  }
  return (await response.json()) as T
}

export const api = {
  state: () => request<ApiState>('/state'),
  saveTasks: (tasks: Task[]) => request<{ ok: boolean }>('/tasks', { method: 'PUT', body: JSON.stringify({ tasks }) }),
  saveProjects: (projects: Project[]) =>
    request<{ ok: boolean }>('/projects', { method: 'PUT', body: JSON.stringify({ projects }) }),
  saveSettings: (payload: { channel: string; webhookUrl?: string; schedule: Schedule }) =>
    request<PublicSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  send: (payload: { week: number; projectId: string; dryRun?: boolean; triggeredBy?: 'manual' | 'schedule' | 'test' }) =>
    request<{ ok: boolean; mode: 'webhook' | 'outbox'; detail: string; delivery: Delivery }>('/report/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  preview: (week: number) =>
    request<{ week: number; markdown: string; card: unknown; channel: string }>('/report/preview', {
      method: 'POST',
      body: JSON.stringify({ week }),
    }),
  uploadImage: async (file: File): Promise<TaskImage> => {
    const response = await fetch(`/api/uploads?name=${encodeURIComponent(file.name)}`, {
      method: 'POST',
      headers: { 'content-type': file.type },
      body: file,
    })
    if (!response.ok) {
      const text = await response.text().catch(() => '')
      let message = response.status === 413 ? '单张图片不能超过 8MB' : '图片上传失败'
      try {
        const parsed = JSON.parse(text) as { error?: string }
        if (parsed.error) message = parsed.error
      } catch {
        /* 非 JSON 错误页时用上面的默认文案 */
      }
      throw new Error(message)
    }
    return (await response.json()) as TaskImage
  },
}

export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
