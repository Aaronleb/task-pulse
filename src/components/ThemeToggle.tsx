import { useState } from 'react'
import { Moon, Sun } from 'lucide-react'
import { applyTheme, readTheme, type Theme } from '../lib/theme'

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(() => readTheme())
  const isDark = theme === 'dark'
  const label = isDark ? '切换到白天模式' : '切换到深色模式'

  const toggle = () => {
    const next: Theme = isDark ? 'light' : 'dark'
    applyTheme(next)
    setTheme(next)
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      aria-pressed={!isDark}
      className="focus-ring grid h-9 w-9 place-items-center rounded-full border border-line/80 bg-veil/[0.03] text-muted transition-colors hover:bg-veil/[0.08] hover:text-ink"
    >
      {isDark ? <Sun className="h-3.5 w-3.5" strokeWidth={1.9} /> : <Moon className="h-3.5 w-3.5" strokeWidth={1.9} />}
    </button>
  )
}
