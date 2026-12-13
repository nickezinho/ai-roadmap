import type { Roadmap } from '@/api/types'

/** Medidas de SKILL_TREE.md, seção 2, em px do canvas. */
export const NODE_W = 264
export const NODE_H = 84
const GAP_X = 40
const GAP_Y = 60
/** Vaga de uma aresta que atravessa uma camada. */
const PASS_W = 24
const MAX_PER_ROW = 4
const RADIUS = 8
/** Espaço acima da primeira camada para "Próximo passo". */
const TOP = 30

export interface LaidNode { slug: string; x: number; y: number; height: number; layer: number }
export interface LaidEdge { source: string; target: string; path: string }
export interface GraphLayout { nodes: Map<string, LaidNode>; layers: string[][]; edges: LaidEdge[]; width: number; height: number }

interface Slot { id: string; number: number; width: number; parents: string[]; real: boolean; center: number }

/** Maior caminho a partir de um módulo sem pré-requisito. Camada com mais de quatro módulos quebra em duas ou mais. */
function assignLayers(nodes: { slug: string; number: number }[], parents: Map<string, string[]>): Map<string, number> {
  const depth = new Map<string, number>()
  const visiting = new Set<string>()
  const visit = (slug: string): number => {
    const known = depth.get(slug)
    if (known !== undefined) return known
    if (visiting.has(slug)) return 0 // O seed recusa ciclos; aqui só evitamos travar.
    visiting.add(slug)
    const value = Math.max(-1, ...(parents.get(slug) ?? []).map(visit)) + 1
    visiting.delete(slug)
    depth.set(slug, value)
    return value
  }
  nodes.forEach((n) => visit(n.slug))

  const rows: string[][] = []
  for (const { slug } of [...nodes].sort((a, b) => a.number - b.number)) (rows[depth.get(slug)!] ??= []).push(slug)
  const layer = new Map<string, number>()
  let index = 0
  // `Object.values` pula profundidades vazias, possíveis só com ciclo.
  for (const row of Object.values(rows)) {
    const parts = Math.ceil(row.length / MAX_PER_ROW)
    const size = Math.ceil(row.length / parts)
    row.forEach((slug, i) => layer.set(slug, index + Math.floor(i / size)))
    index += parts
  }
  return layer
}

/** Caminho ortogonal com cantos arredondados, passando por `xs` e virando nas alturas `turns`. */
function orthogonal(xs: number[], turns: number[], top: number, bottom: number): string {
  let d = `M${xs[0]} ${top}`
  turns.forEach((y, i) => {
    const from = xs[i]!
    const to = xs[i + 1]!
    const r = Math.min(RADIUS, Math.abs(to - from) / 2)
    if (r < 0.5) return
    const dir = Math.sign(to - from)
    d += `V${y - r}Q${from} ${y} ${from + dir * r} ${y}H${to - dir * r}Q${to} ${y} ${to} ${y + r}`
  })
  return `${d}V${bottom}`
}

