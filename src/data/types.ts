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
