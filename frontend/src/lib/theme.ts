import type { Preferences } from '@/api/types'

/** Mesmas chaves de public/theme.js, que aplica tudo antes da primeira pintura. */
const store = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value)
  } catch {
    // Sem armazenamento, vale só nesta visita.
  }
}
const systemLight = () => window.matchMedia('(prefers-color-scheme: light)')

let current: Preferences['theme'] = 'dark'
export function applyTheme(theme: Preferences['theme']): void {
  current = theme
  document.documentElement.dataset.theme = theme === 'system' ? (systemLight().matches ? 'light' : 'dark') : theme
  store('aiforge.theme', theme)
}

/** Acompanha o sistema enquanto a preferência for "Sistema". */
export function watchSystemTheme(): () => void {
  const media = systemLight()
  const update = () => {
    if (current === 'system') applyTheme('system')
  }
  media.addEventListener('change', update)
  return () => media.removeEventListener('change', update)
}

export function applyMotion(motion: Preferences['motion']): void {
  if (motion === 'reduced') document.documentElement.dataset.motion = 'reduced'
  else delete document.documentElement.dataset.motion
  store('aiforge.motion', motion)
}

export const prefersReducedMotion = () =>
  document.documentElement.dataset.motion === 'reduced' || window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Duração de câmera do roadmap (`--dur-slow`), que o CSS não alcança. */
export const cameraDuration = () => (prefersReducedMotion() ? 0 : 240)
