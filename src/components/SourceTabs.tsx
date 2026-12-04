import type { SourceMeta } from '../lib/api'
import { cn } from '../lib/utils'

export function SourceTabs({
  sources,
  value,
  onChange,
}: {
  sources: SourceMeta[]
  value: string
  onChange: (key: string) => void
}) {
  if (sources.length === 0) {
    return (
      <span className="font-mono text-[10px] text-faint">
        没有本地数据源 · <code>pnpm import:issues</code>
      </span>
    )
  }
  return (
    <div className="flex items-center gap-1 rounded-full border border-line/80 bg-white/[0.022] p-0.5">
      {sources.map((item) => (
        <button
          key={item.key}
          onClick={() => onChange(item.key)}
          className={cn(
            'focus-ring flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] transition-colors',
            value === item.key ? 'bg-white/[0.07] text-ink' : 'text-faint hover:text-muted',
          )}
        >
          {item.label}
          <span className="font-mono text-[9.5px] text-faint">{item.counts.issues}</span>
        </button>
      ))}
    </div>
  )
}
