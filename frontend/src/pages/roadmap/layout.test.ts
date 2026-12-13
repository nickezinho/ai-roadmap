import { expect, it } from 'vitest'
import { roadmap } from '@/test/fixtures'
import { isFiltering, matches, readFilters } from './filters'
import { layoutRoadmap, neighbor, NODE_H, NODE_W, pathTo } from './layout'

const layout = layoutRoadmap(roadmap)
const at = (slug: string) => layout.nodes.get(slug)!

it('usa o maior caminho como camada e é determinístico', () => {
  expect(layout.layers).toEqual([['base'], ['matematica', 'dados'], ['ml'], ['agentes']])
  expect(layoutRoadmap(roadmap)).toEqual(layout)
})

it('não passa aresta longa por trás de um módulo', () => {
  const path = layout.edges.find((e) => e.source === 'base' && e.target === 'agentes')!.path
  const verticals = [...path.matchAll(/(?:^M|Q\S+ \S+ )(-?[\d.]+) (-?[\d.]+)V(-?[\d.]+)/g)].map((m) => m.slice(1).map(Number) as [number, number, number])
  expect(verticals.length).toBeGreaterThan(1)
  for (const [x, y1, y2] of verticals) {
    for (const n of layout.nodes.values()) {
      const inside = x > n.x && x < n.x + NODE_W && Math.max(y1, n.y) < Math.min(y2, n.y + n.height)
      expect(inside, `${n.slug} em x=${x}`).toBe(false)
    }
  }
})

it('expandir desce as camadas seguintes sem mexer na horizontal', () => {
  const open = layoutRoadmap(roadmap, (slug) => (slug === 'matematica' ? NODE_H + 100 : NODE_H))
  for (const slug of ['base', 'matematica', 'dados', 'ml', 'agentes']) expect(open.nodes.get(slug)!.x).toBe(at(slug).x)
  expect(open.nodes.get('ml')!.y).toBe(at('ml').y + 100)
  expect(open.nodes.get('dados')!.y).toBe(at('dados').y)
})

it('quebra camada com mais de quatro módulos e não sobrepõe nós', () => {
  const nodes = Array.from({ length: 9 }, (_, i) => ({ ...roadmap.nodes[0]!, slug: `m${i}`, number: i }))
  const wide = layoutRoadmap({ nodes, edges: nodes.slice(1).map((n) => ({ source: 'm0', target: n.slug })) })
  expect(wide.layers.map((l) => l.length)).toEqual([1, 4, 4])
  const list = [...wide.nodes.values()]
  for (const a of list) for (const b of list) {
    if (a !== b) expect(Math.abs(a.x - b.x) >= NODE_W || Math.abs(a.y - b.y) >= NODE_H).toBe(true)
  }
})

it('ignora aresta de módulo que não veio na trilha e não trava com ciclo', () => {
  const part = layoutRoadmap({ nodes: roadmap.nodes.filter((n) => n.slug !== 'base'), edges: roadmap.edges })
  expect(part.edges.some((e) => e.source === 'base')).toBe(false)
  expect(() => layoutRoadmap({ nodes: roadmap.nodes, edges: [...roadmap.edges, { source: 'agentes', target: 'base' }] })).not.toThrow()
  expect(layoutRoadmap({ nodes: [], edges: [] }).height).toBe(0)
})

it('anda pelo grafo com as setas e destaca o caminho', () => {
  expect(neighbor(layout, 'matematica', 'ArrowRight')).toBe('dados')
  expect(neighbor(layout, 'matematica', 'ArrowLeft')).toBeUndefined()
  expect(neighbor(layout, 'dados', 'ArrowUp')).toBe('base')
  expect(neighbor(layout, 'dados', 'ArrowDown')).toBe('ml')
  expect(neighbor(layout, 'dados', 'End')).toBe('agentes')
  expect(pathTo('ml', roadmap.edges)).toEqual(new Set(['base>matematica', 'base>dados', 'matematica>ml', 'dados>ml']))
  expect(pathTo(null, roadmap.edges).size).toBe(0)
})

it('filtra com "ou" no grupo e "e" entre grupos, sem acento', () => {
  const find = (q: string, query = '') => roadmap.nodes.filter((n) => matches(n, { q, ...readFilters(new URLSearchParams(query)) })).map((n) => n.slug)
  expect(find('REGRESSAO')).toEqual(['ml'])
  expect(find('', 'estado=available,in_progress')).toEqual(['matematica', 'dados'])
  expect(find('', 'estado=available,in_progress&categoria=data')).toEqual(['dados'])
  expect(find('', 'estado=invalido,toString')).toHaveLength(5)
  expect(isFiltering({ q: '  ', states: [], categories: [] })).toBe(false)
})
