import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { errorMessage } from '@/api/errors'
import { useCompleteLesson, useLesson, useStartLesson } from '@/api/queries'
import type { Lesson, LessonResource } from '@/api/types'
import { Crumbs } from '@/app/AppLayout'
import { PageError } from '@/components/ErrorState'
import { Markdown } from '@/components/markdown/Markdown'
import { headings } from '@/components/markdown/plugins'
import { StateLabel } from '@/components/StateLabel'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { formatMinutes, formatNumber, joinList } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'
import { ACCESS, DIFFICULTY, LANGUAGE, RESOURCE_TYPE } from '@/lib/labels'
import { LessonNav } from './LessonNav'
import { NotesPanel } from './NotesPanel'
import { useStudySession } from './useStudySession'

export function LessonPage() {
  const { slug = '' } = useParams()
  const query = useLesson(slug)
  usePageTitle(query.data?.title ?? 'Aula')
  if (query.data) return <LessonContent key={slug} lesson={query.data} />
  return (
    <div className="mx-auto max-w-[var(--measure)] px-4 pt-12">
      {query.isError ? (
        <PageError title="Não foi possível carregar a aula" missing="Não encontramos esta aula" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <Loading label="Carregando aula"><Skeleton className="h-10 w-3/4" /><div className="mt-8 grid gap-3">{[1, 2, 3, 4, 5, 6].map((i) => <Skeleton key={i} className="h-5" />)}</div></Loading>
      )}
    </div>
  )
}

const STATUS = {
  not_started: ['available', 'Não iniciada'], in_progress: ['in_progress', 'Em andamento'], completed: ['completed', 'Concluída'],
} as const
const Section = ({ id, title, children }: { id: string; title: string; children: ReactNode }) => (
  <section className="mt-12 text-sm" aria-labelledby={id}><h2 id={id} tabIndex={-1} className="mb-3 text-2xl font-semibold tracking-[-0.015em]">{title}</h2>{children}</section>
)

function LessonContent({ lesson }: { lesson: Lesson }) {
  const { mutate: start } = useStartLesson()
  const [notes, setNotes] = useState(false)
  const [outline, setOutline] = useState(false)
  const notesButton = useRef<HTMLButtonElement>(null)
  const published = lesson.body_markdown.trim() !== ''
  const toc = useMemo(() => headings(lesson.body_markdown), [lesson.body_markdown])
  const shouldStart = lesson.can_progress && lesson.status === 'not_started' && published
  const started = useRef(false)
  useEffect(() => {
    if (!shouldStart || started.current) return
    started.current = true
    start(lesson.slug)
  }, [shouldStart, start, lesson.slug])
  useStudySession(published ? lesson.slug : undefined)

  const position = lesson.lessons.findIndex((l) => l.slug === lesson.slug) + 1
  const [state, stateText] = STATUS[lesson.status]
  const missing = joinList(lesson.missing_prerequisites.map((p) => p.title))
  const tocList = (
    <ul className="grid text-ui">
      {toc.map((h) => <li key={h.id}><a href={`#${h.id}`} className="block py-1 text-muted-foreground hover:text-foreground hover:underline">{h.text}</a></li>)}
    </ul>
  )

  return (
    <>
      <header className="sticky top-0 z-[var(--z-sticky)] flex min-h-[var(--topbar-h)] items-center gap-2 border-b bg-background px-4 md:px-6">
        <div className="mr-auto min-w-0"><Crumbs items={[{ to: '/roadmap', label: 'Roadmap' }, { to: `/modulos/${lesson.module.slug}`, label: lesson.module.title }]} current={lesson.title} /></div>
        {position > 0 && <span className="mono text-muted-foreground max-md:hidden">Aula {position} de {lesson.lessons.length}</span>}
        <Button variant="ghost" className="md:hidden" aria-haspopup="dialog" onClick={() => setOutline(true)}>Aulas</Button>
        {toc.length > 0 && (
          // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
          <details className="relative min-[1280px]:hidden" onKeyDown={(e) => { if (e.key === 'Escape') e.currentTarget.open = false }}>
            <summary className="flex min-h-[var(--control-h)] list-none items-center rounded-md px-3 font-medium hover:bg-accent">Índice</summary>
            <nav aria-label="Nesta aula" className="absolute right-0 mt-1 w-64 rounded-lg border bg-popover px-4 py-2 shadow-[var(--shadow-overlay)]">{tocList}</nav>
          </details>
        )}
        <Button ref={notesButton} variant="ghost" aria-expanded={notes} onClick={() => setNotes(!notes)}>Notas</Button>
      </header>
      <Sheet open={outline} onOpenChange={setOutline} title="Aulas" side="left"><LessonNav slug={lesson.slug} onNavigate={() => setOutline(false)} /></Sheet>
      {notes && <NotesPanel lesson={lesson.slug} onClose={() => { setNotes(false); notesButton.current?.focus() }} />}

      <div className="grid grid-cols-[minmax(0,var(--measure))] justify-center gap-16 px-4 pt-8 pb-16 md:px-6 md:pt-12 md:pb-24 min-[1280px]:grid-cols-[minmax(0,var(--measure))_13rem]">
        <article>
          {!lesson.can_progress && (
            <Alert tone="info" title="Modo leitura" className="mb-8">
              <p id="motivo-bloqueio">{missing ? `O progresso conta depois de concluir ${missing}.` : 'O progresso desta aula ainda não conta.'}</p>
              {lesson.missing_prerequisites.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-x-4">{lesson.missing_prerequisites.map((p) => <li key={p.slug}><Link to={`/modulos/${p.slug}`} className="link">{p.title}</Link></li>)}</ul>
              )}
            </Alert>
          )}
          <h1 className="text-[1.75rem]/[2.125rem] font-semibold tracking-[-0.022em] text-balance md:text-title">{lesson.title}</h1>
          <p className="my-4 text-lg text-muted-foreground md:text-xl/[1.875rem]">{lesson.objective}</p>
          <p className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b pb-6 text-ui text-muted-foreground">
            <span>{formatMinutes(lesson.estimated_minutes)}</span><span>{lesson.required ? 'Obrigatória' : 'Opcional'}</span><StateLabel state={state}>{stateText}</StateLabel>
          </p>
          {published ? <Markdown className="prose mt-4" questions={lesson.questions}>{lesson.body_markdown}</Markdown> : (
            <div className="py-12"><h2 className="text-base font-semibold">Esta aula está em preparação</h2><p className="mt-2 text-muted-foreground">O conteúdo ainda não foi publicado.</p></div>
          )}

          {lesson.resources.length > 0 && <Section id="recursos" title="Recursos"><ul>{lesson.resources.map((r) => <ResourceItem key={r.slug} resource={r} />)}</ul></Section>}
          {(lesson.challenges.length > 0 || lesson.quiz) && (
            <Section id="praticar" title="Praticar">
              <ul>
                {lesson.quiz && (
                  <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3">
                    <Link to={`/quizzes/${lesson.quiz.slug}`} className="link font-medium">{lesson.quiz.title}</Link>
                    <span className="text-ui text-muted-foreground">{lesson.quiz.best_score === null ? 'Quiz, nenhuma tentativa' : `Quiz, melhor nota ${formatNumber(lesson.quiz.best_score)}, ${lesson.quiz.passed ? 'aprovado' : 'ainda não aprovado'}`}</span>
                  </li>
                )}
                {lesson.challenges.map((c) => (
                  <li key={c.slug} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b py-3">
                    <span className="font-medium">{c.title}</span><span className="text-ui text-muted-foreground">Desafio, {DIFFICULTY[c.difficulty].toLowerCase()}, {c.passed ? 'aprovado' : 'pendente'}</span>
                  </li>
                ))}
              </ul>
              {lesson.challenges.length > 0 && <p className="mt-2 text-ui text-muted-foreground">A tela de desafios ainda está em construção.</p>}
            </Section>
          )}
          {published && <Completion lesson={lesson} />}
        </article>
        {toc.length > 0 && (
          <nav aria-label="Nesta aula" className="sticky top-25 self-start max-[1279px]:hidden"><h2 className="mb-2 text-ui font-semibold">Nesta aula</h2>{tocList}</nav>
        )}
      </div>
    </>
  )
}