/** Determinístico: mesma resposta e mesmas alturas, mesmo desenho. */
export function layoutRoadmap({ nodes, edges }: Pick<Roadmap, 'nodes' | 'edges'>, heightOf: (slug: string) => number = () => NODE_H): GraphLayout {
  const known = new Set(nodes.map((n) => n.slug))
  // Com trilha escolhida, um pré-requisito pode não ter vindo: ele aparece no painel, sem aresta.
  const drawn = edges.filter((e) => known.has(e.source) && known.has(e.target))
  const parents = new Map<string, string[]>()
  drawn.forEach((e) => parents.set(e.target, [...(parents.get(e.target) ?? []), e.source]))
  const layerOf = assignLayers(nodes, parents)

  const rows: Slot[][] = Array.from({ length: Math.max(0, ...[...layerOf.values()].map((l) => l + 1)) }, () => [])
  const slots = new Map<string, Slot>()
  const add = (layer: number, slot: Omit<Slot, 'center'>) => {
    const full = { ...slot, center: 0 }
    rows[layer]!.push(full)
    slots.set(slot.id, full)
  }
  nodes.forEach((n) => add(layerOf.get(n.slug)!, { id: n.slug, number: n.number, width: NODE_W, parents: [], real: true }))
  const numberOf = new Map(nodes.map((n) => [n.slug, n.number]))
  const routes = drawn.flatMap((edge) => {
    const from = layerOf.get(edge.source)!
    const to = layerOf.get(edge.target)!
    if (from >= to) return []
    const route = [edge.source]
    for (let layer = from + 1; layer < to; layer++) {
      const id = `${edge.source}>${edge.target}@${layer}`
      add(layer, { id, number: numberOf.get(edge.target)!, width: PASS_W, parents: [route.at(-1)!], real: false })
      route.push(id)
    }
    slots.get(edge.target)!.parents.push(route.at(-1)!)
    route.push(edge.target)
    return [{ edge, from, route }]
  })

  let left = 0
  let right = 0
  for (const row of rows) {
    const weight = new Map(row.map((s) => [s.id, s.parents.length ? s.parents.reduce((sum, p) => sum + slots.get(p)!.center, 0) / s.parents.length : 0]))
    row.sort((a, b) => weight.get(a.id)! - weight.get(b.id)! || a.number - b.number || a.id.localeCompare(b.id))
    const width = row.reduce((sum, s) => sum + s.width, 0) + (row.length - 1) * GAP_X
    let x = -width / 2
    for (const slot of row) {
      slot.center = x + slot.width / 2
      x += slot.width + GAP_X
    }
    left = Math.min(left, -width / 2)
    right = Math.max(right, width / 2)
  }

  const placed = new Map<string, LaidNode>()
  const bottoms: number[] = []
  let y = TOP
  rows.forEach((row, layer) => {
    const real = row.filter((s) => s.real)
    real.forEach((s) => placed.set(s.id, { slug: s.id, x: s.center - NODE_W / 2 - left, y, height: heightOf(s.id), layer }))
    bottoms[layer] = y + Math.max(...real.map((s) => heightOf(s.id)))
    y = bottoms[layer]! + GAP_Y
  })

  return {
    nodes: placed,
    layers: rows.map((row) => row.filter((s) => s.real).map((s) => s.id)),
    edges: routes.map(({ edge, from, route }) => {
      const source = placed.get(edge.source)!
      const xs = route.map((id) => slots.get(id)!.center - left)
      const turns = xs.slice(1).map((_, i) => bottoms[from + i]! + GAP_Y / 2 - 8)
      return { ...edge, path: orthogonal(xs, turns, source.y + source.height, placed.get(edge.target)!.y) }
    }),
    width: right - left,
    height: Math.max(0, y - GAP_Y),
  }
}

/** Arestas no caminho até um módulo, como `origem>destino`. */
export function pathTo(slug: string | null, edges: { source: string; target: string }[]): Set<string> {
  const found = new Set<string>()
  const queue = slug ? [slug] : []
  for (let target = queue.pop(); target !== undefined; target = queue.pop()) {
    for (const e of edges) {
      const key = `${e.source}>${e.target}`
      if (e.target === target && !found.has(key)) {
        found.add(key)
        queue.push(e.source)
      }
    }
  }
  return found
}

export type Direction = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight' | 'Home' | 'End'
export const isDirection = (key: string): key is Direction => ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(key)

/** Próximo módulo para o foco do teclado (SKILL_TREE.md, seção 10). */
export function neighbor(layout: GraphLayout, slug: string, key: Direction): string | undefined {
  const here = layout.nodes.get(slug)
  if (!here) return undefined
  const row = layout.layers[here.layer]!
  const nearest = (slugs: string[]) =>
    slugs.map((s) => layout.nodes.get(s)!).sort((a, b) => Math.abs(a.x - here.x) - Math.abs(b.x - here.x) || a.x - b.x)[0]?.slug
  switch (key) {
    case 'ArrowLeft': return row[row.indexOf(slug) - 1]
    case 'ArrowRight': return row[row.indexOf(slug) + 1]
    case 'ArrowUp': return nearest(layout.edges.filter((e) => e.target === slug).map((e) => e.source))
    case 'ArrowDown': return nearest(layout.edges.filter((e) => e.source === slug).map((e) => e.target))
    case 'Home': return layout.layers[0]?.[0]
    case 'End': return layout.layers.at(-1)?.at(-1)
  }
}
