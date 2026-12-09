import { randomBytes } from 'node:crypto'
import express from 'express'
import cron from 'node-cron'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import type { Task, TaskImage } from '../src/data/types'
import { reportMarkdown } from '../src/data/derive'
import { makeClock } from '../src/data/weeks'
import { buildFeishuCard, buildGenericPayload } from './feishu'
import {
  addDelivery,
  getDeliveries,
  getProjects,
  getSettings,
  getTasks,
  maskWebhook,
  saveProjects,
  saveSettings,
  saveTasks,
  writeOutbox,
  type Settings,
} from './store'

const app = express()
const PORT = Number(process.env.PORT ?? 4318)
const TZ = process.env.TZ ?? 'Asia/Shanghai'

app.use(express.json({ limit: '2mb' }))

/* ── 状态 ───────────────────────────────────────────── */

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, version: '0.2.0', time: new Date().toISOString() })
})

app.get('/api/state', (_req, res) => {
  const settings = getSettings()
  res.json({
    tasks: getTasks(),
    projects: getProjects(),
    settings: {
      channel: settings.channel,
      webhookConfigured: Boolean(settings.webhookUrl),
      webhookHint: maskWebhook(settings.webhookUrl),
      schedule: settings.schedule,
      updatedAt: settings.updatedAt,
    },
    deliveries: getDeliveries(),
  })
})

app.put('/api/tasks', (req, res) => {
  const tasks = req.body?.tasks
  if (!Array.isArray(tasks) || !tasks.length) {
    res.status(400).json({ error: 'tasks 必须是非空数组' })
    return
  }
  saveTasks(tasks.map((task: Task) => sanitizeTaskImages(task)))
  res.json({ ok: true, count: tasks.length })
})

/* 图片单独落盘，任务 JSON 里只存地址，避免整包任务被截图撑爆。 */
const UPLOAD_DIR = resolve(process.cwd(), 'data', 'uploads')
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp']

app.post('/api/uploads', express.raw({ type: IMAGE_TYPES, limit: '8mb' }), (req, res) => {
  const type = String(req.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
  const body = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0)
  const ext = imageExt(body, type)
  if (!ext) {
    res.status(400).json({ error: '只支持 png、jpg、gif、webp 图片' })
    return
  }
  mkdirSync(UPLOAD_DIR, { recursive: true })
  const id = `${Date.now().toString(36)}${randomBytes(4).toString('hex')}`
  const filename = `${id}.${ext}`
  writeFileSync(join(UPLOAD_DIR, filename), body)
  const rawName = typeof req.query.name === 'string' ? req.query.name : `image.${ext}`
  const name = rawName.replace(/[^\w.\-\u4e00-\u9fff]+/g, '_').slice(0, 80) || `image.${ext}`
  const image: TaskImage = { id, name, url: `/api/uploads/${filename}` }
  res.json(image)
})

app.get('/api/uploads/:file', (req, res) => {
  const file = req.params.file
  if (!/^[\w.-]+$/.test(file)) {
    res.status(400).end()
    return
  }
  const full = resolve(UPLOAD_DIR, file)
  if (!full.startsWith(`${UPLOAD_DIR}${sep}`) || !existsSync(full)) {
    res.status(404).end()
    return
  }
  res.sendFile(full)
})

