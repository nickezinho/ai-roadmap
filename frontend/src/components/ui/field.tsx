import { useId, type ComponentProps, type ReactNode } from 'react'
import { Input } from './input'

interface FieldProps extends ComponentProps<'input'> {
  label: string
  hint?: ReactNode
  error?: string
  /** Controle à direita do rótulo, como "Mostrar senha". */
  action?: ReactNode
}

export function Field({ label, hint, error, action, ...props }: FieldProps) {
  const id = useId()
  const described = [hint ? `${id}-hint` : '', error ? `${id}-error` : ''].filter(Boolean).join(' ')
  return (
    <div className="grid gap-1.5">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="font-medium">{label}</label>
        {action}
      </div>
      <Input id={id} aria-invalid={error ? true : undefined} aria-describedby={described || undefined} {...props} />
      {hint && <p id={`${id}-hint`} className="text-ui text-muted-foreground">{hint}</p>}
      {error && <p id={`${id}-error`} className="text-ui text-danger">{error}</p>}
    </div>
  )
}
