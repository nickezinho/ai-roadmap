import type { Ref } from 'react'
import { Link } from 'react-router'
import { useModule } from '@/api/queries'
import type { Roadmap, RoadmapNode } from '@/api/types'
import { CategoryLabel } from '@/components/CategoryLabel'
import { isDone, moduleActions, OUTLINE_NOTE, stateSentence } from '@/components/moduleActions'
import { Requirements } from '@/components/Requirements'
import { LessonGlyph, StateLabel } from '@/components/StateLabel'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { pad2, percent } from '@/lib/format'
import { CONTENT_STATUS } from '@/lib/labels'
import { lessonMatches } from './filters'

interface ModulePanelProps {
  module: RoadmapNode
  roadmap: Roadmap
  query: string
  onSelect: (slug: string) => void
  /** Pré-requisito que não faz parte da trilha escolhida. */
  onSelectOutside: (slug: string) => void
  headingRef?: Ref<HTMLHeadingElement>
}

export function ModulePanel({ module, roadmap, query, onSelect, onSelectOutside, headingRef }: ModulePanelProps) {
  const detail = useModule(module.slug)
  const bySlug = new Map(roadmap.nodes.map((n) => [n.slug, n]))
  // O roadmap traz os pré-requisitos da trilha na hora; os de fora chegam com o detalhe.
  const inside = roadmap.edges.filter((e) => e.target === module.slug).flatMap((e) => bySlug.get(e.source) ?? [])
  const prerequisites = detail.data?.prerequisites ?? inside.map((n) => ({ slug: n.slug, title: n.title, state: n.state, met: isDone(n.state) }))
  const { primary, secondary } = moduleActions(module, detail.data?.quizzes)
  const outline = module.content_status === 'outline'
  const progress = percent(module.progress)
  const h3 = 'mt-6 mb-2 text-ui font-semibold'

  return (
    <>
      <p className="flex items-center gap-3"><span className="mono text-subtle">{pad2(module.number)}</span><CategoryLabel category={module.category} /></p>
      <h2 ref={headingRef} tabIndex={-1} className="my-2 text-xl font-semibold tracking-[-0.01em] text-balance outline-none">{module.title}</h2>
      <p className="flex items-center gap-3"><StateLabel state={module.state} /><span className="mono text-muted-foreground">{CONTENT_STATUS[module.content_status]}</span></p>
      {module.state === 'in_progress' && (
        <div className="mt-3 flex items-center gap-3"><Progress value={progress} label="Progresso do módulo" className="flex-1" barClassName="bg-state-in-progress" /><span className="mono text-muted-foreground">{progress}%</span></div>
      )}
      {(!outline || module.state === 'locked') && <p className="mt-2 text-muted-foreground">{stateSentence(module, prerequisites.filter((p) => !p.met).map((p) => p.title))}</p>}
      {outline && <p className="mt-4 rounded-md bg-muted p-3 text-muted-foreground">{OUTLINE_NOTE}</p>}
      {(primary || secondary) && (
        <div className="mt-4 grid gap-2">
          {primary && <Button asChild variant="primary" className="py-1.5 whitespace-normal"><Link to={primary.to}>{primary.label}</Link></Button>}
          {secondary && <Button asChild><Link to={secondary.to}>{secondary.label}</Link></Button>}
        </div>
      )}

      <h3 className={h3}>Pré-requisitos</h3>
      {prerequisites.length ? (
        <ul>
          {prerequisites.map((p) => {
            const outside = !bySlug.has(p.slug)
            return (
              <li key={p.slug} className="flex min-h-8 items-center justify-between gap-3">
                <span>
                  <button type="button" onClick={() => (outside ? onSelectOutside : onSelect)(p.slug)} className="link min-h-6 text-left">{p.title}</button>
                  {outside && <span className="block text-xs text-muted-foreground">Fora desta trilha</span>}
                </span>
                <StateLabel state={p.state} />
              </li>
            )
          })}
        </ul>
      ) : <p className="text-muted-foreground">{detail.isPending ? 'Conferindo pré-requisitos' : 'Nenhum'}</p>}

      {module.lessons.length > 0 && (
        <>
          <h3 className={h3}>Aulas</h3>
          <ul>
            {module.lessons.map((l) => (
              <li key={l.slug} className="flex min-h-8 items-center gap-2">
                <LessonGlyph completed={l.completed} />
                <Link to={`/aulas/${l.slug}`} className={lessonMatches(l.title, query) ? 'link font-semibold' : 'link'}>{l.title}</Link>
              </li>
            ))}
          </ul>
        </>
      )}

      {detail.isPending && (
        <Loading label="Carregando requisitos" className="mt-6 grid gap-3"><Skeleton className="h-5 w-32" /><Skeleton className="mt-3 h-5" /><Skeleton className="mt-3 h-5" /></Loading>
      )}
      {detail.isError && !detail.data && (
        <div role="alert" className="mt-6">
          <p>Não foi possível carregar os requisitos</p>
          <Button className="mt-2" busy={detail.isFetching} onClick={() => void detail.refetch()}>Tentar de novo</Button>
        </div>
      )}
      {detail.data && (
        <>
          <h3 className={h3}>Para concluir</h3><Requirements items={detail.data.requirements.completion} />
          <h3 className={h3}>Para dominar</h3><Requirements items={detail.data.requirements.mastery} />
        </>
      )}
      <p className="mt-6"><Link to={`/modulos/${module.slug}`} className="link">Abrir página do módulo</Link></p>
    </>
  )
}
