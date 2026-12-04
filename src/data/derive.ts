import { CURRENT_WEEK, members, projects, weekByIndex, weeks } from './mock'
import type { MemberLoad, RiskItem, Status, Task, Week } from './types'

export function memberById(id: string) {
  return members.find((m) => m.id === id)
}

export function projectById(id: string) {
  return projects.find((p) => p.id === id)
}

export function fmtDate(isoDate: string) {
  const [, m, d] = isoDate.split('-')
  return `${Number(m)}.${d}`
}

export function stateAt(task: Task, week: number): { status: Status; progress: number } | null {
  if (task.createdWeek > week) return null
  if (task.doneWeek !== null && task.doneWeek <= week) return { status: 'done', progress: 100 }
  if (week === CURRENT_WEEK) return { status: task.status, progress: task.progress }
  const p = task.progress
  const status: Status = p >= 80 ? 'review' : p > 0 ? 'doing' : 'todo'
  return { status, progress: p }
}

export function isOpenAt(task: Task, week: number) {
  return task.createdWeek <= week && (task.doneWeek === null || task.doneWeek > week)
}

export interface WeekStats {
  week: Week
  done: Task[]
  created: Task[]
  open: Task[]
  overdue: Task[]
  blocked: Task[]
  rate: number
  prevDone: number
  delta: number
}

export function weekStats(index: number, tasks: Task[]): WeekStats {
  const week = weekByIndex(index)
  const done = tasks.filter((t) => t.doneWeek === index)
  const created = tasks.filter((t) => t.createdWeek === index)
  const open = tasks.filter((t) => isOpenAt(t, index))
  const overdue = open.filter((t) => t.due < week.end)
  const blocked = open.filter((t) => Boolean(t.blocked))
  const prevDone = tasks.filter((t) => t.doneWeek === index - 1).length
  const denom = done.length + overdue.length
  return {
    week,
    done,
    created,
    open,
    overdue,
    blocked,
    rate: denom === 0 ? 0 : Math.round((done.length / denom) * 100),
    prevDone,
    delta: done.length - prevDone,
  }
}

export interface TrendPoint {
  short: string
  label: string
  done: number
  created: number
  open: number
  rate: number
  overdue: number
}

export function trend(tasks: Task[]): TrendPoint[] {
  return weeks.map((w) => {
    const s = weekStats(w.index, tasks)
    return {
      short: w.short,
      label: w.label,
      done: s.done.length,
      created: s.created.length,
      open: s.open.length,
      rate: s.rate,
      overdue: s.overdue.length,
    }
  })
}

export function teamLoad(index: number, tasks: Task[]): MemberLoad[] {
  const open = tasks.filter((t) => isOpenAt(t, index))
  const capacity = 5
  return members
    .map((member) => {
      const own = open.filter((t) => t.assigneeId === member.id)
      const remaining = own.reduce((sum, t) => sum + Math.max(0, t.estimate - t.spent), 0)
      return {
        member,
        tasks: own.length,
        remaining: Math.round(remaining * 10) / 10,
        capacity,
        ratio: remaining / capacity,
      }
    })
    .sort((a, b) => b.ratio - a.ratio)
}

export function risks(index: number, tasks: Task[]): RiskItem[] {
  const week = weekByIndex(index)
  const open = tasks.filter((t) => isOpenAt(t, index))
  const items: RiskItem[] = []
  for (const t of open) {
    if (t.blocked) {
      items.push({ task: t, reason: t.blocked, kind: 'blocked' })
    } else if (t.due < week.end) {
      items.push({ task: t, reason: `已逾期 · 截止 ${fmtDate(t.due)}`, kind: 'overdue' })
    } else if (t.priority === 'P0' && t.progress < 50) {
      items.push({ task: t, reason: 'P0 任务进度落后于计划', kind: 'high' })
    }
  }
  const order = { blocked: 0, overdue: 1, high: 2 }
  return items.sort((a, b) => order[a.kind] - order[b.kind])
}

