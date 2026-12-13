import type { ReactNode } from 'react'
import { useDelayed } from '@/lib/hooks'
import { cn } from '@/lib/utils'

export const Skeleton = ({ className }: { className?: string }) => <div className={cn('rounded-sm bg-muted', className)} />

/** Região em carregamento. O esqueleto só aparece depois de 200 ms. */
export function Loading({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  const visible = useDelayed()
  return (
    <div aria-busy="true" className={className}>
      <p role="status" className="sr-only">{visible ? label : ''}</p>
      <div aria-hidden="true" className={visible ? undefined : 'invisible'}>{children}</div>
    </div>
  )
}
