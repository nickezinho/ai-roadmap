import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { errorMessage } from '@/api/errors'
import { useMe, useModule, useQuiz, useQuizAttempt } from '@/api/queries'
import type { Answer, Quiz, QuizAttempt } from '@/api/types'
import { Crumbs } from '@/app/AppLayout'
import { AnswerFeedback } from '@/components/AnswerFeedback'
import { describeAnswer, toAnswer, type Draft } from '@/components/answers'
import { PageError } from '@/components/ErrorState'
import { Markdown } from '@/components/markdown/Markdown'
import { QuestionFields } from '@/components/QuestionFields'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { readDraft, writeDraft } from '@/lib/drafts'
import { formatNumber, joinList, plural } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'

const PURPOSE: Record<Quiz['kind'], (module: string) => string> = {
  lesson: () => 'Serve para conferir o que ficou da aula.',
  module: (m) => `A aprovação, junto com as aulas obrigatórias, conclui o módulo ${m}.`,
  mastery: (m) => `A aprovação conta para dominar o módulo ${m}, junto com os desafios obrigatórios e o projeto.`,
  placement: (m) => `A aprovação libera o módulo ${m} sem exigir os pré-requisitos. Nada é marcado como dominado.`,
}
const PASSED: Record<Quiz['kind'], (module: string) => string> = {
  lesson: () => 'Você mostrou que entendeu esta aula.',
  module: (m) => `O quiz do módulo ${m} está cumprido.`,
  mastery: (m) => `A avaliação de domínio do módulo ${m} está cumprida.`,
  placement: (m) => `O módulo ${m} está liberado.`,
}

export function QuizPage() {
  const { slug = '' } = useParams()
  const query = useQuiz(slug)
  usePageTitle(query.data?.title ?? 'Quiz')
  return (
    <div className="mx-auto max-w-[var(--measure)] px-4 pt-4 pb-24 md:px-6">
      {query.data ? <QuizContent key={slug} quiz={query.data} /> : query.isError ? (
        <PageError title="Não foi possível carregar o quiz" missing="Não encontramos este quiz" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      ) : (
        <Loading label="Carregando quiz" className="pt-12"><Skeleton className="h-10 w-2/3" />{[1, 2, 3].map((i) => <div key={i} className="mt-10 grid gap-3"><Skeleton className="h-6 w-4/5" /><Skeleton className="h-9" /><Skeleton className="h-9" /><Skeleton className="h-9" /></div>)}</Loading>
      )}
    </div>
  )
}

type Drafts = Record<string, Draft>

function QuizContent({ quiz }: { quiz: Quiz }) {
  const user = useMe().data?.id
  const draftKey = `quiz.${user}.${quiz.slug}`
  const [drafts, setDrafts] = useState<Drafts>(() => readDraft<Drafts>(draftKey) ?? {})
  const [warning, setWarning] = useState<string[] | null>(null)
  const [invalid, setInvalid] = useState<string[]>([])
  const attempt = useQuizAttempt(quiz.slug)
  const heading = useRef<HTMLHeadingElement>(null)
  // O resultado guarda as questões e respostas da tentativa: a consulta pode ser atualizada depois.
  const [result, setResult] = useState<{ attempt: QuizAttempt; quiz: Quiz; drafts: Drafts } | null>(null)
  const round = useRef(result)
  useEffect(() => {
    if (round.current !== result) heading.current?.focus()
    round.current = result
  }, [result])

  const numberOf = (slug: string) => quiz.questions.findIndex((q) => q.slug === slug) + 1
  const numbers = (slugs: string[]) => joinList(slugs.map((s) => String(numberOf(s))))
  const change = (slug: string, value: Draft) => {
    const next = { ...drafts, [slug]: value }
    setDrafts(next)
    writeDraft(draftKey, next)
    setWarning(null)
    setInvalid([])
  }
  const submit = (confirmed: boolean) => {
    const answers: Record<string, Answer> = {}
    const blank: string[] = []
    const wrong: string[] = []
    for (const q of quiz.questions) {
      const draft = drafts[q.slug]
      const answer = toAnswer(q.type, draft)
      if (answer !== null) answers[q.slug] = answer
      else if (typeof draft === 'string' && draft.trim() !== '') wrong.push(q.slug)
      else blank.push(q.slug)
    }
    setInvalid(wrong)
    if (wrong.length > 0) return
    if (blank.length > 0 && !confirmed) return setWarning(blank)
    setWarning(null)
    attempt.mutate(answers, {
      onSuccess: (data) => {
        writeDraft(draftKey, null)
        setResult({ attempt: data, quiz, drafts })
      },
    })
  }
  const restart = () => {
    setDrafts({})
    attempt.reset()
    setResult(null)
  }
  const back = quiz.lesson ? { to: `/aulas/${quiz.lesson.slug}`, label: quiz.lesson.title } : { to: `/modulos/${quiz.module.slug}`, label: quiz.module.title }

  return (
    <>
      <Crumbs items={[{ to: `/modulos/${quiz.module.slug}`, label: quiz.module.title }, ...(quiz.lesson ? [back] : [])]} current={quiz.title} />
      <h1 ref={heading} tabIndex={-1} className="pt-8 text-[1.75rem]/[2.125rem] font-semibold tracking-[-0.022em] text-balance outline-none md:text-title">{quiz.title}</h1>
      {result ? <Result {...result} back={back} onRestart={restart} /> : quiz.questions.length === 0 ? (
        <div className="py-12"><h2 className="text-base font-semibold">Quiz em preparação</h2><p className="mt-2 text-muted-foreground">As questões ainda não foram publicadas.</p><Button asChild className="mt-4"><Link to={back.to}>Voltar: {back.label}</Link></Button></div>
      ) : (
        <>
          <p className="mt-4 text-muted-foreground">
            {plural(quiz.questions.length, 'questão', 'questões')}. Nota mínima: {formatNumber(quiz.pass_score)} de 100. {PURPOSE[quiz.kind](quiz.module.title)}
            {quiz.best_score !== null && ` Sua melhor nota até aqui: ${formatNumber(quiz.best_score)}.`}
          </p>
          <ol>
            {quiz.questions.map((q, i) => (
              <li key={q.slug} className="mt-10"><QuestionFields question={q} number={i + 1} value={drafts[q.slug]} onChange={(v) => change(q.slug, v)} disabled={attempt.isPending} /></li>
            ))}
          </ol>
          <div className="mt-12 border-t pt-6">
            {invalid.length > 0 && <p role="alert" className="mb-4 text-danger">Corrija o número digitado na questão {numbers(invalid)}.</p>}
            {attempt.isError && <p role="alert" className="mb-4 text-danger">{errorMessage(attempt.error)} Suas respostas foram mantidas.</p>}
            {warning ? (
              <Alert tone="warning" role="alert" title={warning.length === 1 ? `A questão ${numbers(warning)} está em branco` : `As questões ${numbers(warning)} estão em branco`} action={<Button onClick={() => submit(true)}>Entregar mesmo assim</Button>}>
                <p>Questão em branco conta como erro.</p>
              </Alert>
            ) : (
              <Button variant="primary" busy={attempt.isPending} onClick={() => submit(false)}>{attempt.isPending ? 'Entregando' : attempt.isError ? 'Entregar de novo' : 'Entregar respostas'}</Button>
            )}
          </div>
        </>
      )}
    </>
  )
}

