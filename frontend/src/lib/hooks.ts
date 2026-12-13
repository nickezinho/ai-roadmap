import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'

export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback((notify: () => void) => {
    const media = window.matchMedia(query)
    media.addEventListener('change', notify)
    return () => media.removeEventListener('change', notify)
  }, [query])
  return useSyncExternalStore(subscribe, () => window.matchMedia(query).matches)
}

export function usePageTitle(title: string | undefined): void {
  useEffect(() => {
    document.title = title ? `${title} · AI Forge` : 'AI Forge'
  }, [title])
}

/** Nada aparece nos primeiros 200 ms, para o esqueleto não piscar (SCREENS.md, seção 2). */
export function useDelayed(ms = 200): boolean {
  const [passed, setPassed] = useState(false)
  useEffect(() => {
    const id = setTimeout(() => setPassed(true), ms)
    return () => clearTimeout(id)
  }, [ms])
  return passed
}

export function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])
  return debounced
}
