import { weekStats, risks, teamLoad, upcoming, fmtDate, memberById } from '../src/data/derive'
import type { Task } from '../src/data/types'
import type { IssueDigest } from '../src/data/derive'

/**
 * 飞书自定义机器人 interactive 卡片（v1 结构，兼容性最好）。
 * 内容全部走 lark_md，长列表做截断，避免卡片超长被客户端折叠。
 */
export function buildFeishuCard(week: number, tasks: Task[], issues?: IssueDigest) {
  const s = weekStats(week, tasks)
  const risk = risks(week, tasks)
  const allLoad = teamLoad(week, tasks)
  const load = allLoad.filter((l) => l.tasks > 0)
  const utilization = Math.round(
    (allLoad.reduce((sum, l) => sum + l.remaining, 0) / (allLoad.length * (allLoad[0]?.capacity ?? 5))) * 100,
  )
  const next = upcoming(week, tasks)

  const list = (items: string[], empty: string) =>
    items.length ? items.map((t) => `• ${t}`).join('\n') : empty

  const doneLines = s.done
    .slice(0, 8)
    .map((t) => `**${t.title}** —— ${memberById(t.assigneeId)?.name ?? ''}`)
  const riskLines = risk
    .slice(0, 4)
    .map((r) => `**${r.task.title}**：${r.reason}`)
  const nextLines = next.slice(0, 4).map((t) => `${t.title} · ${fmtDate(t.due)}`)

  const elements: unknown[] = [
    {
      tag: 'div',
      text: {
        tag: 'lark_md',
        content: `**周期** ${s.week.range}　|　**交付** ${s.done.length} 项　|　**在办** ${s.open.length} 项　|　**风险** ${risk.length} 项`,
      },
    },
    { tag: 'hr' },
    {
      tag: 'div',
      fields: [
        { is_short: true, text: { tag: 'lark_md', content: `**交付率**\n${s.rate}%` } },
        { is_short: true, text: { tag: 'lark_md', content: `**团队产能**\n${utilization}%` } },
        { is_short: true, text: { tag: 'lark_md', content: `**逾期**\n${s.overdue.length} 项` } },
        { is_short: true, text: { tag: 'lark_md', content: `**超载成员**\n${allLoad.filter((l) => l.ratio > 1).length} 人` } },
      ],
    },
    { tag: 'hr' },
    { tag: 'div', text: { tag: 'lark_md', content: `**本周完成**\n${list(doneLines, '本周暂无交付')}` } },
    { tag: 'div', text: { tag: 'lark_md', content: `**风险与阻塞**\n${list(riskLines, '本周没有风险项')}` } },
    { tag: 'div', text: { tag: 'lark_md', content: `**下周计划**\n${list(nextLines, '暂无新增排期')}` } },
    ...(issues
      ? [
          {
            tag: 'div',
            text: {
              tag: 'lark_md',
              content: `**线上问题**\n本周新增 ${issues.created} · 有更新 ${issues.touched} · 未关闭 ${issues.open}`,
            },
          },
        ]
      : []),
    {
      tag: 'note',
      elements: [{ tag: 'plain_text', content: `Task Pulse 自动生成 · 第 ${week} 周` }],
    },
  ]

  return {
    msg_type: 'interactive',
    card: {
      config: { wide_screen_mode: true, enable_forward: true },
      header: {
        template: risk.length ? 'orange' : 'green',
        title: { tag: 'plain_text', content: `产品研发组 · 第 ${week} 周周报` },
      },
      elements,
    },
  }
}

export function buildGenericPayload(markdown: string, week: number) {
  return { text: markdown, week, source: 'task-pulse' }
}
