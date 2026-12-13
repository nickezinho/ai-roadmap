import type { Answer, AnswerKey, Question } from '@/api/types'
import { formatNumber, joinList, parseDecimal } from '@/lib/format'

/** O que está marcado na tela: ids ou o texto digitado na numérica. */
export type Draft = string[] | string

/** Resposta no formato da API, ou null se estiver em branco ou não for número. */
export function toAnswer(type: Question['type'], draft: Draft | undefined): Answer | null {
  if (type === 'numeric') return typeof draft === 'string' ? parseDecimal(draft) : null
  return Array.isArray(draft) && draft.length > 0 ? draft : null
}

/** Texto em Markdown da resposta, com o conteúdo das alternativas. */
export function describeAnswer(question: Question, answer: AnswerKey | null): string {
  if (answer === null) return 'Em branco'
  if (typeof answer === 'number') return formatNumber(answer)
  if (Array.isArray(answer)) return joinList(answer.map((id) => question.options.find((o) => o.id === id)?.text ?? id))
  const margin = answer.tolerance ? `, com margem de ${formatNumber(answer.tolerance)}` : ''
  return `${formatNumber(answer.value)}${margin}`
}
