import { useId } from 'react'
import { Button } from '@/components/ui/button'

interface PresetsProps<T> {
  label?: string
  items: readonly { label: string; value: T }[]
  onPick: (value: T) => void
}

export function Presets<T>({ label = 'Exemplos', items, onPick }: PresetsProps<T>) {
  const id = useId()
  return (
    <div role="group" aria-labelledby={id}>
      <p id={id} className="mb-1.5 font-medium">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((item) => <Button key={item.label} onClick={() => onPick(item.value)}>{item.label}</Button>)}
      </div>
    </div>
  )
}
