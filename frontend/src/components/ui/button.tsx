import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps, MouseEvent } from 'react'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex min-h-[var(--control-h)] items-center justify-center gap-2 rounded-md border px-3 text-center text-sm font-medium no-underline transition-colors duration-[var(--dur-fast)] [&_svg]:shrink-0 disabled:border-border disabled:bg-transparent disabled:text-subtle aria-disabled:border-border aria-disabled:bg-transparent aria-disabled:text-subtle',
  {
    variants: {
      variant: {
        primary: 'border-primary bg-primary text-primary-foreground hover:border-muted-foreground hover:bg-muted-foreground',
        outline: 'border-input hover:bg-accent',
        ghost: 'border-transparent hover:bg-accent',
        destructive: 'border-destructive bg-destructive text-destructive-foreground hover:bg-foreground hover:border-foreground',
      },
      size: { default: '', icon: 'w-[var(--control-h)] px-0' },
    },
    defaultVariants: { variant: 'outline', size: 'default' },
  },
)

interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
  /** Mantém o foco no botão e ignora novos cliques. O rótulo no gerúndio vem de quem usa. */
  busy?: boolean
}

export function Button({ className, variant, size, asChild, busy, onClick, type, ...props }: ButtonProps) {
  if (asChild) return <Slot.Root className={cn(buttonVariants({ variant, size }), className)} onClick={onClick} {...props} />
  const blocked = busy || props['aria-disabled'] === true || props['aria-disabled'] === 'true'
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (blocked) event.preventDefault()
    else onClick?.(event)
  }
  return <button type={type ?? 'button'} className={cn(buttonVariants({ variant, size }), className)} aria-busy={busy || undefined} onClick={handleClick} {...props} />
}
