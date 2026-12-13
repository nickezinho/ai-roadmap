import { InlineMarkdown, Markdown } from './markdown/Markdown'
import { Alert } from './ui/alert'

interface AnswerFeedbackProps { correct: boolean; answer: string; given?: string; explanation: string }

export function AnswerFeedback({ correct, answer, given, explanation }: AnswerFeedbackProps) {
  return (
    <Alert tone={correct ? 'success' : 'danger'} title={correct ? 'Correto' : 'Ainda não'} className="mt-4">
      {given !== undefined && <p className="mt-1">Sua resposta: <InlineMarkdown>{given}</InlineMarkdown></p>}
      <p className="mt-1">Resposta correta: <InlineMarkdown>{answer}</InlineMarkdown></p>
      <Markdown className="mt-2 text-muted-foreground">{explanation}</Markdown>
    </Alert>
  )
}
