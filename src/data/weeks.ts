import type { Week } from './types'

const DAY_MS = 86_400_000
const WEEK_MS = 7 * DAY_MS

export type WeekAt = (index: number) => Week

export function parseISODate(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year, (month || 1) - 1, day || 1)
}

export function formatISODate(date: Date): string {
  const y = date.getFullYear()
  const m = `${date.getMonth() + 1}`.padStart(2, '0')
  const d = `${date.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function todayISO(now = new Date()): string {
  return formatISODate(now)
}

/** 所在周的周一。周日归到上一周。 */
export function mondayOf(date: Date): Date {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const weekday = day.getDay()
  const diff = weekday === 0 ? -6 : 1 - weekday
  day.setDate(day.getDate() + diff)
  return day
}

function md(date: Date) {
  return `${date.getMonth() + 1}.${`${date.getDate()}`.padStart(2, '0')}`
}

/** 项目第 1 周 = 创建日所在的那个自然周。 */
export function projectWeekIndex(createdAt: string, on = new Date()): number {
  const start = mondayOf(parseISODate(createdAt))
  const current = mondayOf(on)
  const diff = Math.round((current.getTime() - start.getTime()) / WEEK_MS)
  return Math.max(1, diff + 1)
}

export function weekAt(createdAt: string, index: number): Week {
  const origin = mondayOf(parseISODate(createdAt))
  const start = new Date(origin.getTime() + (index - 1) * WEEK_MS)
  const end = new Date(start.getTime() + 6 * DAY_MS)
  return {
    index,
    label: `第 ${index} 周`,
    short: `W${index}`,
    range: `${md(start)} – ${md(end)}`,
    start: formatISODate(start),
    end: formatISODate(end),
  }
}

/** 最近若干周，含当前周。项目还不满这个跨度时从第 1 周开始。 */
export function projectWeeks(createdAt: string, on = new Date(), span = 8): Week[] {
  const current = projectWeekIndex(createdAt, on)
  const from = Math.max(1, current - span + 1)
  return Array.from({ length: current - from + 1 }, (_, i) => weekAt(createdAt, from + i))
}

export interface WeekClock {
  current: number
  weeks: Week[]
  at: WeekAt
}

export function makeClock(createdAt: string, on = new Date()): WeekClock {
  return {
    current: projectWeekIndex(createdAt, on),
    weeks: projectWeeks(createdAt, on),
    at: (index) => weekAt(createdAt, index),
  }
}
