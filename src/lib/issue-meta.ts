export const STATUS_LABEL: Record<string, string> = {
  todo: '待处理',
  doing: '处理中',
  done: '开发完成',
  tested: '测试通过',
  torelease: '待发布',
  regressed: '已回归',
  closed: '已关闭',
  suspended: '已挂起',
}

export const STATUS_COLOR: Record<string, string> = {
  todo: '#9a9288',
  doing: '#ff9a6c',
  done: '#86a9d6',
  tested: '#b7a4e8',
  torelease: '#e9d3ae',
  regressed: '#ff5e78',
  closed: '#5f7a6a',
  suspended: '#6b6459',
}

export const TYPE_LABEL: Record<string, string> = {
  feature: '新功能',
  bug: '缺陷',
  test: '测试',
  optimize: '优化',
}

export const TYPE_COLOR: Record<string, string> = {
  feature: '#86a9d6',
  bug: '#ff5e78',
  test: '#e9d3ae',
  optimize: '#62d3a0',
}

export interface IssueColumn {
  key: string
  title: string
  hint: string
  statuses: string[]
  color: string
}

/** 8 态折成看板 5 列：语义相近的合并，状态原文仍然显示在卡片上 */
export const ISSUE_COLUMNS: IssueColumn[] = [
  { key: 'open', title: '待处理', hint: '待处理 / 处理中', statuses: ['todo', 'doing', 'suspended'], color: '#9a9288' },
  { key: 'review', title: '待评审', hint: '开发完成 / 测试通过', statuses: ['done', 'tested'], color: '#86a9d6' },
  { key: 'torelease', title: '待发布', hint: '等待上线', statuses: ['torelease'], color: '#e9d3ae' },
  { key: 'regressed', title: '已回归', hint: '需要返工', statuses: ['regressed'], color: '#ff5e78' },
  { key: 'closed', title: '已关闭', hint: '已结案', statuses: ['closed'], color: '#5f7a6a' },
]

export function stamp(iso: string) {
  const d = new Date(iso)
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`
}
