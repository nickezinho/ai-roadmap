import { useCallback, useState } from 'react'

/**
 * Largura real do elemento, em px. O gráfico é desenhado nessa largura, e não ampliado por viewBox,
 * para que o texto dos eixos continue legível em 320 px.
 */
export function useWidth(initial: number): [(node: HTMLElement | null) => (() => void) | undefined, number] {
  const [width, setWidth] = useState(initial)
  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return undefined
    const measure = () => {
      if (node.clientWidth > 0) setWidth(node.clientWidth)
    }
    measure()
    if (typeof ResizeObserver === 'undefined') return undefined
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width]
}
