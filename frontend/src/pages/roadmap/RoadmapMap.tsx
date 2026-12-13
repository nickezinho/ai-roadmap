import '@xyflow/react/dist/base.css'
import { Background, ReactFlow, ReactFlowProvider, useReactFlow, useStore, ViewportPortal, type NodeTypes } from '@xyflow/react'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { Roadmap } from '@/api/types'
import { isDone } from '@/components/moduleActions'
import { cameraDuration } from '@/lib/theme'
import { cn } from '@/lib/utils'
import { isDirection, layoutRoadmap, neighbor, NODE_W, pathTo } from './layout'
import { ModuleNode } from './ModuleNode'
import { focusNode, NodeActions, nodeHeight, type ModuleFlowNode, type NodeHandlers } from './node'
import { roadmapSession } from './session'

const nodeTypes: NodeTypes = { module: ModuleNode }
const MIN_ZOOM = 0.35
const MAX_ZOOM = 1.75
const clampZoom = (z: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z))

interface RoadmapMapProps {
  roadmap: Roadmap
  /** Trilha a que os dados pertencem: mudar enquadra de novo. */
  path: string | null
  selected: string | null
  /** Módulos que correspondem à busca e aos filtros; null sem filtro ativo. */
  matching: Set<string> | null
  onSelect: (slug: string) => void
  onSearch: () => void
}

