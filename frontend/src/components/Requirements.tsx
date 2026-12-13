import type { Requirement } from '@/api/types'
import { formatNumber } from '@/lib/format'
import { EvidenceLabel } from './EvidenceLabel'

function amount({ met, current, target }: Requirement): string {
  if (met) return 'Cumprido'
  if (current !== null && target !== null) return `${formatNumber(current)} de ${formatNumber(target)}`
  return 'Pendente'
}

export function Requirements({ items }: { items: Requirement[] }) {
  if (items.length === 0) return <p className="text-muted-foreground">Nenhum requisito definido</p>
  return (
    <ul className="grid gap-2">
      {items.map((r) => (
        <li key={r.code} className="flex items-baseline justify-between gap-3">
          <span>{r.label}{r.evidence && <><br /><EvidenceLabel type={r.evidence} /></>}</span>
          <span className="mono text-muted-foreground">{amount(r)}</span>
        </li>
      ))}
    </ul>
  )
}
