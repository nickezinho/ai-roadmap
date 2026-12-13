import { normalize } from '@/lib/format'

/** Só o que estes plugins usam de mdast e hast. */
interface Node {
  type: string
  value?: string
  tagName?: string
  children?: Node[]
  properties?: Record<string, unknown>
  data?: Record<string, unknown>
}

const DIRECTIVE = /^::(?:lab\{slug|check\{question)="([a-z0-9]+(?:-[a-z0-9]+)*)"\}$/

/** Nome e slug de uma linha `::lab{slug="..."}` ou `::check{question="..."}`; null se não for diretiva válida. */
export function parseDirective(line: string): { kind: 'lab' | 'check'; slug: string } | null {
  const match = DIRECTIVE.exec(line.trim())
  return match?.[1] ? { kind: line.trim().startsWith('::lab') ? 'lab' : 'check', slug: match[1] } : null
}

/** Troca parágrafos feitos só de diretivas por elementos próprios. Código e texto comum ficam intactos. */
export function remarkDirectives() {
  return (tree: Node) => {
    tree.children = tree.children?.flatMap((node) => {
      const only = node.type === 'paragraph' && node.children?.length === 1 ? node.children[0] : undefined
      if (only?.type !== 'text' || !only.value) return [node]
      const parsed = only.value.split('\n').map(parseDirective)
      if (parsed.some((d) => d === null)) return [node]
      return parsed.flatMap((d) =>
        d ? [{ type: 'directive', data: { hName: `forge-${d.kind}`, hProperties: { slug: d.slug } }, children: [] }] : [],
      )
    })
  }
}

const slugify = (text: string) => normalize(text).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'secao'

/** Ids únicos na ordem de aparição. Índice e texto usam a mesma função para os links baterem. */
export function createIds() {
  const seen = new Map<string, number>()
  return (text: string) => {
    const id = slugify(text)
    const count = (seen.get(id) ?? 0) + 1
    seen.set(id, count)
    return count === 1 ? id : `${id}-${count}`
  }
}

const textOf = (node: Node): string => (node.type === 'text' ? (node.value ?? '') : (node.children ?? []).map(textOf).join(''))

/** Roda depois da sanitização, que descartaria ou prefixaria os ids. */
export function rehypeHeadingIds() {
  return (tree: Node) => {
    const id = createIds()
    for (const node of tree.children ?? []) {
      if (node.tagName === 'h2') node.properties = { ...node.properties, id: id(textOf(node)), tabIndex: -1 }
    }
  }
}

/** Títulos `##` para o índice da aula, ignorando blocos de código. */
export function headings(markdown: string): { id: string; text: string }[] {
  const id = createIds()
  let fence: string | null = null
  return markdown.split('\n').flatMap((line) => {
    const mark = /^ {0,3}(`{3,}|~{3,})/.exec(line)?.[1]
    if (mark) {
      if (fence === null) fence = mark
      else if (mark[0] === fence[0] && mark.length >= fence.length) fence = null
      return []
    }
    const title = fence === null ? /^ {0,3}## +(.+?)(?: +#+)? *$/.exec(line)?.[1] : undefined
    if (!title) return []
    const text = title.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '')
    return [{ id: id(text), text }]
  })
}
