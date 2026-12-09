export const THEME_STORAGE_KEY = 'task-pulse.theme'

export type Theme = 'dark' | 'light'

export const tone = {
  copper: 'var(--color-copper)',
  copperSoft: 'var(--color-copper-soft)',
  mint: 'var(--color-mint)',
  rose: 'var(--color-rose)',
  sand: 'var(--color-sand)',
  sky: 'var(--color-sky)',
  ink: 'var(--color-ink)',
  muted: 'var(--color-muted)',
  faint: 'var(--color-faint)',
  track: 'var(--color-track)',
  surface: 'var(--color-surface)',
} as const

export function readTheme(): Theme {
  if (typeof document !== 'undefined') {
    const current = document.documentElement.dataset.theme
    if (current === 'light' || current === 'dark') return current
  }
  try {
    const stored = localStorage.getItem(THEME_STORAGE_KEY)
    if (stored === 'light' || stored === 'dark') return stored
  } catch {
    /* private mode */
  }
  return 'dark'
}

export function applyTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme
  document.documentElement.style.colorScheme = theme
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme)
  } catch {
    /* private mode */
  }
}
