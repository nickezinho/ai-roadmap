import { useId, type ReactNode } from 'react'
import type { Question } from '@/api/types'
import { parseDecimal } from '@/lib/format'
import type { Draft } from './answers'
import { InlineMarkdown, Markdown } from './markdown/Markdown'
import { Input } from './ui/input'

interface QuestionFieldsProps {
  question: Question
  value: Draft | undefined
  onChange: (value: Draft) => void
  /** Número da questão, quando há várias. */
  number?: number
  disabled?: boolean
  children?: ReactNode
}

/** Enunciado e controles de uma pergunta, iguais em aula, quiz e diagnóstico. */
export function QuestionFields({ question, value, onChange, number, disabled, children }: QuestionFieldsProps) {
  const id = useId()
  const selected = Array.isArray(value) ? value : []
  const text = typeof value === 'string' ? value : ''
  const invalid = question.type === 'numeric' && text.trim() !== '' && parseDecimal(text) === null
  const toggle = (option: string) =>
    onChange(question.type === 'single' ? [option] : selected.includes(option) ? selected.filter((o) => o !== option) : [...selected, option])

  return (
    <div role="group" aria-labelledby={`${id}-prompt`} className="text-sm">
      <div id={`${id}-prompt`} className="flex gap-2 text-base font-medium">
        {number !== undefined && <span className="text-muted-foreground"><span className="sr-only">Questão </span>{number}.</span>}
        <Markdown className="min-w-0 flex-1 [&>*+*]:mt-3">{question.prompt}</Markdown>
      </div>
      {question.type === 'multiple' && <p className="mt-1 text-muted-foreground">Marque todas as corretas</p>}
      {question.type === 'numeric' ? (
        <div className="mt-3 max-w-60">
          <label htmlFor={`${id}-n`} className="mb-1.5 block">Sua resposta, em número</label>
          <Input
            id={`${id}-n`} inputMode="text" autoComplete="off" value={text} disabled={disabled}
            aria-invalid={invalid || undefined} aria-describedby={invalid ? `${id}-err` : undefined}
            onChange={(e) => onChange(e.target.value)}
          />
          {invalid && <p id={`${id}-err`} className="mt-1 text-ui text-danger">Digite só o número, como 0,5 ou -2.</p>}
        </div>
      ) : (
        <div className="mt-2">
          {question.options.map((option) => (
            // O texto do rótulo vem do Markdown da alternativa, que a regra não enxerga.
            // eslint-disable-next-line jsx-a11y/label-has-associated-control
            <label key={option.id} className="flex min-h-11 items-center gap-3 border-b py-2 hover:bg-accent">
              <input
                type={question.type === 'single' ? 'radio' : 'checkbox'} name={id} value={option.id} disabled={disabled}
                checked={selected.includes(option.id)} onChange={() => toggle(option.id)}
              />
              <span className="min-w-0"><InlineMarkdown>{option.text}</InlineMarkdown></span>
            </label>
          ))}
        </div>
      )}
      {children}
    </div>
  )
}
