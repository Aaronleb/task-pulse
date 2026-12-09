import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Eye, EyeOff, Loader2, Send, X } from 'lucide-react'
import { WEEKDAYS, type PublicSettings } from '../lib/api'
import { cn } from '../lib/utils'

export function SettingsModal({
  open,
  onClose,
  settings,
  onSave,
  onTest,
}: {
  open: boolean
  onClose: () => void
  settings: PublicSettings | null
  onSave: (payload: { channel: 'feishu' | 'generic'; webhookUrl?: string; schedule: PublicSettings['schedule'] }) => Promise<void>
  onTest: () => Promise<string>
}) {
  const [channel, setChannel] = useState<'feishu' | 'generic'>(settings?.channel ?? 'feishu')
  const [webhookUrl, setWebhookUrl] = useState('')
  const [reveal, setReveal] = useState(false)
  const [schedule, setSchedule] = useState(
    settings?.schedule ?? { enabled: false, weekday: 5, hour: 17, minute: 30 },
  )
  const [busy, setBusy] = useState<'save' | 'test' | null>(null)
  const [message, setMessage] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)

  const save = async () => {
    setBusy('save')
    setMessage(null)
    try {
      await onSave({ channel, webhookUrl: webhookUrl.trim() || undefined, schedule })
      setMessage({ tone: 'ok', text: '已保存，定时任务已按新设置生效' })
      setWebhookUrl('')
    } catch (error) {
      setMessage({ tone: 'err', text: error instanceof Error ? error.message : '保存失败' })
    } finally {
      setBusy(null)
    }
  }

  const test = async () => {
    setBusy('test')
    setMessage(null)
    try {
      await onSave({ channel, webhookUrl: webhookUrl.trim() || undefined, schedule })
      setWebhookUrl('')
      const detail = await onTest()
      setMessage({ tone: 'ok', text: detail })
    } catch (error) {
      setMessage({ tone: 'err', text: error instanceof Error ? error.message : '测试发送失败' })
    } finally {
      setBusy(null)
    }
  }

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-[3px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed left-1/2 top-1/2 z-[61] w-[min(94vw,560px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_40px_120px_-40px_rgba(0,0,0,.45)]"
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: 6 }}
            transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          >
            <div className="flex items-start justify-between border-b border-line/70 px-6 py-4">
              <div>
                <h2 className="text-[15px] font-medium text-ink">推送设置</h2>
                <p className="mt-1 text-[11.5px] text-faint">配置周报自动发送到群，或手动推送到 Webhook</p>
              </div>
              <button
                onClick={onClose}
                aria-label="关闭"
                className="focus-ring grid h-7 w-7 place-items-center rounded-full text-faint transition-colors hover:bg-veil/[0.06] hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[62vh] space-y-5 overflow-y-auto px-6 py-5">
              <section>
                <div className="eyebrow mb-2">推送渠道</div>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { key: 'feishu', title: '飞书机器人', desc: '交互式卡片' },
                      { key: 'generic', title: '通用 Webhook', desc: '纯文本 Markdown' },
                    ] as const
                  ).map((option) => (
                    <button
                      key={option.key}
                      onClick={() => setChannel(option.key)}
                      className={cn(
                        'focus-ring rounded-[11px] border px-3 py-2.5 text-left transition-colors',
                        channel === option.key
                          ? 'border-copper/45 bg-copper/[0.08]'
                          : 'border-line/70 hover:border-line',
                      )}
                    >
                      <div className="flex items-center gap-1.5">
                        <span className="text-[12.5px] text-ink">{option.title}</span>
                        {channel === option.key && <Check className="h-3 w-3 text-copper" strokeWidth={3} />}
                      </div>
                      <div className="mt-0.5 text-[10.5px] text-faint">{option.desc}</div>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <div className="mb-2 flex items-center justify-between">
                  <span className="eyebrow">Webhook 地址</span>
                  {settings?.webhookConfigured && (
                    <span className="flex items-center gap-1.5 font-mono text-[9.5px] text-mint/80">
                      <span className="h-1 w-1 rounded-full bg-mint" /> 已配置
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 rounded-[10px] border border-line/80 bg-veil/[0.022] px-3 transition-colors focus-within:border-copper/45">
                  <input
                    type={reveal ? 'text' : 'password'}
                    value={webhookUrl}
                    onChange={(e) => setWebhookUrl(e.target.value)}
                    placeholder={
                      settings?.webhookConfigured
                        ? `已保存：${settings.webhookHint}（留空则不修改）`
                        : 'https://open.feishu.cn/open-apis/bot/v2/hook/…'
                    }
                    className="h-9 w-full bg-transparent text-[12px] text-ink outline-none placeholder:text-faint/80"
                  />
                  <button
                    onClick={() => setReveal((v) => !v)}
                    className="text-faint transition-colors hover:text-muted"
                    aria-label="显示或隐藏"
                  >
                    {reveal ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-faint/80">
                  地址只保存在服务端 <code className="font-mono">data/settings.json</code>，不会下发给浏览器。
                </p>
              </section>

              <section>
                <div className="mb-2 flex items-center justify-between">
                  <span className="eyebrow">定时推送</span>
                  <button
                    onClick={() => setSchedule((s) => ({ ...s, enabled: !s.enabled }))}
                    className={cn(
                      'relative h-[20px] w-[36px] rounded-full transition-colors',
                      schedule.enabled ? 'bg-copper' : 'bg-track',
                    )}
                    aria-label="开启或关闭定时推送"
                  >
                    <span
                      className={cn(
                        'absolute top-[2px] h-[16px] w-[16px] rounded-full bg-surface shadow-[0_1px_2px_rgba(40,24,12,.25)] transition-all',
                        schedule.enabled ? 'left-[18px]' : 'left-[2px]',
                      )}
                    />
                  </button>
                </div>
                <div className={cn('grid grid-cols-3 gap-2 transition-opacity', !schedule.enabled && 'opacity-40')}>
                  <Field label="星期">
                    <select
                      value={schedule.weekday}
                      disabled={!schedule.enabled}
                      onChange={(e) => setSchedule((s) => ({ ...s, weekday: Number(e.target.value) }))}
                      className="h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 text-[12px] text-ink outline-none"
                    >
                      {WEEKDAYS.map((label, index) => (
                        <option key={label} value={index}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="小时">
                    <select
                      value={schedule.hour}
                      disabled={!schedule.enabled}
                      onChange={(e) => setSchedule((s) => ({ ...s, hour: Number(e.target.value) }))}
                      className="h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 text-[12px] text-ink outline-none"
                    >
                      {Array.from({ length: 24 }, (_, i) => (
                        <option key={i} value={i}>
                          {`${i}`.padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                  </Field>
                  <Field label="分钟">
                    <select
                      value={schedule.minute}
                      disabled={!schedule.enabled}
                      onChange={(e) => setSchedule((s) => ({ ...s, minute: Number(e.target.value) }))}
                      className="h-9 w-full rounded-[9px] border border-line/80 bg-raised px-2.5 text-[12px] text-ink outline-none"
                    >
                      {[0, 15, 30, 45].map((m) => (
                        <option key={m} value={m}>
                          {`${m}`.padStart(2, '0')}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>
                <p className="mt-1.5 text-[10.5px] text-faint/80">
                  时区 Asia/Shanghai，按服务器时钟触发；未配置 Webhook 时会落盘到 data/outbox。
                </p>
              </section>

              {message && (
                <div
                  className={cn(
                    'flex items-start gap-2 rounded-[9px] border px-3 py-2 text-[11.5px]',
                    message.tone === 'ok'
                      ? 'border-mint/25 bg-mint/[0.07] text-mint/85'
                      : 'border-rose/25 bg-rose/[0.07] text-rose/85',
                  )}
                >
                  {message.text}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 border-t border-line/70 px-6 py-4">
              <button
                onClick={test}
                disabled={busy !== null}
                className="focus-ring flex h-9 items-center gap-1.5 rounded-full border border-line px-3.5 text-[12px] text-muted transition-colors hover:text-ink disabled:opacity-40"
              >
                {busy === 'test' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                保存并测试
              </button>
              <div className="ml-auto flex items-center gap-2">
                <button
                  onClick={onClose}
                  className="focus-ring h-9 rounded-full px-3.5 text-[12.5px] text-muted transition-colors hover:text-ink"
                >
                  取消
                </button>
                <button
                  onClick={save}
                  disabled={busy !== null}
                  className="focus-ring flex h-9 items-center gap-1.5 rounded-full bg-copper px-4 text-[12.5px] font-medium text-on-copper transition-all hover:brightness-110 disabled:opacity-50"
                >
                  {busy === 'save' && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  保存
                </button>
              </div>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-1.5 text-[10.5px] text-faint">{label}</div>
      {children}
    </div>
  )
}
