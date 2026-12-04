import express from 'express'
import cron from 'node-cron'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { reportMarkdown } from '../src/data/derive'
import { CURRENT_WEEK } from '../src/data/mock'
import { buildFeishuCard, buildGenericPayload } from './feishu'
import { fetchIssues, summarize, weekIssueLine } from './issues'
import { issueDetail, issuesOf, listSources, loadSource } from './sources'
import {
  addDelivery,
  getDeliveries,
  getSettings,
  getTasks,
  maskWebhook,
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
  saveTasks(tasks)
  res.json({ ok: true, count: tasks.length })
})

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

/* ── 周报生成与推送 ──────────────────────────────────── */

app.get('/api/projects', (_req, res) => {
  res.json({ sources: listSources() })
})

app.get('/api/issues', async (req, res) => {
  const key = typeof req.query.source === 'string' ? req.query.source : listSources()[0]?.key

  if (key) {
    const source = loadSource(key)
    if (source) {
      const issues = issuesOf(source)
      res.json({ issues, summary: { ...summarize(issues), source: source.meta.remote, label: source.meta.label } })
      return
    }
  }

  // 没有本地快照时退回线上只读
  try {
    const issues = await fetchIssues()
    res.json({ issues, summary: summarize(issues) })
  } catch (error) {
    res.status(502).json({ error: error instanceof Error ? error.message : '问题看板不可用' })
  }
})

app.get('/api/issues/:seq', (req, res) => {
  const key = typeof req.query.source === 'string' ? req.query.source : listSources()[0]?.key
  const source = key ? loadSource(key) : null
  if (!source) {
    res.status(404).json({ error: '没有本地数据源，先跑 pnpm import:issues' })
    return
  }
  const detail = issueDetail(source, Number(req.params.seq))
  if (!detail) {
    res.status(404).json({ error: '问题不存在' })
    return
  }
  res.json(detail)
})

app.post('/api/report/preview', async (req, res) => {
  const week = Number(req.body?.week ?? CURRENT_WEEK)
  const tasks = getTasks()
  const settings = getSettings()
  res.json({
    week,
    markdown: reportMarkdown(
      week,
      tasks,
      await issueDigest(week, typeof req.body?.source === 'string' ? req.body.source : undefined),
    ),
    card: buildFeishuCard(week, tasks),
    channel: settings.channel,
  })
})

app.post('/api/report/send', async (req, res) => {
  const week = Number(req.body?.week ?? CURRENT_WEEK)
  const dryRun = Boolean(req.body?.dryRun)
  const triggeredBy: 'manual' | 'schedule' | 'test' = req.body?.triggeredBy ?? 'manual'

  try {
    const result = await sendReport(week, {
      dryRun,
      triggeredBy,
      source: typeof req.body?.source === 'string' ? req.body.source : undefined,
    })
    res.status(result.ok ? 200 : 502).json(result)
  } catch (error) {
    res.status(500).json({ ok: false, detail: error instanceof Error ? error.message : '发送失败' })
  }
})

interface SendOptions {
  dryRun: boolean
  triggeredBy: 'manual' | 'schedule' | 'test'
  source?: string
}

async function sendReport(week: number, { dryRun, triggeredBy, source }: SendOptions) {
  const settings = getSettings()
  const tasks = getTasks()
  const stamp = new Date().toISOString()
  const fileName = `week-${week}-${stamp.replace(/[:.]/g, '-')}`

  const digest = await issueDigest(week, source)
  const payload =
    settings.channel === 'feishu'
      ? buildFeishuCard(week, tasks, digest)
      : buildGenericPayload(reportMarkdown(week, tasks, digest), week)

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

/* ── 问题看板（只读） ───────────────────────────────── */

async function issueDigest(week: number, key?: string) {
  try {
    const local = key ? loadSource(key) : loadSource(listSources()[0]?.key ?? '')
    const issues = local ? issuesOf(local) : await fetchIssues()
    return weekIssueLine(summarize(issues), week)
  } catch (error) {
    console.warn('[issues] 取数失败，周报将跳过线上问题段落：', error instanceof Error ? error.message : error)
    return undefined
  }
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
        const result = await sendReport(CURRENT_WEEK, { dryRun: false, triggeredBy: 'schedule' })
        console.log('[cron] 结果：', result.detail)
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

app.listen(PORT, () => {
  console.log(`[server] http://localhost:${PORT}`)
  applySchedule()
})
