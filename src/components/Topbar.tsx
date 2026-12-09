import { ChevronLeft, ChevronRight, Search } from 'lucide-react'
import type { Week } from '../data/types'
import { cn } from '../lib/utils'
import { ThemeToggle } from './ThemeToggle'

export function Topbar({
  title,
  subtitle,
  week,
  onPrev,
  onNext,
  canPrev,
  canNext,
  query,
  onQuery,
  right,
}: {
  title: string
  subtitle: string
  week: Week
  onPrev: () => void
  onNext: () => void
  canPrev: boolean
  canNext: boolean
  query?: string
  onQuery?: (v: string) => void
  right?: React.ReactNode
}) {
  return (
    <header className="sticky top-0 z-30 flex h-[74px] items-center gap-6 border-b border-line/60 bg-canvas/65 px-8 backdrop-blur-xl">
      <div className="min-w-0">
        <h1 className="truncate text-[19px] font-medium tracking-[-0.02em] text-ink">{title}</h1>
        <p className="mt-0.5 truncate text-[11.5px] text-faint">{subtitle}</p>
      </div>

      <div className="ml-auto flex items-center gap-2.5">
        <ThemeToggle />
        {onQuery && (
          <label className="group hidden h-9 w-[196px] items-center gap-2 rounded-full border border-line/80 bg-veil/[0.022] px-3 transition-colors focus-within:border-copper/45 md:flex">
            <Search className="h-3.5 w-3.5 shrink-0 text-faint" strokeWidth={1.9} />
            <input
              id="task-search"
              value={query}
              onChange={(e) => onQuery(e.target.value)}
              placeholder="搜索标题 / 编号"
              className="w-full bg-transparent text-[12px] text-ink outline-none placeholder:text-faint"
            />
            <kbd className="rounded border border-line/80 px-1 py-[1px] font-mono text-[9px] text-faint">⌘K</kbd>
          </label>
        )}

        <div className="flex items-center gap-0.5 rounded-full border border-line/80 bg-veil/[0.022] p-1">
          <button
            onClick={onPrev}
            disabled={!canPrev}
            aria-label="上一周"
            className={cn(
              'focus-ring grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-veil/[0.06] hover:text-ink',
              !canPrev && 'pointer-events-none opacity-25',
            )}
          >
            <ChevronLeft className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
          <div className="px-2 text-center leading-none">
            <div className="num text-[11.5px] text-ink">{week.label}</div>
            <div className="mt-1 font-mono text-[9px] tracking-wide text-faint">{week.range}</div>
          </div>
          <button
            onClick={onNext}
            disabled={!canNext}
            aria-label="下一周"
            className={cn(
              'focus-ring grid h-7 w-7 place-items-center rounded-full text-muted transition-colors hover:bg-veil/[0.06] hover:text-ink',
              !canNext && 'pointer-events-none opacity-25',
            )}
          >
            <ChevronRight className="h-3.5 w-3.5" strokeWidth={2.2} />
          </button>
        </div>

        {right}
      </div>
    </header>
  )
}
