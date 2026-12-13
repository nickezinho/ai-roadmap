import { useId, useState } from 'react'
import { Input } from '@/components/ui/input'
import { parseDecimal } from '@/lib/format'
import { fmt } from './format'
import { clamp } from './numbers'

interface ParamControlProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  integer?: boolean
  /** Casas decimais mostradas. O valor guardado não é arredondado. */
  digits?: number
  onChange: (value: number) => void
}

/** Controle deslizante nativo e campo para o valor exato. O campo aceita vírgula ou ponto. */
export function ParamControl({ label, value, min, max, step, unit, integer, digits = 4, onChange }: ParamControlProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const parsed = draft === null ? value : parseDecimal(draft)
  const valid = parsed !== null && parsed >= min && parsed <= max && (!integer || Number.isInteger(parsed))

  const edit = (text: string) => {
    setDraft(text)
    const next = parseDecimal(text)
    if (next !== null && next >= min && next <= max && (!integer || Number.isInteger(next))) onChange(next)
  }
  const finish = () => {
    if (draft !== null && parsed !== null && !valid) onChange(clamp(integer ? Math.round(parsed) : parsed, min, max))
    setDraft(null)
  }
  return (
    <div>
      <label htmlFor={id} className="font-medium">{label}</label>
      <div className="flex items-center gap-3">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-valuetext={`${fmt(value, digits)}${unit ?? ''}`}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-[max(1.5rem,var(--control-h))] min-w-0 flex-1 accent-foreground"
        />
        <span className="flex w-24 shrink-0 items-center gap-1">
          <Input
            type="text"
            inputMode={min < 0 ? 'text' : integer ? 'numeric' : 'decimal'}
            autoComplete="off"
            aria-label={`${label}, valor exato${unit ? ` em ${unit}` : ''}`}
            aria-invalid={!valid || undefined}
            aria-describedby={valid ? undefined : `${id}-error`}
            className="px-2 font-mono"
            value={draft ?? fmt(value, digits)}
            onChange={(event) => edit(event.target.value)}
            onBlur={finish}
            onKeyDown={(event) => {
              if (event.key === 'Enter') finish()
            }}
          />
          {unit && <span aria-hidden="true" className="text-muted-foreground">{unit}</span>}
        </span>
      </div>
      {!valid && (
        <p id={`${id}-error`} className="mt-1 text-ui text-danger">
          Use um número{integer ? ' inteiro' : ''} de {fmt(min, 4)} a {fmt(max, 4)}.
        </p>
      )}
    </div>
  )
}
