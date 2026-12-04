import type { Member, Project, Task, Week } from './types'

export const CURRENT_WEEK = 49

const WEEK_MS = 7 * 86_400_000

function mondayOfCurrentWeek(): Date {
  // 2026-11-30 是第 49 周的周一
  return new Date(2026, 10, 30)
}

function iso(d: Date) {
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  return `${y}-${m}-${day}`
}

function md(d: Date) {
  return `${d.getMonth() + 1}.${`${d.getDate()}`.padStart(2, '0')}`
}

export const weeks: Week[] = Array.from({ length: 8 }, (_, i) => {
  const index = CURRENT_WEEK - 7 + i
  const start = new Date(mondayOfCurrentWeek().getTime() - (CURRENT_WEEK - index) * WEEK_MS)
  const end = new Date(start.getTime() + 6 * 86_400_000)
  return {
    index,
    label: `第 ${index} 周`,
    short: `W${index}`,
    range: `${md(start)} – ${md(end)}`,
    start: iso(start),
    end: iso(end),
  }
})

export function weekByIndex(index: number): Week {
  return weeks.find((w) => w.index === index) ?? weeks[weeks.length - 1]
}

export const members: Member[] = [
  { id: 'm1', name: '陈可', role: '产品负责人', initials: 'CK', tint: '#ff9a6c' },
  { id: 'm2', name: '李然', role: '前端', initials: 'LR', tint: '#86a9d6' },
  { id: 'm3', name: '王喆', role: '后端', initials: 'WZ', tint: '#62d3a0' },
  { id: 'm4', name: '赵晓', role: '设计', initials: 'ZX', tint: '#e9d3ae' },
  { id: 'm5', name: '周牧', role: '数据', initials: 'ZM', tint: '#b7a4e8' },
  { id: 'm6', name: '孙一', role: '测试', initials: 'SY', tint: '#d99b8a' },
]

export const projects: Project[] = [
  { id: 'p_mob', name: '移动端改版', code: 'MOB', tint: '#ff7a45' },
  { id: 'p_dash', name: '数据看板 2.0', code: 'DASH', tint: '#86a9d6' },
  { id: 'p_pay', name: '支付链路重构', code: 'PAY', tint: '#62d3a0' },
]

let seq = 0
type TaskSeed = Omit<Task, 'id'>

function task(seed: TaskSeed): Task {
  seq += 1
  return { id: `T-${`${seq}`.padStart(3, '0')}`, ...seed }
}

const done = (
  title: string,
  projectId: string,
  assigneeId: string,
  doneWeek: number,
  estimate: number,
  due: string,
  extra: Partial<Task> = {},
): Task =>
  task({
    title,
    projectId,
    assigneeId,
    status: 'done',
    priority: 'P1',
    progress: 100,
    estimate,
    spent: estimate,
    createdWeek: doneWeek - 1,
    doneWeek,
    due,
    tags: [],
    ...extra,
  })

