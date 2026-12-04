import { weeks } from '../src/data/mock'

const BASE_URL = process.env.ISSUE_BOARD_URL ?? 'http://47.120.1.217:18899'
const CACHE_TTL = 60_000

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

export const STATUS_LABELS: Record<string, string> = {
  todo: '待处理',
  doing: '处理中',
  done: '开发完成',
  tested: '测试通过',
  torelease: '待发布',
  regressed: '已回归',
  closed: '已关闭',
  suspended: '已挂起',
}

export const TYPE_LABELS: Record<string, string> = {
  feature: '新功能',
  bug: '缺陷',
  test: '测试',
  optimize: '优化',
}

let cache: { at: number; data: Issue[] } | null = null

export async function fetchIssues(): Promise<Issue[]> {
  if (cache && Date.now() - cache.at < CACHE_TTL) return cache.data

  const response = await fetch(`${BASE_URL}/api/issues`, {
    signal: AbortSignal.timeout(8000),
    headers: { accept: 'application/json' },
  })
  if (!response.ok) throw new Error(`问题看板返回 ${response.status}`)

  const rows = (await response.json()) as Record<string, unknown>[]
  const slim: Issue[] = rows.map((row) => ({
    id: Number(row.id),
    seq: Number(row.seq ?? row.id),
    title: String(row.title ?? ''),
    status: String(row.status ?? 'todo'),
    priority: String(row.priority ?? 'mid'),
    itype: String(row.itype ?? 'feature'),
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
    comment_count: Number(row.comment_count ?? 0),
    cover: row.cover ? String(row.cover) : null,
  }))

  cache = { at: Date.now(), data: slim }
  return slim
}

function day(value: string) {
  return value.slice(0, 10)
}

export function summarize(issues: Issue[]): IssueSummary {
  const byStatus: Record<string, number> = {}
  const byType: Record<string, number> = {}
  const byPriority: Record<string, number> = {}

  for (const issue of issues) {
    byStatus[issue.status] = (byStatus[issue.status] ?? 0) + 1
    byType[issue.itype] = (byType[issue.itype] ?? 0) + 1
    byPriority[issue.priority] = (byPriority[issue.priority] ?? 0) + 1
  }

  const weekly: IssueWeek[] = weeks.map((week) => {
    let created = 0
    let closed = 0
    let touched = 0
    for (const issue of issues) {
      const createdDay = day(issue.created_at)
      const updatedDay = day(issue.updated_at)
      if (createdDay >= week.start && createdDay <= week.end) created += 1
      if (issue.status === 'closed' && updatedDay >= week.start && updatedDay <= week.end) closed += 1
      if (updatedDay >= week.start && updatedDay <= week.end) touched += 1
    }
    return { short: week.short, created, closed, touched }
  })

  return {
    source: BASE_URL,
    fetchedAt: new Date().toISOString(),
    total: issues.length,
    open: issues.filter((i) => i.status !== 'closed').length,
    closed: byStatus.closed ?? 0,
    byStatus,
    byType,
    byPriority,
    weekly,
  }
}

/** 周报里的「线上问题」段落所需的最小信息 */
export function weekIssueLine(summary: IssueSummary, weekIndex: number) {
  const point = summary.weekly.find((w) => w.short === `W${weekIndex}`)
  return {
    created: point?.created ?? 0,
    closed: point?.closed ?? 0,
    touched: point?.touched ?? 0,
    pending: summary.byStatus.torelease ?? 0,
    regressed: summary.byStatus.regressed ?? 0,
    open: summary.open,
    total: summary.total,
  }
}