export function upcoming(index: number, tasks: Task[]) {
  const week = weekByIndex(index)
  return tasks
    .filter((t) => isOpenAt(t, index) && t.due >= week.end && !t.blocked)
    .sort((a, b) => a.due.localeCompare(b.due))
    .slice(0, 6)
}

export function boardColumns(index: number, tasks: Task[]) {
  const columns: { key: Status; title: string; hint: string }[] = [
    { key: 'todo', title: '待开始', hint: '已排期未动工' },
    { key: 'doing', title: '进行中', hint: '正在推进' },
    { key: 'review', title: '待评审', hint: '等待验收' },
    { key: 'done', title: '已完成', hint: '本周交付' },
  ]
  return columns.map((col) => ({
    ...col,
    tasks: tasks
      .filter((t) =>
        col.key === 'done' ? t.doneWeek === index : isOpenAt(t, index) && stateAt(t, index)?.status === col.key,
      )
      .sort((a, b) => a.priority.localeCompare(b.priority)),
  }))
}

export interface IssueDigest {
  created: number
  closed: number
  touched: number
  pending: number
  regressed: number
  open: number
  total: number
}

export function reportMarkdown(index: number, tasks: Task[], issues?: IssueDigest): string {
  const s = weekStats(index, tasks)
  const r = risks(index, tasks)
  const load = teamLoad(index, tasks)
  const next = upcoming(index, tasks)
  const pad = (n: number) => `${n}`.padStart(2, '0')
  const line = (t: Task, tail: string) => {
    const p = projectById(t.projectId)?.code ?? ''
    const m = memberById(t.assigneeId)?.name ?? ''
    return `- [${p}] ${t.title} —— ${m}${tail}`
  }

  const doneLines = s.done.map((t) => line(t, ''))
  const doingLines = s.open
    .filter((t) => t.status !== 'done')
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((t) => line(t, ` · ${t.progress}% · 截止 ${fmtDate(t.due)}`))
  const riskLines = r.map((i) => `- **${i.task.title}**（${memberById(i.task.assigneeId)?.name}）：${i.reason}`)
  const nextLines = next.map((t) => line(t, ` · 截止 ${fmtDate(t.due)}`))
  const loadLines = load
    .filter((l) => l.tasks > 0)
    .map((l) => {
      const over = l.ratio > 1 ? `，超载 ${Math.round(l.ratio * 100)}%` : ''
      return `- ${l.member.name} ${l.tasks} 项 · 剩余 ${l.remaining} 人日（产能 ${l.capacity}${over}）`
    })

  return [
    `# 产品研发组 · ${s.week.label}周报`,
    '',
    `**周期** ${s.week.range}　|　**生成时间** 2026.12.04`,
    '',
    '## 一、本周概览',
    `- 交付任务 ${s.done.length} 项，较上周 ${s.delta >= 0 ? '+' : ''}${s.delta}`,
    `- 在办任务 ${s.open.length} 项，其中逾期 ${s.overdue.length} 项`,
    `- 本周期交付率 ${s.rate}%，风险 ${r.length} 项`,
    '',
    '## 二、本周完成',
    ...(doneLines.length ? doneLines : ['- 本周暂无交付']),
    '',
    '## 三、进行中',
    ...(doingLines.length ? doingLines : ['- 暂无进行中的任务']),
    '',
    '## 四、风险与阻塞',
    ...(riskLines.length ? riskLines : ['- 暂无风险项，整体按计划推进']),
    '',
    '## 五、下周计划',
    ...(nextLines.length ? nextLines : ['- 暂无新增排期']),
    '',
    '## 六、人力投入',
    ...(loadLines.length ? loadLines : ['- 本周无在办人力']),
    ...(issues
      ? [
          '',
          '## 七、线上问题',
          `- 本周新增 ${issues.created} 条，有更新 ${issues.touched} 条`,
          `- 当前 ${issues.total} 条中仍有 ${issues.open} 条未关闭，待发布 ${issues.pending} 条、已回归 ${issues.regressed} 条`,
        ]
      : []),
    '',
    `> 数据来源：Task Pulse · ${pad(s.week.index)}/52 周`,
  ].join('\n')
}