export const seedTasks: Task[] = [
  // ── 第 42 周
  done('支付渠道对账单解析', 'p_pay', 'm3', 42, 5, '2026-10-16', { priority: 'P0', tags: ['支付'] }),
  done('首页信息流性能优化', 'p_mob', 'm2', 42, 3, '2026-10-16', { tags: ['性能'] }),
  // ── 第 43 周
  done('实时大屏骨架搭建', 'p_dash', 'm5', 43, 5, '2026-10-23', { tags: ['数据'] }),
  done('登录流程改版', 'p_mob', 'm2', 43, 3, '2026-10-23'),
  done('退款链路幂等改造', 'p_pay', 'm3', 43, 4, '2026-10-22', { tags: ['支付', '稳定性'] }),
  // ── 第 44 周
  done('指标权限模型', 'p_dash', 'm5', 44, 4, '2026-10-30'),
  done('组件库二期', 'p_mob', 'm4', 44, 6, '2026-10-28', { tags: ['设计'] }),
  // ── 第 45 周
  done('支付网关灰度框架', 'p_pay', 'm3', 45, 5, '2026-11-06', { priority: 'P0' }),
  done('首页改版视觉稿', 'p_mob', 'm4', 45, 4, '2026-11-04', { tags: ['设计'] }),
  done('数据源接入层', 'p_dash', 'm5', 45, 5, '2026-11-06'),
  done('埋点 SDK 升级', 'p_mob', 'm2', 45, 3, '2026-11-05'),
  // ── 第 46 周
  done('订单超时关单', 'p_pay', 'm3', 46, 3, '2026-11-12'),
  // ── 第 47 周
  done('图表组件库统一', 'p_dash', 'm5', 47, 4, '2026-11-19'),
  done('首屏加载优化', 'p_mob', 'm2', 47, 5, '2026-11-18', { tags: ['性能'] }),
  done('支付失败重试', 'p_pay', 'm3', 47, 3, '2026-11-20'),
  // ── 第 48 周
  done('首页骨架屏方案', 'p_mob', 'm4', 48, 3, '2026-11-26', { tags: ['设计'] }),
  done('留存分析模型', 'p_dash', 'm5', 48, 5, '2026-11-27'),
  done('分账接口联调', 'p_pay', 'm3', 48, 4, '2026-11-25'),
  done('列表虚拟滚动', 'p_mob', 'm2', 48, 3, '2026-11-26', { tags: ['性能'] }),
  done('报表导出设计', 'p_dash', 'm1', 48, 2, '2026-11-27'),
  // ── 第 49 周（本周）
  done('首页骨架屏', 'p_mob', 'm2', 49, 3, '2026-12-03'),
  done('留存漏斗组件', 'p_dash', 'm5', 49, 4, '2026-12-04'),
  done('下单接口灰度放量', 'p_pay', 'm3', 49, 4, '2026-12-02', { priority: 'P0' }),
  done('设计走查第二轮', 'p_mob', 'm4', 49, 2, '2026-12-03', { tags: ['设计'] }),
  done('自定义时间粒度', 'p_dash', 'm5', 49, 3, '2026-12-05'),
  done('回调重试补偿', 'p_pay', 'm3', 49, 3, '2026-12-04'),
  done('埋点方案评审', 'p_mob', 'm1', 49, 1, '2026-12-01'),

  // ── 进行中
  task({
    title: '对账任务迁移',
    projectId: 'p_pay',
    assigneeId: 'm3',
    status: 'doing',
    priority: 'P0',
    progress: 65,
    estimate: 5,
    spent: 3,
    createdWeek: 48,
    doneWeek: null,
    due: '2026-12-09',
    tags: ['支付', '稳定性'],
    reviewer: 'm1',
    note: '历史对账任务迁移到新调度，灰度 10% 观察中。',
  }),
  task({
    title: '订单详情页重构',
    projectId: 'p_mob',
    assigneeId: 'm2',
    status: 'doing',
    priority: 'P1',
    progress: 45,
    estimate: 6,
    spent: 3,
    createdWeek: 48,
    doneWeek: null,
    due: '2026-12-11',
    tags: ['重构'],
    reviewer: 'm4',
  }),
  task({
    title: '指标字典梳理',
    projectId: 'p_dash',
    assigneeId: 'm1',
    status: 'doing',
    priority: 'P1',
    progress: 70,
    estimate: 3,
    spent: 2.5,
    createdWeek: 47,
    doneWeek: null,
    due: '2026-12-03',
    tags: ['数据'],
  }),
  task({
    title: '网关限流策略',
    projectId: 'p_pay',
    assigneeId: 'm3',
    status: 'doing',
    priority: 'P0',
    progress: 30,
    estimate: 4,
    spent: 1.5,
    createdWeek: 49,
    doneWeek: null,
    due: '2026-12-12',
    tags: ['稳定性'],
    reviewer: 'm1',
  }),
  task({
    title: '支付回归用例补齐',
    projectId: 'p_pay',
    assigneeId: 'm6',
    status: 'doing',
    priority: 'P1',
    progress: 55,
    estimate: 4,
    spent: 2.5,
    createdWeek: 48,
    doneWeek: null,
    due: '2026-12-10',
    tags: ['测试'],
  }),
  task({
    title: '数仓层口径对齐',
    projectId: 'p_dash',
    assigneeId: 'm5',
    status: 'doing',
    priority: 'P1',
    progress: 35,
    estimate: 3,
    spent: 1,
    createdWeek: 48,
    doneWeek: null,
    due: '2026-12-05',
    tags: ['数据'],
    blocked: '与数据平台指标口径不一致，等待对齐会结论',
  }),

  // ── 待评审
  task({
    title: '深色模式适配',
    projectId: 'p_mob',
    assigneeId: 'm2',
    status: 'review',
    priority: 'P2',
    progress: 85,
    estimate: 3,
    spent: 2.8,
    createdWeek: 48,
    doneWeek: null,
    due: '2026-12-08',
    tags: ['设计'],
    reviewer: 'm4',
  }),
  task({
    title: '导出 Excel 服务',
    projectId: 'p_dash',
    assigneeId: 'm3',
    status: 'review',
    priority: 'P1',
    progress: 90,
    estimate: 3,
    spent: 3,
    createdWeek: 48,
    doneWeek: null,
    due: '2026-12-07',
    tags: ['数据'],
    reviewer: 'm5',
  }),

  // ── 阻塞
  task({
    title: '第三方渠道证书更新',
    projectId: 'p_pay',
    assigneeId: 'm3',
    status: 'doing',
    priority: 'P0',
    progress: 40,
    estimate: 2,
    spent: 1.2,
    createdWeek: 47,
    doneWeek: null,
    due: '2026-12-04',
    tags: ['合规', '支付'],
    blocked: '渠道方证书到期，等待重新签发，已阻塞 3 天',
    reviewer: 'm1',
  }),

  // ── 待办
  task({
    title: '移动端自适应布局',
    projectId: 'p_dash',
    assigneeId: 'm2',
    status: 'todo',
    priority: 'P2',
    progress: 0,
    estimate: 3,
    spent: 0,
    createdWeek: 49,
    doneWeek: null,
    due: '2026-12-15',
    tags: ['数据'],
  }),
  task({
    title: 'A/B 分流配置',
    projectId: 'p_mob',
    assigneeId: 'm1',
    status: 'todo',
    priority: 'P1',
    progress: 0,
    estimate: 2,
    spent: 0,
    createdWeek: 49,
    doneWeek: null,
    due: '2026-12-14',
    tags: ['增长'],
  }),
  task({
    title: '灰度回滚预案演练',
    projectId: 'p_pay',
    assigneeId: 'm6',
    status: 'todo',
    priority: 'P1',
    progress: 0,
    estimate: 2,
    spent: 0,
    createdWeek: 49,
    doneWeek: null,
    due: '2026-12-13',
    tags: ['稳定性'],
  }),
  task({
    title: '性能预算（启动 <1.2s）',
    projectId: 'p_mob',
    assigneeId: 'm2',
    status: 'todo',
    priority: 'P2',
    progress: 0,
    estimate: 3,
    spent: 0,
    createdWeek: 49,
    doneWeek: null,
    due: '2026-12-18',
    tags: ['性能'],
  }),
]

export interface Milestone {
  date: string
  title: string
  detail: string
  tone: 'copper' | 'mint' | 'sky' | 'faint'
}

export const milestones: Milestone[] = [
  { date: '12.01', title: '支付灰度放量至 30%', detail: 'PAY · 王喆', tone: 'mint' },
  { date: '12.04', title: '第 49 周周报生成', detail: '全员 · 自动汇总', tone: 'copper' },
  { date: '12.06', title: '周会：版本排期对齐', detail: '产品 + 研发', tone: 'faint' },
  { date: '12.08', title: '移动端深色模式提测', detail: 'MOB · 李然', tone: 'sky' },
  { date: '12.11', title: '支付链路全量上线', detail: 'PAY · 里程碑', tone: 'copper' },
  { date: '12.15', title: '看板 2.0 内测发版', detail: 'DASH · 周牧', tone: 'faint' },
]
