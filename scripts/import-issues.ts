import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

/**
 * 把线上「问题看板」的两个库整份导入本地 data/sources/。
 * 依赖本机 ssh 免密登录；数据库密码只从环境变量读，不落盘。
 *
 *   ISSUE_DB_PASS='...' pnpm import:issues
 *   ISSUE_DB_PASS='...' ISSUE_SSH_HOST=aaron ISSUE_DB_USER=root pnpm import:issues
 */

interface SourceConfig {
  key: string
  label: string
  database: string
  remotePort: number
}

const SOURCES: SourceConfig[] = [
  { key: 'issue_board', label: '明睿系统 · 主站', database: 'issue_board', remotePort: 18899 },
  { key: 'issue_board_18898', label: '明睿系统 · 克隆库', database: 'issue_board_18898', remotePort: 18898 },
]

const SSH_HOST = process.env.ISSUE_SSH_HOST ?? 'aaron'
const DB_USER = process.env.ISSUE_DB_USER ?? 'root'
const DB_PASS = process.env.ISSUE_DB_PASS ?? ''
const REMOTE_CNF = '/tmp/.tp_import.cnf'

function remote(command: string) {
  return execFileSync('ssh', ['-o', 'BatchMode=yes', '-o', 'ConnectTimeout=10', SSH_HOST, command], {
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  })
}

function sqlJson(db: string, table: string, fields: string, orderBy: string) {
  const objects = fields
    .split(',')
    .map((f) => f.trim())
    .map((f) => `"${f}", ${f}`)
    .join(', ')
  return `SELECT JSON_ARRAYAGG(JSON_OBJECT(${objects})) FROM (SELECT * FROM ${db}.${table} ORDER BY ${orderBy}) t`
}

/** 远端导出到临时文件，再 scp 回来读——避免大 JSON 走 stdout。 */
function pullTable(db: string, table: string, fields: string, orderBy: string, workDir: string) {
  const name = `${db}__${table}`
  const remoteFile = `/tmp/${name}.json`
  const localFile = join(workDir, `${name}.json`)
  const query = sqlJson(db, table, fields, orderBy)

  remote(
    [
      `mysql --defaults-extra-file=${REMOTE_CNF} --batch --raw --default-character-set=utf8mb4`,
      `-N -e ${JSON.stringify(query)} > ${remoteFile}`,
      `&& test -s ${remoteFile}`,
    ].join(' '),
  )

  execFileSync('scp', ['-q', '-o', 'BatchMode=yes', `${SSH_HOST}:${remoteFile}`, localFile], {
    maxBuffer: 32 * 1024 * 1024,
  })
  remote(`rm -f ${remoteFile}`)

  const raw = readFileSync(localFile, 'utf8').trim()
  if (!raw || raw === 'NULL') return []
  return JSON.parse(raw) as Record<string, unknown>[]
}

function main() {
  if (!DB_PASS) {
    console.error('缺少 ISSUE_DB_PASS 环境变量（只在导入时读取，不写入任何文件）')
    process.exit(1)
  }

  const workDir = mkdtempSync(join(tmpdir(), 'task-pulse-import-'))
  const outDir = join(process.cwd(), 'data', 'sources')
  mkdirSync(outDir, { recursive: true })

  remote(
    `umask 077 && printf '%s\\n' '[client]' 'user=${DB_USER}' 'password=${DB_PASS}' > ${REMOTE_CNF}`,
  )

  try {
    for (const source of SOURCES) {
      const started = Date.now()
      const issues = pullTable(
        source.database,
        'issues',
        'id,seq,title,status,priority,itype,description,solution,created_at,updated_at',
        'id',
        workDir,
      )
      const comments = pullTable(
        source.database,
        'comments',
        'id,issue_id,author,content,created_at',
        'issue_id,id',
        workDir,
      )
      const attachments = pullTable(
        source.database,
        'attachments',
        'id,issue_id,filename,filepath,created_at',
        'issue_id,id',
        workDir,
      )

      const payload = {
        meta: {
          key: source.key,
          label: source.label,
          database: source.database,
          remote: `http://47.120.1.217:${source.remotePort}`,
          importedAt: new Date().toISOString(),
          counts: { issues: issues.length, comments: comments.length, attachments: attachments.length },
        },
        issues,
        comments,
        attachments,
      }

      const text = JSON.stringify(payload)
      writeFileSync(join(outDir, `${source.key}.json`), JSON.stringify(payload, null, 2))
      console.log(
        `${source.label.padEnd(18)} ${String(issues.length).padStart(3)} 问题 · ` +
          `${String(comments.length).padStart(3)} 评论 · ${String(attachments.length).padStart(2)} 附件 · ` +
          `${(Buffer.byteLength(text, 'utf8') / 1024).toFixed(0)} KB · ${Date.now() - started}ms`,
      )
    }
  } finally {
    remote(`rm -f ${REMOTE_CNF}`)
  }

  console.log(`\n写入 ${outDir.replace(process.cwd() + '/', '')}/（已 gitignore）`)
}

main()
