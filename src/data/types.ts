export type Status = 'todo' | 'doing' | 'review' | 'done'
export type Priority = 'P0' | 'P1' | 'P2'

export interface Member {
  id: string
  name: string
  role: string
  initials: string
  tint: string
}

export interface Project {
  id: string
  name: string
  code: string
  tint: string
  /** 项目新增日。第 1 周从这一天所在的自然周算起。 */
  createdAt: string
  summary: string
  /** 项目补充信息（环境入口、测试账号等），可在总览页直接维护。 */
  notes?: string
}

/** 问题附图。文件在服务端，这里只留可回看的地址。 */
export interface TaskImage {
  id: string
  name: string
  url: string
}

export interface TaskComment {
  id: string
  author: string
  content: string
  createdAt: string
}

export interface Task {
  id: string
  title: string
  projectId: string
  assigneeId: string
  status: Status
  priority: Priority
  progress: number
  estimate: number
  spent: number
  createdWeek: number
  doneWeek: number | null
  due: string
  tags: string[]
  blocked?: string
  reviewer?: string
  note?: string
  /** 看板序号，越小越靠前。录入问题时可手填，留空则自动编号。 */
  seq?: number
  /** 已发布后收入「已归档」，不再出现在看板列里。 */
  archived?: boolean
  images?: TaskImage[]
  comments?: TaskComment[]
}

export interface Week {
  index: number
  label: string
  short: string
  range: string
  start: string
  end: string
}

export interface RiskItem {
  task: Task
  reason: string
  kind: 'blocked' | 'overdue' | 'high'
}

export interface MemberLoad {
  member: Member
  tasks: number
  remaining: number
  capacity: number
  ratio: number
}