function imageExt(buf: Buffer, type: string) {
  if (type === 'image/png' && buf.length >= 8 && buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png'
  if (type === 'image/jpeg' && buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg'
  if (type === 'image/gif' && buf.length >= 6 && buf.subarray(0, 4).toString('ascii') === 'GIF8') return 'gif'
  if (type === 'image/webp' && buf.length >= 12 && buf.subarray(0, 4).toString('ascii') === 'RIFF' && buf.subarray(8, 12).toString('ascii') === 'WEBP') return 'webp'
  return null
}

function sanitizeTaskImages(task: Task): Task {
  const next = { ...task }
  if (Array.isArray(task?.images)) {
    const images = task.images
      .filter((image) => image && /^\/api\/uploads\/[\w.-]+$/.test(image.url))
      .slice(0, 6)
      .map((image) => ({
        id: String(image.id ?? '').slice(0, 40),
        name: String(image.name ?? '').slice(0, 80),
        url: image.url,
      }))
    if (images.length) next.images = images
    else delete next.images
  }
  if (Array.isArray(task?.comments)) {
    const comments = task.comments
      .filter((item) => item && typeof item.content === 'string' && item.content.trim())
      .slice(-100)
      .map((item) => ({
        id: String(item.id ?? '').slice(0, 40),
        author: String(item.author ?? '成员').slice(0, 40),
        content: item.content.trim().slice(0, 2000),
        createdAt: String(item.createdAt ?? '').slice(0, 40),
      }))
    if (comments.length) next.comments = comments
    else delete next.comments
  }
  return next
}

/* ── 设置 ───────────────────────────────────────────── */

app.put('/api/settings', (req, res) => {
  const current = getSettings()
  const body = req.body ?? {}

  const next: Settings = {
    channel: body.channel === 'generic' ? 'generic' : 'feishu',
    webhookUrl: typeof body.webhookUrl === 'string' ? body.webhookUrl.trim() : current.webhookUrl,
    schedule: {
      enabled: Boolean(body.schedule?.enabled),
      weekday: clampInt(body.schedule?.weekday, 0, 6, current.schedule.weekday),
      hour: clampInt(body.schedule?.hour, 0, 23, current.schedule.hour),
      minute: clampInt(body.schedule?.minute, 0, 59, current.schedule.minute),
    },
    updatedAt: null,
  }

  const saved = saveSettings(next)
  applySchedule()
  res.json({
    channel: saved.channel,
    webhookConfigured: Boolean(saved.webhookUrl),
    webhookHint: maskWebhook(saved.webhookUrl),
    schedule: saved.schedule,
    updatedAt: saved.updatedAt,
  })
})

function clampInt(value: unknown, min: number, max: number, fallback: number) {
  const n = Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

app.put('/api/projects', (req, res) => {
  const projects = req.body?.projects
  if (!Array.isArray(projects)) {
    res.status(400).json({ error: 'projects 必须是数组' })
    return
  }
  saveProjects(projects)
  res.json({ ok: true, count: projects.length })
})

/* ── 周报生成与推送 ──────────────────────────────────── */

app.post('/api/report/preview', (req, res) => {
  const project = resolveProject(req.body?.projectId)
  if (!project) {
    res.status(404).json({ error: '项目不存在' })
    return
  }
  const clock = makeClock(project.createdAt)
  const week = Number(req.body?.week ?? clock.current)
  const tasks = tasksOf(project.id)
  const settings = getSettings()
  res.json({
    week,
    markdown: reportMarkdown(week, tasks, clock.at, project),
    card: buildFeishuCard(week, tasks, clock.at, project.name),
    channel: settings.channel,
  })
})

app.post('/api/report/send', async (req, res) => {
  const dryRun = Boolean(req.body?.dryRun)
  const triggeredBy: 'manual' | 'schedule' | 'test' = req.body?.triggeredBy ?? 'manual'
  const project = resolveProject(req.body?.projectId)
  if (!project) {
    res.status(404).json({ error: '项目不存在' })
    return
  }
  const clock = makeClock(project.createdAt)
  const week = Number(req.body?.week ?? clock.current)

  try {
    const result = await sendReport(week, { dryRun, triggeredBy, projectId: project.id })
    res.status(result.ok ? 200 : 502).json(result)
  } catch (error) {
    res.status(500).json({ ok: false, detail: error instanceof Error ? error.message : '发送失败' })
  }
})

function resolveProject(id: unknown) {
  const projects = getProjects()
  if (typeof id === 'string' && id) return projects.find((project) => project.id === id)
  return projects[0]
}

function tasksOf(projectId: string) {
  return getTasks().filter((task) => task.projectId === projectId)
}

interface SendOptions {
  dryRun: boolean
  triggeredBy: 'manual' | 'schedule' | 'test'
  projectId: string
}

async function sendReport(week: number, { dryRun, triggeredBy, projectId }: SendOptions) {
  const settings = getSettings()
  const project = getProjects().find((item) => item.id === projectId)
  if (!project) throw new Error('项目不存在')
  const tasks = tasksOf(project.id)
  const clock = makeClock(project.createdAt)
  const stamp = new Date().toISOString()
  const fileName = `${project.code}-week-${week}-${stamp.replace(/[:.]/g, '-')}`

  const payload =
    settings.channel === 'feishu'
      ? buildFeishuCard(week, tasks, clock.at, project.name)
      : buildGenericPayload(reportMarkdown(week, tasks, clock.at, project), week)

  if (dryRun || !settings.webhookUrl) {
    const path = writeOutbox(fileName, payload)
    const detail = dryRun
      ? `试运行：已写入 ${path.replace(process.cwd() + '/', '')}`
      : `未配置 Webhook，已落盘到 ${path.replace(process.cwd() + '/', '')}`
    const delivery = {
      id: fileName,
      at: stamp,
      week,
      channel: settings.channel,
      mode: 'outbox' as const,
      ok: true,
      detail,
      triggeredBy,
    }
    addDelivery(delivery)
    return { ok: true, mode: 'outbox' as const, detail, delivery }
  }

  const response = await fetch(settings.webhookUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(10_000),
  })

  const text = await response.text()
  let ok = response.ok
  let detail = `HTTP ${response.status}`

  try {
    const json = JSON.parse(text)
    const code = json.code ?? json.StatusCode ?? json.status_code
    if (code !== undefined && Number(code) !== 0) {
      ok = false
      detail = `网关返回 code=${code}：${json.msg ?? json.StatusMessage ?? ''}`
    } else if (ok) {
      detail = '发送成功'
    }
  } catch {
    if (ok) detail = '发送成功（响应非 JSON）'
  }

  if (!ok) detail = `${detail}${text ? ` · ${text.slice(0, 120)}` : ''}`

  const delivery = {
    id: fileName,
    at: stamp,
    week,
    channel: settings.channel,
    mode: 'webhook' as const,
    ok,
    detail,
    triggeredBy,
  }
  addDelivery(delivery)
  return { ok, mode: 'webhook' as const, detail, delivery }
}

/* ── 定时任务 ───────────────────────────────────────── */

let job: ReturnType<typeof cron.schedule> | null = null

function applySchedule() {
  const { schedule } = getSettings()
  job?.stop()
  job = null

  if (!schedule.enabled) {
    console.log('[cron] 自动推送未开启')
    return
  }

  const expr = `${schedule.minute} ${schedule.hour} * * ${schedule.weekday}`

  try {
    job = cron.schedule(
      expr,
    async () => {
      console.log('[cron] 触发周报推送', new Date().toISOString())
      try {
        for (const project of getProjects()) {
          const current = makeClock(project.createdAt).current
          const result = await sendReport(current, { dryRun: false, triggeredBy: 'schedule', projectId: project.id })
          console.log(`[cron] ${project.code}：`, result.detail)
        }
      } catch (error) {
        console.error('[cron] 发送失败：', error)
      }
    },
      { timezone: TZ },
    )
    console.log(`[cron] 已排期 ${expr}（${TZ}）`)
  } catch (error) {
    console.warn('[cron] 排期失败：', error)
  }
}

/* ── 静态资源（构建后使用） ──────────────────────────── */

const dist = join(process.cwd(), 'dist')
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(dist, 'index.html')))
}

app.use((error: { type?: string; status?: number }, _req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (error?.type === 'entity.too.large' || error?.status === 413) {
    res.status(413).json({ error: '单张图片不能超过 8MB' })
    return
  }
  next(error)
})

app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}`)
  applySchedule()
})
