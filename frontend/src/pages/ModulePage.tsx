import type { ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useModule } from '@/api/queries'
import type { ModuleDetail } from '@/api/types'
import { Crumbs } from '@/app/AppLayout'
import { CategoryLabel } from '@/components/CategoryLabel'
import { PageError } from '@/components/ErrorState'
import { moduleActions, OUTLINE_NOTE, stateSentence } from '@/components/moduleActions'
import { Requirements } from '@/components/Requirements'
import { LessonGlyph, StateLabel } from '@/components/StateLabel'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { getLab } from '@/labs/registry'
import { formatMinutes, formatNumber, pad2, percent } from '@/lib/format'
import { useMediaQuery, usePageTitle } from '@/lib/hooks'
import { CONTENT_STATUS, DIFFICULTY } from '@/lib/labels'

export function ModulePage() {
  const { slug = '' } = useParams()
  const query = useModule(slug)
  usePageTitle(query.data?.title ?? 'Módulo')
  return (
    <div className="mx-auto max-w-5xl px-4 pt-4 pb-24 md:px-6">
      {query.data ? <ModuleContent module={query.data} /> : query.isError ? (
        <PageError title="Não foi possível carregar o módulo" missing="Não encontramos este módulo" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <Loading label="Carregando módulo" className="pt-12">
          <Skeleton className="h-10 w-2/3" /><Skeleton className="mt-4 h-5 w-full max-w-xl" />
          <div className="mt-12 grid gap-4">{[1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-8" />)}</div>
        </Loading>
      )}
    </div>
  )
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="mt-10"><h2 className="mb-3 text-xl font-semibold tracking-[-0.01em]">{title}</h2>{children}</section>
)
const row = 'flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3'

function ModuleContent({ module }: { module: ModuleDetail }) {
  const desktop = useMediaQuery('(min-width: 1100px)')
  const missing = module.prerequisites.filter((p) => !p.met)
  const { primary, secondary } = moduleActions(module, module.quizzes)
  const progress = percent(module.progress)
  const locked = module.state === 'locked'
  const outline = module.content_status === 'outline'
  const lessons = [...module.lessons].sort((a, b) => a.order - b.order)
  const labs = module.labs.flatMap((slug) => { const lab = getLab(slug); return lab ? [{ slug, ...lab }] : [] })
  const quizzes = [
    { label: 'Quiz do módulo', quiz: module.quizzes.module },
    { label: 'Avaliação de domínio', quiz: module.quizzes.mastery },
    { label: 'Teste de nivelamento', quiz: module.quizzes.placement },
  ].flatMap(({ label, quiz }) => (quiz ? [{ label, quiz }] : []))

  const side = (
    <aside aria-label="Requisitos do módulo" className="text-sm">
      <h2 className="mb-2 font-semibold">Pré-requisitos</h2>
      {module.prerequisites.length ? (
        <ul>{module.prerequisites.map((p) => (
          <li key={p.slug} className="flex min-h-8 items-center justify-between gap-3"><Link to={`/modulos/${p.slug}`} className="link">{p.title}</Link><StateLabel state={p.state} /></li>
        ))}</ul>
      ) : <p className="text-muted-foreground">Nenhum</p>}
      {([['Para concluir', module.requirements.completion], ['Para dominar', module.requirements.mastery]] as const).map(([title, items]) =>
        desktop ? (
          <div key={title}><h2 className="mt-6 mb-2 font-semibold">{title}</h2><Requirements items={items} /></div>
        ) : (
          <details key={title} className="mt-3 border-t pt-3"><summary className="min-h-6 font-semibold">{title}</summary><div className="mt-2"><Requirements items={items} /></div></details>
        ),
      )}
      {module.skills.length > 0 && (
        <><h2 className="mt-6 mb-2 font-semibold">Habilidades</h2><ul className="grid gap-1 text-muted-foreground">{module.skills.map((s) => <li key={s.slug}>{s.title}</li>)}</ul></>
      )}
    </aside>
  )

  return (
    <>
      <Crumbs items={[{ to: '/roadmap', label: 'Roadmap' }]} current={module.title} />
      <header className="max-w-[var(--measure)] pt-8">
        <p className="flex items-center gap-3"><span className="mono text-subtle">{pad2(module.number)}</span><CategoryLabel category={module.category} /></p>
        <h1 className="mt-2 text-[1.75rem]/[2.125rem] font-semibold tracking-[-0.022em] text-balance md:text-title">{module.title}</h1>
        <p className="mt-4 text-reading text-muted-foreground">{module.summary}</p>
        <p className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-1 text-ui text-muted-foreground">
          <StateLabel state={module.state} /><span>{formatNumber(module.estimated_hours)} horas estimadas</span>
          {CONTENT_STATUS[module.content_status] && <span>{CONTENT_STATUS[module.content_status]}</span>}
        </p>
        {module.state === 'in_progress' && <div className="mt-3 flex max-w-sm items-center gap-3"><Progress value={progress} label="Progresso do módulo" className="flex-1" barClassName="bg-state-in-progress" /><span className="mono text-muted-foreground">{progress}%</span></div>}
        {locked ? (
          <Alert tone="info" title="Módulo bloqueado" className="mt-6"><p className="mt-1">{stateSentence(module, missing.map((p) => p.title))}</p></Alert>
        ) : !outline && <p className="mt-3 text-muted-foreground">{stateSentence(module, [])}</p>}
        {outline && <p className="mt-4 rounded-md bg-muted p-3 text-muted-foreground">{OUTLINE_NOTE}</p>}
        {(primary || secondary) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {primary && <Button asChild variant="primary" className="py-1.5 whitespace-normal"><Link to={primary.to}>{primary.label}</Link></Button>}
            {secondary && <Button asChild><Link to={secondary.to}>{secondary.label}</Link></Button>}
          </div>
        )}
      </header>

      <div className="mt-4 grid gap-x-16 min-[1100px]:grid-cols-[minmax(0,1fr)_18rem]">
        {!desktop && <div className="mt-6 border-y py-4">{side}</div>}
        <div className="min-w-0">
          {module.objectives.length > 0 && <Section title="Objetivos"><ul className="list-disc space-y-2 pl-5 marker:text-subtle">{module.objectives.map((o) => <li key={o}>{o}</li>)}</ul></Section>}
          {lessons.length > 0 && (
            <Section title="Aulas">
              <ol>{lessons.map((l) => (
                <li key={l.slug} className={row}>
                  <span className="flex min-w-0 items-center gap-2"><LessonGlyph completed={l.completed} /><Link to={`/aulas/${l.slug}`} className="link font-medium">{l.title}</Link></span>
                  <span className="text-ui text-muted-foreground">{l.required ? '' : 'Opcional, '}{formatMinutes(l.estimated_minutes)}</span>
                </li>
              ))}</ol>
            </Section>
          )}
          {module.outline.length > 0 && (
            <Section title="Em preparação">
              <p className="mb-2 text-muted-foreground">Tópicos planejados que ainda não têm aula.</p>
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">{module.outline.map((o) => <li key={o.planned_lesson_slug}>{o.topic}</li>)}</ul>
            </Section>
          )}
          {labs.length > 0 && (
            <Section title="Laboratórios">
              <p className="mb-2 text-muted-foreground">Os laboratórios abrem dentro das aulas.</p>
              <ul>{labs.map((lab) => <li key={lab.slug} className={row}><span><span className="font-medium">{lab.title}</span><br /><span className="text-muted-foreground">{lab.description}</span></span></li>)}</ul>
            </Section>
          )}
          {module.challenges.length > 0 && (
            <Section title="Desafios">
              <p className="mb-2 text-muted-foreground">A tela de desafios ainda está em construção.</p>
              <ul>{module.challenges.map((c) => (
                <li key={c.slug} className={row}><span className="font-medium">{c.title}</span><span className="text-ui text-muted-foreground">{DIFFICULTY[c.difficulty]}, {c.required ? 'obrigatório' : 'opcional'}, {c.passed ? 'aprovado' : 'pendente'}</span></li>
              ))}</ul>
            </Section>
          )}
          {quizzes.length > 0 && (
            <Section title="Avaliações">
              <ul>{quizzes.map(({ label, quiz }) => (
                <li key={quiz.slug} className={row}>
                  <Link to={`/quizzes/${quiz.slug}`} className="link font-medium">{label}</Link>
                  <span className="text-ui text-muted-foreground">{quiz.best_score === null ? 'Nenhuma tentativa' : `Melhor nota: ${formatNumber(quiz.best_score)}, ${quiz.passed ? 'aprovado' : 'ainda não aprovado'}`}</span>
                </li>
              ))}</ul>
            </Section>
          )}
          {module.project && <Section title="Projeto"><p className="font-medium">{module.project.title}</p><p className="mt-1 text-muted-foreground">A tela de projetos ainda está em construção.</p></Section>}
        </div>
        {desktop && <div className="mt-10">{side}</div>}
      </div>
    </>
  )
}
