import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return (
    <input
      className={cn(
        'min-h-[var(--control-h)] w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-base aria-invalid:border-danger md:text-sm',
        className,
      )}
      {...props}
    />
  )
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      className={cn('min-h-[var(--control-h)] min-w-0 rounded-md border border-input bg-background px-2 text-base md:text-sm', className)}
      {...props}
    />
  )
}