function Canvas({ roadmap, path, selected, matching, onSelect, onSearch }: RoadmapMapProps) {
  const flow = useReactFlow()
  const width = useStore((s) => s.width)
  const height = useStore((s) => s.height)
  const zoom = useStore((s) => s.transform[2])
  const [expanded, setExpanded] = useState(() => new Set(roadmapSession.expanded))
  const [focused, setFocused] = useState(roadmapSession.cursor)

  const nodes = useMemo(() => [...roadmap.nodes].sort((a, b) => a.number - b.number), [roadmap])
  const has = (slug: string | null | undefined) => slug != null && nodes.some((n) => n.slug === slug)
  const cursor = [focused, selected, roadmap.recommended[0]].find(has) ?? nodes[0]?.slug ?? null

  const layout = useMemo(() => {
    const bySlug = new Map(roadmap.nodes.map((n) => [n.slug, n]))
    return layoutRoadmap(roadmap, (slug) => nodeHeight(bySlug.get(slug)!, expanded.has(slug)))
  }, [roadmap, expanded])

  const flowNodes = useMemo<ModuleFlowNode[]>(() => nodes.map((module) => {
    const at = layout.nodes.get(module.slug)!
    return {
      id: module.slug, type: 'module', position: { x: at.x, y: at.y }, width: NODE_W, height: at.height,
      domAttributes: { 'aria-roledescription': undefined },
      data: {
        module, open: expanded.has(module.slug), selected: module.slug === selected, recommended: roadmap.recommended.includes(module.slug),
        dim: matching !== null && !matching.has(module.slug), tabbable: module.slug === cursor,
      },
    }
  }), [nodes, layout, expanded, selected, matching, cursor, roadmap.recommended])

  const edges = useMemo(() => {
    const active = pathTo(selected, roadmap.edges)
    const state = new Map(roadmap.nodes.map((n) => [n.slug, n.state]))
    return layout.edges
      .map((e) => ({ ...e, key: `${e.source}>${e.target}`, active: active.has(`${e.source}>${e.target}`), met: isDone(state.get(e.source)!) }))
      .sort((a, b) => Number(a.active) - Number(b.active))
  }, [layout, roadmap, selected])

  /** Só move a câmera se o módulo estiver fora da área visível. */
  const reveal = useCallback((slug: string, nodeH?: number) => {
    const node = layout.nodes.get(slug)
    if (!node || !width) return
    const { x, y, zoom: k } = flow.getViewport()
    const h = nodeH ?? node.height
    const left = node.x * k + x
    const top = node.y * k + y
    if (left >= 24 && top >= 24 && left + NODE_W * k <= width - 24 && top + h * k <= height - 64) return
    void flow.setCenter(node.x + NODE_W / 2, node.y + h / 2, { zoom: k, duration: cameraDuration() })
  }, [flow, layout, width, height])

  // Entrada e troca de trilha: enquadra a largura, com o módulo recomendado à vista.
  const framed = useRef<string | null | undefined>(undefined)
  useEffect(() => {
    if (!width || !height || framed.current === path) return
    const returning = framed.current === undefined && roadmapSession.camera?.path === path
    framed.current = path
    if (returning) {
      void flow.setViewport(roadmapSession.camera!.viewport)
      return
    }
    const anchor = layout.nodes.get(selected ?? roadmap.recommended[0] ?? nodes[0]?.slug ?? '')
    const k = Math.max(0.75, Math.min(1, (width - 48) / layout.width))
    const fits = layout.width * k <= width - 48
    const centerX = fits || !anchor ? layout.width / 2 : anchor.x + NODE_W / 2
    const centerY = anchor ? anchor.y + anchor.height / 2 : 0
    const viewport = { zoom: k, x: width / 2 - centerX * k, y: Math.min(16, height / 2 - centerY * k) }
    roadmapSession.camera = { path, viewport }
    void flow.setViewport(viewport)
  }, [width, height, path, flow, layout, selected, roadmap.recommended, nodes])

  // O painel reduz a área do mapa; por isso a largura também dispara a conferência.
  const revealRef = useRef(reveal)
  useEffect(() => {
    revealRef.current = reveal
  }, [reveal])
  useEffect(() => {
    if (selected && framed.current !== undefined) revealRef.current(selected)
  }, [selected, width])

  const toggle = useCallback((slug: string) => {
    const next = new Set(expanded)
    if (!next.delete(slug)) next.add(slug)
    setExpanded(next)
    roadmapSession.expanded = [...next]
    const module = roadmap.nodes.find((n) => n.slug === slug)
    if (module && next.has(slug)) reveal(slug, nodeHeight(module, true))
  }, [expanded, roadmap, reveal])

  const handlers = useMemo<NodeHandlers>(() => ({
    onSelect,
    onToggle: toggle,
    onFocus: (slug) => {
      setFocused(slug)
      roadmapSession.cursor = slug
      reveal(slug)
    },
  }), [onSelect, toggle, reveal])

  const zoomBy = (factor: number) => void flow.zoomTo(clampZoom(flow.getZoom() * factor), { duration: cameraDuration() })
  const fit = () => void flow.fitView({ padding: 0.08, maxZoom: 1, minZoom: MIN_ZOOM, duration: cameraDuration() })

  const onKeyDown = (event: KeyboardEvent) => {
    const slug = (event.target as HTMLElement).dataset.node
    if (!slug || event.ctrlKey || event.metaKey || event.altKey) return
    if (isDirection(event.key)) {
      event.preventDefault()
      const next = neighbor(layout, slug, event.key)
      if (next) focusNode(next)
    } else if (event.key.toLowerCase() === 'e') toggle(slug)
    else if (event.key === '+' || event.key === '=') zoomBy(1.2)
    else if (event.key === '-') zoomBy(1 / 1.2)
    else if (event.key === '0') fit()
    else if (event.key === '/') {
      event.preventDefault()
      onSearch()
    }
  }
  const zoomButton = 'min-w-[var(--control-h)] rounded-[5px] px-2 h-[calc(var(--control-h)-2px)] hover:bg-accent'

  return (
    // As teclas pertencem aos botões dos módulos; a região só as recebe por propagação.
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <div role="region" aria-label="Mapa de módulos" aria-describedby="ajuda-mapa" className="relative h-full" onKeyDown={onKeyDown}>
      <p id="ajuda-mapa" className="sr-only">
        Use as setas para andar entre módulos, Enter para abrir detalhes e E para mostrar as aulas. Mais e menos mudam o zoom, zero mostra tudo e
        barra vai para a busca. A visualização em lista traz o mesmo conteúdo.
      </p>
      <NodeActions value={handlers}>
        <ReactFlow
          nodes={flowNodes} nodeTypes={nodeTypes} nodesDraggable={false} nodesConnectable={false} edgesFocusable={false} nodesFocusable={false}
          elementsSelectable={false} disableKeyboardA11y panOnScroll zoomOnPinch zoomOnDoubleClick={false} minZoom={MIN_ZOOM} maxZoom={MAX_ZOOM}
          onMoveEnd={(_, viewport) => {
            if (framed.current !== undefined) roadmapSession.camera = { path, viewport }
          }}
        >
          <Background gap={24} size={1} color="var(--line)" />
          <ViewportPortal>
            <svg aria-hidden="true" width={layout.width} height={layout.height} className="pointer-events-none absolute top-0 left-0 overflow-visible" fill="none">
              {edges.map((e) => (
                <path key={e.key} d={e.path} className={cn(e.active ? 'stroke-[var(--edge-active)]' : 'stroke-[var(--edge)]')} strokeWidth={e.active ? 2.5 : 1.5} strokeDasharray={e.met ? undefined : '5 5'} />
              ))}
            </svg>
          </ViewportPortal>
        </ReactFlow>
      </NodeActions>
      <div role="group" aria-label="Zoom" className="absolute bottom-4 left-4 flex items-center rounded-md border border-input bg-card">
        <button type="button" aria-label="Diminuir zoom" className={zoomButton} onClick={() => zoomBy(1 / 1.2)}>−</button>
        <output className="mono w-13 text-center text-muted-foreground">{Math.round(zoom * 100)}%</output>
        <button type="button" aria-label="Aumentar zoom" className={zoomButton} onClick={() => zoomBy(1.2)}>+</button>
        <button type="button" className={zoomButton} onClick={fit}>Ver tudo</button>
      </div>
    </div>
  )
}

export const RoadmapMap = (props: RoadmapMapProps) => <ReactFlowProvider><Canvas {...props} /></ReactFlowProvider>
