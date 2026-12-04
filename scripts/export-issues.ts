import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const BASE_URL = process.env.ISSUE_BOARD_URL ?? 'http://47.120.1.217:18899'
const HEADER = [
  '编号',
  'id',
  '类型',
  '优先级',
  '状态',
  '标题',
  '创建时间',
  '更新时间',
  '评论数',
  '有截图',
  '描述',
  '解决方案',
]

function cell(value: unknown) {
  const text = value === null || value === undefined ? '' : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

async function main() {
  const response = await fetch(`${BASE_URL}/api/issues`, {
    signal: AbortSignal.timeout(15000),
    headers: { accept: 'application/json' },
  })
  if (!response.ok) throw new Error(`问题看板返回 ${response.status}`)

  // 导出走原始接口，保留描述与解决方案（展示用的列表接口会剥掉正文）
  const rows = (await response.json()) as Record<string, unknown>[]
  rows.sort((a, b) => Number(a.seq ?? a.id) - Number(b.seq ?? b.id))

  const lines = [
    HEADER.join(','),
    ...rows.map((row) =>
      [
        row.seq ?? row.id,
        row.id,
        row.itype,
        row.priority,
        row.status,
        row.title,
        row.created_at,
        row.updated_at,
        row.comment_count ?? 0,
        row.cover ? 'Y' : '',
        row.description ?? '',
        row.solution ?? '',
      ]
        .map(cell)
        .join(','),
    ),
  ]

  const dir = join(process.cwd(), 'data', 'exports')
  mkdirSync(dir, { recursive: true })
  const file = join(dir, `issues-${new Date().toISOString().slice(0, 10)}.csv`)
  writeFileSync(file, '\uFEFF' + lines.join('\n'), 'utf8')

  const bytes = Buffer.byteLength(lines.join('\n'), 'utf8')
  console.log(`导出 ${rows.length} 条（${(bytes / 1024).toFixed(0)} KB）→ ${file.replace(process.cwd() + '/', '')}`)
}

main().catch((error) => {
  console.error('导出失败：', error instanceof Error ? error.message : error)
  process.exit(1)
})
