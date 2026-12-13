import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { Icon } from '@/components/Icon'
import { Button } from './button'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  side?: 'left' | 'right' | 'bottom'
  className?: string
  children: ReactNode
}

const SIDES = {
  left: 'inset-y-0 left-0 w-[min(20rem,88vw)] border-r',
  right: 'inset-y-0 right-0 w-full border-l md:w-[var(--panel-w)]',
  bottom: 'inset-x-0 bottom-0 max-h-[80dvh] rounded-t-lg border-t',
}

/** Painel sobreposto: prende o foco, fecha com Esc e devolve o foco a quem abriu. */
export function Sheet({ open, onOpenChange, title, side = 'right', className, children }: SheetProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[var(--z-overlay)] bg-[var(--scrim)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className={cn('fixed z-[var(--z-overlay)] overflow-y-auto bg-card px-6 pt-4 pb-8 shadow-[var(--shadow-overlay)]', SIDES[side], className)}
        >
          <div className="mb-2 flex items-center justify-between gap-3">
            <Dialog.Title className="text-base font-semibold">{title}</Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" className="-mr-2.5" aria-label="Fechar"><Icon name="close" /></Button>
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
