import { type KeyboardEvent, type PointerEvent } from 'react'
import { clamp, snap, tidy } from './numbers'
import type { Scale } from './scale'

interface DragPointProps {
  scale: Scale
  /** O que o ponto controla, como "Ponta de u". */
  label: string
  value: readonly [number, number]
  /** Limite de cada coordenada. */
  limit: readonly [number, number]
  limitY?: readonly [number, number]
  step?: number
  fineStep?: number
  /** `x`: o ponto só anda na horizontal, e todas as setas mudam x. */
  axis?: 'both' | 'x'
  valueText: string
  shape?: 'circle' | 'square'
  onMove: (value: [number, number]) => void
}

const KEYS: Record<string, readonly [number, number]> = {
  ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1],
}

/** Ponto arrastável sobre um `Plot`. É um botão HTML: recebe foco e anda com as setas do teclado. */
export function DragPoint({ scale, label, value, limit, limitY = limit, step = 0.5, fineStep = 0.1, axis = 'both', valueText, shape = 'circle', onMove }: DragPointProps) {
  if (!scale.contains(value[0], value[1])) return null

  const commit = (x: number, y: number) => {
    const next: [number, number] = [clamp(x, limit[0], limit[1]), clamp(y, limitY[0], limitY[1])]
    if (next[0] !== value[0] || (axis === 'both' && next[1] !== value[1])) onMove(next)
  }
  const onPointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button === 0) event.currentTarget.setPointerCapture?.(event.pointerId)
  }
  const onPointerMove = (event: PointerEvent<HTMLButtonElement>) => {
    if (!event.currentTarget.hasPointerCapture?.(event.pointerId)) return
    const box = event.currentTarget.parentElement?.getBoundingClientRect()
    if (!box) return
    commit(snap(scale.invertX(event.clientX - box.left), step), snap(scale.invertY(event.clientY - box.top), step))
  }
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const direction = KEYS[event.key]
    if (!direction || event.ctrlKey || event.altKey || event.metaKey) return
    event.preventDefault()
    const size = event.shiftKey ? fineStep : step
    const dx = axis === 'x' ? direction[0] + direction[1] : direction[0]
    commit(tidy(value[0] + dx * size), tidy(value[1] + direction[1] * size))
  }
  return (
    <button
      type="button"
      aria-label={`${label}: ${valueText}. Arraste ou use as setas do teclado`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onKeyDown={onKeyDown}
      className="absolute grid size-7 -translate-1/2 touch-none cursor-grab place-items-center rounded-full active:cursor-grabbing pointer-coarse:size-11"
      style={{ left: scale.x(value[0]), top: scale.y(value[1]) }}
    >
      <span className={`block size-3.5 border-2 border-foreground bg-background ${shape === 'circle' ? 'rounded-full' : ''}`} />
    </button>
  )
}