interface ResultProps { attempt: QuizAttempt; quiz: Quiz; drafts: Drafts; back: { to: string; label: string }; onRestart: () => void }

function Result({ attempt, quiz, drafts, back, onRestart }: ResultProps) {
  const bySlug = new Map(attempt.results.map((r) => [r.question, r]))
  const toReview = [...new Set(quiz.questions.filter((q) => bySlug.get(q.slug)?.correct === false).map((q) => q.skill))]
  // As questões trazem só o slug da habilidade; os títulos estão no módulo.
  const skills = useModule(attempt.passed ? null : quiz.module.slug).data?.skills ?? []
  const titles = skills.filter((s) => toReview.includes(s.slug)).map((s) => s.title)
  return (
    <>
      <Alert tone={attempt.passed ? 'success' : 'warning'} title={attempt.passed ? 'Aprovado' : 'Ainda não aprovado'} className="mt-6">
        <p className="mt-1">Nota {formatNumber(attempt.score)} de 100. O mínimo é {formatNumber(quiz.pass_score)}.</p>
        {attempt.passed && <p className="mt-1">{PASSED[quiz.kind](quiz.module.title)}</p>}
        {attempt.xp_awarded > 0 && <p className="mt-1">{formatNumber(attempt.xp_awarded)} XP somados</p>}
        {titles.length > 0 && <p className="mt-1">Para rever: {joinList(titles)}.</p>}
      </Alert>
      <div className="mt-6 flex flex-wrap gap-3">
        {!attempt.passed && <Button variant="primary" onClick={onRestart}>Tentar de novo</Button>}
        <Button asChild variant={attempt.passed ? 'primary' : 'outline'} className="py-1.5 whitespace-normal"><Link to={back.to}>Voltar: {back.label}</Link></Button>
        {attempt.passed && <Button onClick={onRestart}>Refazer</Button>}
      </div>
      <h2 className="mt-12 text-2xl font-semibold tracking-[-0.015em]">Suas respostas</h2>
      <ol>
        {quiz.questions.map((q, i) => {
          const r = bySlug.get(q.slug)
          return (
            <li key={q.slug} className="mt-8">
              <div className="flex gap-2 text-base font-medium"><span className="text-muted-foreground">{i + 1}.</span><Markdown className="min-w-0 flex-1 [&>*+*]:mt-3">{q.prompt}</Markdown></div>
              {r && <AnswerFeedback correct={r.correct} given={describeAnswer(q, toAnswer(q.type, drafts[q.slug]))} answer={describeAnswer(q, r.answer)} explanation={r.explanation} />}
            </li>
          )
        })}
      </ol>
    </>
  )
}
