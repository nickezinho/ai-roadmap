import type { Category, ModuleState, RoadmapNode } from '@/api/types'
import { normalize } from '@/lib/format'
import { CATEGORIES, STATES } from '@/lib/labels'

export interface Filters { q: string; states: ModuleState[]; categories: Category[] }

const known = <T extends string>(text: string | null, allowed: Record<T, unknown>) =>
  (text ?? '').split(',').filter((v): v is T => Object.hasOwn(allowed, v))

/** Valor desconhecido na URL é ignorado. */
export const readFilters = (params: URLSearchParams) => ({
  states: known(params.get('estado'), STATES),
  categories: known(params.get('categoria'), CATEGORIES),
})

export const isFiltering = (f: Filters) => normalize(f.q) !== '' || f.states.length > 0 || f.categories.length > 0

export const lessonMatches = (title: string, q: string) => normalize(q) !== '' && normalize(title).includes(normalize(q))

/** "Ou" dentro do grupo, "e" entre grupos e busca. */
export function matches(node: RoadmapNode, { q, states, categories }: Filters): boolean {
  const term = normalize(q)
  return (
    (states.length === 0 || states.includes(node.state)) &&
    (categories.length === 0 || categories.includes(node.category)) &&
    (term === '' || [node.title, ...node.lessons.map((l) => l.title)].some((t) => normalize(t).includes(term)))
  )
}
