import { useState, type FormEvent } from 'react'
import { errorMessage } from '@/api/errors'
import { useCheckQuestion } from '@/api/queries'
import type { Question } from '@/api/types'
import { describeAnswer, toAnswer, type Draft } from '@/components/answers'
import { AnswerFeedback } from '@/components/AnswerFeedback'
import { QuestionFields } from '@/components/QuestionFields'
import { Button } from '@/components/ui/button'

/** Pergunta `::check`: prática, sem XP nem efeito no domínio (CONTRACTS.md 2.1). */
export function QuestionCheck({ slug, question }: { slug: string; question: Question | undefined }) {
  const check = useCheckQuestion(slug)
  const [draft, setDraft] = useState<Draft>()
  const [missing, setMissing] = useState(false)

  if (!question) {
    return (
      <div className="my-8 border-y border-input py-4 text-sm">
        <p className="font-semibold">Pergunta em preparação</p>
        <p className="mt-1 text-muted-foreground">Esta pergunta ainda não foi publicada.</p>
      </div>
    )
  }
  const submit = (event: FormEvent) => {
    event.preventDefault()
    if (check.isPending) return
    const answer = toAnswer(question.type, draft)
    setMissing(answer === null)
    if (answer !== null) check.mutate(answer)
  }
  const change = (value: Draft) => {
    setDraft(value)
    setMissing(false)
    // O resultado é da resposta anterior: some quando ela muda.
    if (!check.isPending) check.reset()
  }
  return (
    <form onSubmit={submit} noValidate className="my-8 border-y border-input pt-4 pb-6 text-sm">
      <QuestionFields question={question} value={draft} onChange={change} disabled={check.isPending} />
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" busy={check.isPending}>
          {check.isPending ? 'Verificando' : check.isError ? 'Tentar de novo' : 'Verificar resposta'}
        </Button>
        {missing && <p role="alert" className="text-danger">Responda antes de verificar.</p>}
        {check.isError && <p role="alert" className="text-danger">{errorMessage(check.error)}</p>}
      </div>
      <p className="mt-2 text-ui text-muted-foreground">Prática: não vale XP nem conta para o domínio.</p>
      <div role="status">
        {check.data && (
          <AnswerFeedback correct={check.data.correct} answer={describeAnswer(question, check.data.answer)} explanation={check.data.explanation} />
        )}
      </div>
    </form>
  )
}
