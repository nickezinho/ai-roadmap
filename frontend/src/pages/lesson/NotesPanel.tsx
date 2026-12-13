import { useEffect, useRef, useState } from 'react'
import { errorMessage } from '@/api/errors'
import { useMe, useNote, useSaveNote } from '@/api/queries'
import { ErrorState } from '@/components/ErrorState'
import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { readDraft, writeDraft } from '@/lib/drafts'
import { formatNumber, formatTime } from '@/lib/format'
import { useDebounced } from '@/lib/hooks'

const MAX = 20_000

/** Painel sem prender o foco: dá para ler a aula e anotar ao mesmo tempo. */
export function NotesPanel({ lesson, onClose }: { lesson: string; onClose: () => void }) {
  const note = useNote(lesson, true)
  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions
    <aside
      aria-label="Notas da aula" onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="fixed inset-y-0 right-0 z-[var(--z-panel)] flex w-full flex-col border-l bg-card px-6 pt-3 pb-18 shadow-[var(--shadow-overlay)] md:w-[var(--panel-w)] md:pb-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Notas da aula</h2>
        <Button variant="ghost" size="icon" className="-mr-2.5" aria-label="Fechar notas" onClick={onClose}><Icon name="close" /></Button>
      </div>
      {note.data ? <Editor key={lesson} lesson={lesson} saved={note.data.body} updatedAt={note.data.updated_at} /> : note.isError ? (
        <ErrorState title="Não foi possível carregar suas notas" error={note.error} onRetry={() => void note.refetch()} retrying={note.isFetching} />
      ) : <Loading label="Carregando notas" className="mt-3"><Skeleton className="h-40" /></Loading>}
    </aside>
  )
}

function Editor({ lesson, saved, updatedAt }: { lesson: string; saved: string; updatedAt: string | null }) {
  const user = useMe().data?.id
  const draftKey = `note.${user}.${lesson}`
  const [text, setText] = useState(() => readDraft<string>(draftKey) ?? saved)
  const save = useSaveNote(lesson)
  const settled = useDebounced(text, 800)
  const area = useRef<HTMLTextAreaElement>(null)
  useEffect(() => area.current?.focus(), [])

  const { mutate } = save
  const tooLong = text.length > MAX
  useEffect(() => {
    if (settled === saved) {
      // Só apaga o rascunho se nada mais novo foi digitado.
      if (readDraft<string>(draftKey) === saved) writeDraft(draftKey, null)
    } else if (settled.length <= MAX) mutate(settled)
    // `saved` muda quando o próprio salvamento termina; o texto parado é que dispara.
  }, [settled, saved, mutate, draftKey])

  // Fechar ou sair antes da pausa ainda salva.
  const latest = useRef({ text, saved })
  useEffect(() => {
    latest.current = { text, saved }
  })
  useEffect(() => () => {
    const { text: current, saved: last } = latest.current
    if (current !== last && current.length <= MAX) mutate(current)
  }, [mutate])

  const status = save.isPending || (text !== saved && !save.isError && !tooLong) ? 'Salvando' : updatedAt && !save.isError ? `Salvo às ${formatTime(updatedAt)}` : ''
  return (
    <>
      <textarea
        ref={area} aria-label="Sua nota" value={text} aria-invalid={tooLong || undefined}
        onChange={(e) => {
          setText(e.target.value)
          writeDraft(draftKey, e.target.value)
        }}
        className="mt-3 min-h-40 flex-1 resize-none rounded-md border border-input bg-transparent p-3 text-base aria-invalid:border-danger md:text-sm"
      />
      <p role="status" className="mt-2 min-h-5 text-ui text-muted-foreground">{status}</p>
      {tooLong && <p role="alert" className="text-danger">A nota passou de {formatNumber(MAX)} caracteres. Encurte para salvar.</p>}
      {save.isError && !tooLong && (
        <div role="alert" className="text-danger"><p>Não salvo. {errorMessage(save.error)} O texto está guardado neste dispositivo.</p><Button className="mt-2" onClick={() => mutate(text)}>Salvar de novo</Button></div>
      )}
    </>
  )
}
