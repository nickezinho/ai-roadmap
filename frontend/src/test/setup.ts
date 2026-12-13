import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { resetRoadmapSession } from '@/pages/roadmap/session'

/** O jsdom não mede layout: estes substitutos só dão um tamanho fixo ao canvas do React Flow. */
class FakeResizeObserver implements ResizeObserver {
  private readonly callback: ResizeObserverCallback
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback
  }
  observe(target: Element) {
    this.callback([{ target, contentRect: { width: 1000, height: 700 } } as ResizeObserverEntry], this)
  }
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = FakeResizeObserver
Object.defineProperties(HTMLElement.prototype, { offsetWidth: { configurable: true, value: 1000 }, offsetHeight: { configurable: true, value: 700 } })
class FakeMatrix {
  m22 = 1
}
globalThis.DOMMatrixReadOnly ??= FakeMatrix as unknown as typeof DOMMatrixReadOnly
globalThis.CSS ??= {} as typeof CSS
globalThis.CSS.escape ??= (text: string) => text
Element.prototype.scrollIntoView ??= () => {}
window.scrollTo = () => {}

/** Tela larga por padrão; `setViewport(375)` nos testes de celular. */
let viewport = 1400
export const setViewport = (width: number) => void (viewport = width)
window.matchMedia = (query: string) => {
  const min = /min-width: (\d+)px/.exec(query)?.[1]
  return { matches: min ? viewport >= Number(min) : false, media: query, addEventListener() {}, removeEventListener() {} } as unknown as MediaQueryList
}

beforeEach(() => {
  viewport = 1400
  localStorage.clear()
  sessionStorage.clear()
  resetRoadmapSession()
  document.documentElement.dataset.theme = 'dark'
})
afterEach(cleanup)
