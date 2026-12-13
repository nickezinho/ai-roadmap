import type { Node } from '@xyflow/react'
import { createContext } from 'react'
import type { RoadmapNode } from '@/api/types'
import { percent } from '@/lib/format'
import { CATEGORIES, CONTENT_STATUS, STATES } from '@/lib/labels'
import { NODE_H } from './layout'

export interface NodeHandlers { onSelect: (slug: string) => void; onToggle: (slug: string) => void; onFocus: (slug: string) => void }
export const NodeActions = createContext<NodeHandlers>({ onSelect: () => {}, onToggle: () => {}, onFocus: () => {} })

export interface ModuleNodeData extends Record<string, unknown> {
  module: RoadmapNode
  open: boolean
  selected: boolean
  recommended: boolean
  dim: boolean
  tabbable: boolean
}
export type ModuleFlowNode = Node<ModuleNodeData, 'module'>

export const SHOWN = 8
const ROW = 28
export const nodeHeight = (module: RoadmapNode, open: boolean) =>
  open ? NODE_H + 10 + ROW * (Math.min(SHOWN, Math.max(1, module.lessons.length)) + (module.lessons.length > SHOWN ? 1 : 0)) : NODE_H

export function nodeName(module: RoadmapNode, recommended: boolean): string {
  const progress = module.state === 'in_progress' ? `, ${percent(module.progress)}%` : ''
  const content = CONTENT_STATUS[module.content_status]
  return [
    `Módulo ${module.number}: ${module.title}`, CATEGORIES[module.category].name, STATES[module.state] + progress,
    ...(content ? [content] : []), ...(recommended ? ['Próximo passo recomendado'] : []),
  ].join('. ')
}

/** Foca o módulo no mapa ou na lista, sem rolar a página: no mapa, quem se move é a câmera. */
export const focusNode = (slug: string) =>
  document.querySelector<HTMLElement>(`[data-node="${CSS.escape(slug)}"]`)?.focus({ preventScroll: true })
