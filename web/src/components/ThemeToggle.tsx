'use client'

import { useSyncExternalStore } from 'react'
import { messages as m } from '@/lib/i18n'
import { AutoIcon, MoonIcon, SunIcon } from './Icons'
import { THEME_KEY, THEMES, type Theme } from '@/lib/theme'

const ICONS = { system: AutoIcon, light: SunIcon, dark: MoonIcon }
const listeners = new Set<() => void>()
const subscribe = (listener: () => void) => { listeners.add(listener); return () => listeners.delete(listener) }
const read = (): Theme => (document.documentElement.dataset.theme as Theme | undefined) ?? 'system'

function choose(theme: Theme) {
  if (theme === 'system') delete document.documentElement.dataset.theme
  else document.documentElement.dataset.theme = theme
  try { localStorage.setItem(THEME_KEY, theme) } catch { /* private mode: keep it for this visit */ }
  listeners.forEach((listener) => listener())
}

export function ThemeToggle() {
  const current = useSyncExternalStore(subscribe, read, () => 'system' as Theme)
  return (
    <div role="group" aria-label={m.theme.label} className="flex rounded-full border border-line bg-surface p-1">
      {THEMES.map((theme) => {
        const Icon = ICONS[theme]
        return (
          <button key={theme} type="button" aria-label={m.theme[theme]} title={m.theme[theme]} aria-pressed={current === theme} onClick={() => choose(theme)}
            className="cursor-pointer rounded-full p-1.5 text-muted aria-pressed:bg-brand aria-pressed:text-on-brand">
            <Icon className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
