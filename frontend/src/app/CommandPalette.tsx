import { Command } from 'cmdk'
import { Dialog } from 'radix-ui'
import { useNavigate } from 'react-router'
import { errorMessage } from '@/api/errors'
import { useRoadmap } from '@/api/queries'
import { normalize } from '@/lib/format'
import { NAV } from './nav'

const item = 'flex min-h-9 cursor-pointer items-center rounded-md px-3 data-[selected=true]:bg-accent data-[selected=true]:font-medium'
const group = '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:text-xs [&_[cmdk-group-heading]]:text-muted-foreground'

function Results({ go }: { go: (to: string) => void }) {
  const roadmap = useRoadmap()
  const nodes = roadmap.data?.nodes ?? []
  return (
    <Command.List className="max-h-[50dvh] overflow-y-auto p-2">
      {!roadmap.isPending && <Command.Empty className="px-3 py-6 text-muted-foreground">Nenhum resultado. Revise o termo.</Command.Empty>}
      <Command.Group heading="Telas" className={group}>
        {NAV.map((n) => <Command.Item key={n.to} value={n.to} keywords={[n.label]} onSelect={() => go(n.to)} className={item}>{n.label}</Command.Item>)}
      </Command.Group>
      {roadmap.isPending && <Command.Loading><p className="px-3 py-2 text-muted-foreground">Carregando módulos e aulas</p></Command.Loading>}
      {roadmap.isError && !roadmap.data && <p role="alert" className="px-3 py-2 text-danger">{errorMessage(roadmap.error)}</p>}
      {nodes.length > 0 && (
        <Command.Group heading="Módulos" className={group}>
          {nodes.map((n) => <Command.Item key={n.slug} value={`/modulos/${n.slug}`} keywords={[n.title]} onSelect={() => go(`/modulos/${n.slug}`)} className={item}>{n.title}</Command.Item>)}
        </Command.Group>
      )}
      {nodes.some((n) => n.lessons.length > 0) && (
        <Command.Group heading="Aulas" className={group}>
          {nodes.flatMap((n) => n.lessons).map((l) => <Command.Item key={l.slug} value={`/aulas/${l.slug}`} keywords={[l.title]} onSelect={() => go(`/aulas/${l.slug}`)} className={item}>{l.title}</Command.Item>)}
        </Command.Group>
      )}
    </Command.List>
  )
}

export function CommandPalette({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const navigate = useNavigate()
  const go = (to: string) => {
    onOpenChange(false)
    void navigate(to)
  }
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-[var(--scrim)]" />
        <Dialog.Content aria-describedby={undefined} className="fixed top-[12dvh] left-1/2 z-[var(--z-overlay)] w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 overflow-hidden rounded-lg border bg-popover shadow-[var(--shadow-overlay)]">
          <Dialog.Title className="sr-only">Ir para</Dialog.Title>
          <Command label="Buscar tela, módulo ou aula" filter={(_, search, keywords) => (normalize((keywords ?? []).join(' ')).includes(normalize(search)) ? 1 : 0)}>
            <Command.Input placeholder="Buscar tela, módulo ou aula" className="w-full border-b bg-transparent px-5 py-3 text-base outline-none" />
            <Results go={go} />
          </Command>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
