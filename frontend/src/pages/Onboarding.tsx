import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '@/api/errors'
import { useDiagnostic, useDiagnosticAttempt, useOnboarding, useRoadmap } from '@/api/queries'
import type { Answer, Goal, Level, OnboardingInput, ResourceLanguage, Suggestion } from '@/api/types'
import { toAnswer, type Draft } from '@/components/answers'
import { QuestionFields } from '@/components/QuestionFields'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { parseDecimal } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'

const GOALS: { value: Goal; label: string }[] = [
  { value: 'understand', label: 'Entender como a IA funciona' },
  { value: 'career', label: 'Carreira: trabalhar com engenharia de IA' },
  { value: 'build', label: 'Construir produtos e projetos' },
  { value: 'research', label: 'Pesquisa: ler e reproduzir artigos' },
]
const LEVELS: { value: Level; label: string }[] = [
  { value: 'none', label: 'Nenhum' }, { value: 'basic', label: 'Básico' },
  { value: 'intermediate', label: 'Intermediário' }, { value: 'advanced', label: 'Avançado' },
]
const LANGUAGES: { value: ResourceLanguage; label: string }[] = [
  { value: 'pt', label: 'Português' }, { value: 'en', label: 'Inglês' }, { value: 'both', label: 'Ambos' },
]

interface Form {
  goals: Goal[]
  programming?: Level
  ai?: Level
  math?: Level
  hours: string
  language?: ResourceLanguage
}

interface ChoicesProps<T extends string> {
  legend: string
  type: 'radio' | 'checkbox'
  options: { value: T; label: string }[]
  selected: T[]
  onToggle: (value: T) => void
}
function Choices<T extends string>({ legend, type, options, selected, onToggle }: ChoicesProps<T>) {
  return (
    <fieldset className="mt-6">
      <legend className="text-base font-medium">{legend}</legend>
      {options.map((o) => (
        <label key={o.value} className="flex min-h-11 items-center gap-3 border-b hover:bg-accent">
          <input type={type} name={legend} value={o.value} checked={selected.includes(o.value)} onChange={() => onToggle(o.value)} />{o.label}
        </label>
      ))}
    </fieldset>
  )
}

type Step = 'goals' | 'experience' | 'math' | 'time' | 'diagnostic' | 'result'
const TITLES: Record<Step, string> = {
  goals: 'O que você quer alcançar?',
  experience: 'Qual é a sua experiência?',
  math: 'Como está sua matemática?',
  time: 'Como você pretende estudar?',
  diagnostic: 'Quer fazer o diagnóstico?',
  result: 'Seu ponto de partida',
}

