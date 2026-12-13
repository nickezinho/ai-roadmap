import { useEffect, useId, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'

export interface Reading { label: string; value: string }

interface LabFrameProps {
  title: string
  /** Recebe o id da leitura textual, para o `describedBy` de cada `Plot`. */
  visual: (describedBy: string) => ReactNode
  controls: ReactNode
  readings: readonly Reading[]
  /** O que os valores atuais significam, em texto simples. */
  message: string
  /** Tabela com os dados do gráfico, quando a leitura não basta como equivalente. */
  details?: ReactNode
  onReset: () => void
}

/** Moldura comum (DESIGN_SYSTEM.md, seção 5, "Moldura de laboratório"). */
export function LabFrame({ title, visual, controls, readings, message, details, onReset }: LabFrameProps) {
  const id = useId()
  const [held, setHeld] = useState(false)
  const [announced, setAnnounced] = useState(message)
  // Região viva parada durante o arraste. Ao soltar, recebe a leitura final.
  if (!held && announced !== message) setAnnounced(message)

  useEffect(() => {
    if (!held) return undefined
    const release = () => setHeld(false)
    const events = ['pointerup', 'pointercancel', 'blur'] as const
    events.forEach((name) => window.addEventListener(name, release))
    return () => events.forEach((name) => window.removeEventListener(name, release))
  }, [held])

  return (
    <section aria-labelledby={`${id}-title`} className="@container border-y border-input pt-4 pb-6 text-sm" onPointerDown={() => setHeld(true)}>
      <h3 id={`${id}-title`} className="m-0 text-base font-semibold tracking-normal">Laboratório: {title}</h3>
      <p className="mt-0.5 mb-4 text-muted-foreground">Simulação educacional, calculada no seu navegador.</p>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 @4xl:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="min-w-0">{visual(`${id}-values ${id}-status`)}</div>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] content-start gap-5">
          {controls}
          <div>
            <dl id={`${id}-values`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4">
              {readings.map((item) => (
                <div key={item.label} className="col-span-2 grid grid-cols-subgrid border-b border-border py-1.5">
                  <dt className="text-muted-foreground">{item.label}</dt>
                  <dd className="text-right font-mono">{item.value}</dd>
                </div>
              ))}
            </dl>
            <p id={`${id}-status`} role="status" className={held ? 'sr-only' : 'mt-3 min-h-10'}>{announced}</p>
            {held && <p aria-hidden="true" className="mt-3 min-h-10">{message}</p>}
          </div>
          <div><Button variant="ghost" className="border-input" onClick={onReset}>Reiniciar</Button></div>
        </div>
      </div>
      {details}
    </section>
  )
}