function ResourceItem({ resource: r }: { resource: LessonResource }) {
  const facts = [r.provider, RESOURCE_TYPE[r.type] ?? r.type, LANGUAGE[r.language], ACCESS[r.access], r.estimated_minutes ? formatMinutes(r.estimated_minutes) : null].filter(Boolean)
  // O currículo é conferido, mas um endereço que não seja web nunca vira link.
  const safe = /^https?:\/\//i.test(r.url)
  return (
    <li className="border-b py-4">
      {safe ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="link font-medium">{r.title}<span className="font-normal text-muted-foreground"> (abre em nova aba)</span></a> : <span className="font-medium">{r.title}</span>}
      <p className="mt-1 text-ui text-muted-foreground">{facts.join(', ')}</p>
      {r.sections && <p className="mt-2"><span className="font-medium">O que estudar:</span> {r.sections}</p>}
      {r.why && <p className="mt-1"><span className="font-medium">Por quê:</span> {r.why}</p>}
    </li>
  )
}

function Completion({ lesson }: { lesson: Lesson }) {
  const complete = useCompleteLesson()
  const done = lesson.status === 'completed'
  const next = complete.data ? complete.data.next : lesson.next
  return (
    <div className="mt-12 flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-6 text-sm">
      <div role="status" className="flex-1 basis-56 text-muted-foreground">
        {done ? (
          <>
            <p className="font-medium text-foreground">Aula concluída</p>
            {complete.data && complete.data.xp_awarded > 0 && <p>{formatNumber(complete.data.xp_awarded)} XP somados</p>}
            {!next && <p>Esta é a última aula publicada do módulo. <Link to={`/modulos/${lesson.module.slug}`} className="link">Ver o que falta no módulo</Link></p>}
          </>
        ) : lesson.can_progress ? (
          <p>Concluir a aula registra a leitura. Domínio depende do quiz, dos desafios e do projeto.</p>
        ) : <p id="sem-progresso">Modo leitura. A conclusão libera quando os pré-requisitos do módulo estiverem concluídos.</p>}
      </div>
      {!done && (
        <Button variant="primary" busy={complete.isPending} aria-disabled={!lesson.can_progress || undefined} aria-describedby={lesson.can_progress ? undefined : 'sem-progresso'} onClick={() => complete.mutate(lesson.slug)}>
          {complete.isPending ? 'Concluindo' : 'Concluir aula'}
        </Button>
      )}
      {done && next && <Button asChild variant="primary" className="py-1.5 whitespace-normal"><Link to={`/aulas/${next.slug}`}>Próxima aula: {next.title}</Link></Button>}
      {complete.isError && <p role="alert" className="w-full text-danger">{errorMessage(complete.error)}</p>}
    </div>
  )
}