export function Onboarding() {
  usePageTitle('Começar')
  const [form, setForm] = useState<Form>({ goals: [], hours: '' })
  const [step, setStep] = useState<Step>('goals')
  const [problem, setProblem] = useState<string>()
  const save = useOnboarding()
  const diagnostic = useDiagnostic()
  const attempt = useDiagnosticAttempt()
  const hasDiagnostic = (diagnostic.data?.questions.length ?? 0) > 0
  const steps: Step[] = ['goals', 'experience', 'math', 'time', ...(hasDiagnostic ? (['diagnostic'] as const) : []), 'result']
  const heading = useRef<HTMLHeadingElement>(null)
  const shown = useRef(step)
  useEffect(() => {
    if (shown.current !== step) heading.current?.focus()
    shown.current = step
  }, [step])

  const set = (patch: Partial<Form>) => {
    setForm((f) => ({ ...f, ...patch }))
    setProblem(undefined)
  }
  const go = (to: Step) => {
    setProblem(undefined)
    setStep(to)
  }
  const hours = parseDecimal(form.hours)
  const next = () => {
    if (step === 'goals') return form.goals.length ? go('experience') : setProblem('Escolha pelo menos um objetivo.')
    if (step === 'experience') return form.programming && form.ai ? go('math') : setProblem('Responda às duas perguntas.')
    if (step === 'math') return form.math ? go('time') : setProblem('Escolha um nível.')
    if (hours === null || hours <= 0 || hours > 80) return setProblem('Informe de 0,5 a 80 horas por semana.')
    if (!form.language) return setProblem('Escolha o idioma dos recursos.')
    const input: OnboardingInput = {
      goals: form.goals, programming_experience: form.programming!, ai_experience: form.ai!, math_proficiency: form.math!,
      weekly_minutes: Math.round(hours * 60), resource_language: form.language,
    }
    save.mutate(input, { onSuccess: () => go(hasDiagnostic ? 'diagnostic' : 'result') })
  }
  const back = () => go(steps[steps.indexOf(step) - 1] ?? 'goals')
  const filling = step !== 'diagnostic' && step !== 'result'

  return (
    <div className="mx-auto max-w-xl pt-8 md:pt-16">
      <p className="text-muted-foreground">Passo {steps.indexOf(step) + 1} de {steps.length}</p>
      <h1 ref={heading} tabIndex={-1} className="mt-2 text-2xl font-semibold tracking-[-0.015em] outline-none">{TITLES[step]}</h1>

      {step === 'goals' && (
        <Choices legend="Objetivos, um ou mais" type="checkbox" options={GOALS} selected={form.goals}
          onToggle={(g) => set({ goals: form.goals.includes(g) ? form.goals.filter((x) => x !== g) : [...form.goals, g] })} />
      )}
      {step === 'experience' && (
        <>
          <Choices legend="Programação" type="radio" options={LEVELS} selected={form.programming ? [form.programming] : []} onToggle={(programming) => set({ programming })} />
          <Choices legend="Inteligência artificial" type="radio" options={LEVELS} selected={form.ai ? [form.ai] : []} onToggle={(ai) => set({ ai })} />
        </>
      )}
      {step === 'math' && <Choices legend="Nível em matemática" type="radio" options={LEVELS} selected={form.math ? [form.math] : []} onToggle={(math) => set({ math })} />}
      {step === 'time' && (
        <>
          <div className="mt-6 max-w-60">
            <Field label="Horas de estudo por semana" inputMode="decimal" autoComplete="off" value={form.hours} onChange={(e) => set({ hours: e.target.value })} hint="Serve de meta semanal. Exemplo: 5" />
          </div>
          <Choices legend="Idioma dos recursos" type="radio" options={LANGUAGES} selected={form.language ? [form.language] : []} onToggle={(language) => set({ language })} />
        </>
      )}

      {filling && (
        <>
          {problem && <p role="alert" className="mt-4 text-danger">{problem}</p>}
          {save.isError && <p role="alert" className="mt-4 text-danger">{errorMessage(save.error)} Suas respostas foram mantidas.</p>}
          <div className="mt-8 flex flex-wrap gap-3">
            {step !== 'goals' && <Button onClick={back}>Voltar</Button>}
            <Button variant="primary" busy={save.isPending} onClick={next}>
              {step !== 'time' ? 'Avançar' : save.isPending ? 'Preparando sugestão' : save.isError ? 'Tentar de novo' : 'Ver sugestão'}
            </Button>
            {save.isError && <Button asChild variant="ghost"><Link to="/roadmap">Ir para o roadmap</Link></Button>}
          </div>
        </>
      )}

      {step === 'diagnostic' && diagnostic.data && (
        <DiagnosticStep
          questions={diagnostic.data.questions} recommended={save.data?.diagnostic_recommended ?? false}
          pending={attempt.isPending} error={attempt.error} onSkip={() => go('result')} onBack={back}
          onSubmit={(answers) => attempt.mutate(answers, { onSuccess: () => go('result') })}
        />
      )}
      {step === 'result' && <Result suggested={attempt.data?.suggested ?? save.data?.suggested ?? []} />}
    </div>
  )
}

