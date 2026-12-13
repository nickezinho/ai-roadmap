import type { Roadmap, RoadmapNode } from '@/api/types'
import { CategoryLabel } from '@/components/CategoryLabel'
import { StateLabel } from '@/components/StateLabel'
import { pad2, percent } from '@/lib/format'
import { CONTENT_STATUS } from '@/lib/labels'
import { cn } from '@/lib/utils'

interface RoadmapListProps {
  roadmap: Roadmap
  shown: RoadmapNode[]
  selected: string | null
  onSelect: (slug: string) => void
}

/** Mesmo conteúdo do mapa em tabela. No celular, cada linha vira um bloco. */
export function RoadmapList({ roadmap, shown, selected, onSelect }: RoadmapListProps) {
  const title = new Map(roadmap.nodes.map((n) => [n.slug, n.title]))
  const cell = 'align-top md:border-b md:py-3 md:pr-3'
  return (
    <div className="h-full overflow-auto px-4 pb-12">
      <table className="block w-full md:table">
        <caption className="sr-only">Módulos do roadmap e seus pré-requisitos</caption>
        <thead className="max-md:sr-only">
          <tr>{['Módulo', 'Estado', 'Categoria', 'Pré-requisitos'].map((h) => <th key={h} scope="col" className="sticky top-0 border-b bg-background py-3 pr-3 text-left text-xs font-medium text-subtle">{h}</th>)}</tr>
        </thead>
        <tbody className="block md:table-row-group">
          {shown.map((module) => {
            const required = roadmap.edges.filter((e) => e.target === module.slug).flatMap((e) => title.get(e.source) ?? [])
            const content = CONTENT_STATUS[module.content_status]
            return (
              <tr key={module.slug} className={cn('grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 border-b py-3 md:table-row md:border-0', module.slug === selected && 'bg-accent')}>
                <td className={cn(cell, 'col-span-2')}>
                  <span className="mono mr-2 text-subtle">{pad2(module.number)}</span>
                  <button type="button" data-node={module.slug} aria-expanded={module.slug === selected} onClick={() => onSelect(module.slug)} className="link min-h-6 text-left font-semibold">{module.title}</button>
                  {content && <span className="mono ml-2 text-muted-foreground">{content}</span>}
                  {roadmap.recommended.includes(module.slug) && <span className="ml-2 text-xs font-semibold whitespace-nowrap text-brand">Próximo passo</span>}
                </td>
                <td className={cell}>
                  <StateLabel state={module.state} />
                  {module.state === 'in_progress' && <span className="mono ml-2 text-muted-foreground">{percent(module.progress)}%</span>}
                </td>
                <td className={cell}><CategoryLabel category={module.category} /></td>
                <td className={cn(cell, 'col-span-2 text-muted-foreground')}><span className="md:hidden">Pré-requisitos: </span>{required.join(', ') || 'nenhum'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
