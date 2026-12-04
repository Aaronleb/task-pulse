import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'

const DIR = join(process.cwd(), 'data', 'sources')

export interface SourceMeta {
  key: string
  label: string
  database: string
  remote: string
  importedAt: string
  counts: { issues: number; comments: number; attachments: number }
}

export interface RawIssue {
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
}

export interface RawComment {
  id: number
  issue_id: number
  author: string | null
  content: string | null
  created_at: string
}

export interface RawAttachment {
  id: number
  issue_id: number
  filename: string | null
  filepath: string | null
  created_at: string
}

export interface SourceData {
  meta: SourceMeta
  issues: RawIssue[]
  comments: RawComment[]
  attachments: RawAttachment[]
}

const cache = new Map<string, { mtime: number; data: SourceData }>()

export function loadSource(key: string): SourceData | null {
  if (!/^[\w-]+$/.test(key)) return null
  const file = join(DIR, `${key}.json`)
  if (!existsSync(file)) return null

  const mtime = statSync(file).mtimeMs
  const hit = cache.get(key)
  if (hit && hit.mtime === mtime) return hit.data

  const data = JSON.parse(readFileSync(file, 'utf8')) as SourceData
  cache.set(key, { mtime, data })
  return data
}

export function listSources(): SourceMeta[] {
  if (!existsSync(DIR)) return []
  return readdirSync(DIR)
    .filter((name) => name.endsWith('.json'))
    .map((name) => loadSource(name.replace(/\.json$/, ''))?.meta)
    .filter((meta): meta is SourceMeta => Boolean(meta))
    .sort((a, b) => b.counts.issues - a.counts.issues)
}

/** MySQL 的 datetime 带微秒，展示时截到秒 */
export function trimTime(value: string) {
  return value ? value.replace(/\.\d+$/, '') : ''
}

export function issuesOf(source: SourceData) {
  return source.issues.map((row) => ({
    id: Number(row.id),
    seq: Number(row.seq ?? row.id),
    title: String(row.title ?? ''),
    status: String(row.status ?? 'todo'),
    priority: String(row.priority ?? 'mid'),
    itype: String(row.itype ?? 'feature'),
    created_at: trimTime(String(row.created_at ?? '')),
    updated_at: trimTime(String(row.updated_at ?? '')),
    comment_count: source.comments.filter((c) => Number(c.issue_id) === Number(row.id)).length,
    cover: source.attachments.find((a) => Number(a.issue_id) === Number(row.id))?.filepath ?? null,
  }))
}

export function issueDetail(source: SourceData, seq: number) {
  const row = source.issues.find((i) => Number(i.seq) === seq || Number(i.id) === seq)
  if (!row) return null
  return {
    ...row,
    created_at: trimTime(String(row.created_at ?? '')),
    updated_at: trimTime(String(row.updated_at ?? '')),
    comments: source.comments
      .filter((c) => Number(c.issue_id) === Number(row.id))
      .sort((a, b) => a.id - b.id),
    attachments: source.attachments.filter((a) => Number(a.issue_id) === Number(row.id)),
    remote: source.meta.remote,
  }
}
