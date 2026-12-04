import type { Task } from '../data/types'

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
  settings: PublicSettings
  deliveries: Delivery[]
}

export interface Issue {
  id: number
  seq: number
  title: string
  status: string
  priority: string
  itype: string
  created_at: string
  updated_at: string
  comment_count: number
  cover: string | null
}

export interface IssueWeek {
  short: string
  created: number
  closed: number
  touched: number
}

export interface SourceMeta {
  key: string
  label: string
  database: string
  remote: string
  importedAt: string
  counts: { issues: number; comments: number; attachments: number }
}

export interface IssueComment {
  id: number
  issue_id: number
  author: string | null
  content: string | null
  created_at: string
}

export interface IssueAttachment {
  id: number
  issue_id: number
  filename: string | null
  filepath: string | null
  created_at: string
}

export interface IssueDetail {
  id: number
  seq: number
  title: string
  status: string
  priority: string
  itype: string
  description: string | null
  solution: string | null
  created_at: string
  updated_at: string
  comments: IssueComment[]
  attachments: IssueAttachment[]
  remote: string
}

export interface IssueSummary {
  source: string
  fetchedAt: string
  total: number
  open: number
  closed: number
  byStatus: Record<string, number>
  byType: Record<string, number>
  byPriority: Record<string, number>
  weekly: IssueWeek[]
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
  saveSettings: (payload: { channel: string; webhookUrl?: string; schedule: Schedule }) =>
    request<PublicSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
  send: (payload: { week: number; source?: string; dryRun?: boolean; triggeredBy?: 'manual' | 'schedule' | 'test' }) =>
    request<{ ok: boolean; mode: 'webhook' | 'outbox'; detail: string; delivery: Delivery }>('/report/send', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  projects: () => request<{ sources: SourceMeta[] }>('/projects'),
  issues: (source?: string) =>
    request<{ issues: Issue[]; summary: IssueSummary }>(`/issues${source ? `?source=${encodeURIComponent(source)}` : ''}`),
  issueDetail: (seq: number, source?: string) =>
    request<IssueDetail>(`/issues/${seq}${source ? `?source=${encodeURIComponent(source)}` : ''}`),
  preview: (week: number) =>
    request<{ week: number; markdown: string; card: unknown; channel: string }>('/report/preview', {
      method: 'POST',
      body: JSON.stringify({ week }),
    }),
}

export const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