interface DiagnosticStepProps {
  questions: NonNullable<ReturnType<typeof useDiagnostic>['data']>['questions']
  recommended: boolean
  pending: boolean
  error: unknown
  onSkip: () => void
  onBack: () => void
  onSubmit: (answers: Record<string, Answer>) => void
}

function DiagnosticStep({ questions, recommended, pending, error, onSkip, onBack, onSubmit }: DiagnosticStepProps) {
  const [index, setIndex] = useState(-1)
  const [drafts, setDrafts] = useState<Record<string, Draft>>({})
  const region = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (index >= 0) region.current?.focus()
  }, [index])
  const question = questions[index]
  const last = index === questions.length - 1

  if (!question) {
    return (
      <>
        <p className="mt-4 text-muted-foreground">
          São {questions.length} questões, sem cronômetro. O resultado só ajusta a sugestão de ponto de partida.
          {recommended && ' Pelas suas respostas, recomendamos fazer.'}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button onClick={() => setIndex(0)}>Fazer diagnóstico</Button><Button onClick={onSkip}>Pular</Button>
          <Button variant="ghost" onClick={onBack}>Voltar</Button>
        </div>
      </>
    )
  }
  const finish = () => {
    const answers: Record<string, Answer> = {}
    for (const q of questions) {
      const answer = toAnswer(q.type, drafts[q.slug])
      if (answer !== null) answers[q.slug] = answer
    }
    onSubmit(answers)
  }
  return (
    <>
      <div ref={region} tabIndex={-1} className="mt-6 outline-none">
        <p className="mb-2 text-muted-foreground">Questão {index + 1} de {questions.length}</p>
        <QuestionFields key={question.slug} question={question} value={drafts[question.slug]} onChange={(v) => setDrafts({ ...drafts, [question.slug]: v })} />
      </div>
      {error != null && <p role="alert" className="mt-4 text-danger">{errorMessage(error)} Suas respostas foram mantidas.</p>}
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => setIndex(index - 1)}>Voltar</Button>
        <Button variant="primary" busy={pending} onClick={() => (last ? finish() : setIndex(index + 1))}>
          {!last ? 'Avançar' : pending ? 'Preparando sugestão' : error != null ? 'Tentar de novo' : 'Concluir diagnóstico'}
        </Button>
        <Button variant="ghost" onClick={onSkip}>Pular</Button>
      </div>
    </>
  )
}

function Result({ suggested }: { suggested: Suggestion[] }) {
  const roadmap = useRoadmap()
  const title = (slug: string) => roadmap.data?.nodes.find((n) => n.slug === slug)?.title ?? 'Módulo sugerido'
  const [first, ...rest] = suggested
  const item = (s: Suggestion, action: ReactNode, big: boolean) => (
    <li key={s.module} className="border-b py-4">
      <h2 className={big ? 'text-xl font-semibold' : 'text-base font-medium'}>{title(s.module)}</h2>
      <p className="mt-1 text-muted-foreground">{s.reason}</p>
      {action}
    </li>
  )
  return (
    <>
      {first ? (
        <ul className="mt-4" aria-busy={roadmap.isPending}>
          {item(first, <Button asChild variant="primary" className="mt-4"><Link to={`/modulos/${first.module}`}>Começar módulo</Link></Button>, true)}
          {rest.map((s) => item(s, <Link to={`/modulos/${s.module}`} className="link mt-2 inline-block">Ver módulo</Link>, false))}
        </ul>
      ) : (
        <p className="mt-4">Ainda não há módulo para sugerir. Veja o roadmap completo e escolha por onde começar.</p>
      )}
      <p className="mt-6 text-muted-foreground">Isto é uma sugestão. Nenhum módulo foi marcado como dominado.</p>
      <Button asChild className="mt-4"><Link to="/roadmap">{first ? 'Escolher outro módulo' : 'Ver roadmap'}</Link></Button>
    </>
  )
}
