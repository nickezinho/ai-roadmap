import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

const TONES = {
  info: ['bg-info-soft', 'text-info'],
  danger: ['bg-danger-soft', 'text-danger'],
  success: ['bg-success-soft', 'text-success'],
  warning: ['bg-warning-soft', 'text-warning'],
} as const

interface AlertProps extends Omit<ComponentProps<'div'>, 'title'> {
  tone: keyof typeof TONES
  title: ReactNode
  action?: ReactNode
}

export function Alert({ tone, title, action, className, children, ...props }: AlertProps) {
  const [bg, fg] = TONES[tone]
  return (
    <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-3 rounded-md px-4 py-3 text-sm', bg, className)} {...props}>
      <div className="min-w-0 flex-1 basis-56">
        <p className={cn('font-semibold', fg)}>{title}</p>
        {children}
      </div>
      {action}
    </div>
  )
}
