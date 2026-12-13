import { useState } from 'react'
import type { Dashboard } from '@/api/types'
import { formatDay, formatMinutes, plural } from '@/lib/format'
import { axisTop } from './axis'

export function StudyChart({ days }: { days: Dashboard['daily_minutes'] }) {
  const [table, setTable] = useState(false)
  const [hovered, setHovered] = useState<number | null>(null)
  const total = days.reduce((sum, d) => sum + d.minutes, 0)
  const studied = days.filter((d) => d.minutes > 0)
  if (studied.length === 0) return <p className="text-muted-foreground">Nenhum estudo registrado neste período</p>

  const best = studied.reduce((a, b) => (b.minutes > a.minutes ? b : a))
  const top = axisTop(best.minutes)
  const summary = `${formatMinutes(total)} em ${plural(studied.length, 'dia', 'dias')} de estudo nos últimos ${days.length} dias. O maior foi ${formatDay(best.date)}, com ${formatMinutes(best.minutes)}.`
  const point = hovered === null ? undefined : days[hovered]

  return (
    <figure>
      {table ? (
        <div className="max-h-72 overflow-y-auto">
          <table className="w-full max-w-sm">
            <caption className="sr-only">Minutos de estudo por dia</caption>
            <thead><tr>{['Dia', 'Minutos'].map((h) => <th key={h} scope="col" className="border-b py-2 text-left text-xs font-medium text-muted-foreground">{h}</th>)}</tr></thead>
            <tbody>{days.map((d) => <tr key={d.date}><td className="border-b py-1.5">{formatDay(d.date)}</td><td className="border-b py-1.5 tabular-nums">{d.minutes}</td></tr>)}</tbody>
          </table>
        </div>
      ) : (
        <div role="img" aria-label={`Minutos de estudo por dia. ${summary}`}>
          <div className="grid grid-cols-[3.5rem_1fr]">
            <div className="mono relative h-36 text-muted-foreground">
              {[1, 0.5, 0].map((f) => <span key={f} className="absolute right-2 translate-y-1/2" style={{ bottom: `${f * 100}%` }}>{top * f}{f === 1 ? ' min' : ''}</span>)}
            </div>
            <div className="relative flex h-36 items-stretch border-b border-input" onPointerLeave={() => setHovered(null)}>
              {[1, 0.5].map((f) => <span key={f} className="absolute inset-x-0 border-t" style={{ bottom: `${f * 100}%` }} />)}
              {days.map((d, i) => (
                <div key={d.date} data-day={d.date} onPointerEnter={() => setHovered(i)} className={`relative flex flex-1 items-end px-px ${hovered === i ? 'bg-accent' : ''}`}>
                  {d.minutes > 0 && <div className="mx-auto w-full max-w-3 rounded-t-[3px] bg-chart-1" style={{ height: `max(2px, ${(d.minutes / top) * 100}%)` }} />}
                </div>
              ))}
            </div>
            <div className="col-start-2 mt-1 flex justify-between text-xs text-muted-foreground">
              {[days[0], days[Math.floor(days.length / 2)], days.at(-1)].map((d, i) => <span key={i}>{d && formatDay(d.date)}</span>)}
            </div>
          </div>
        </div>
      )}
      <figcaption className="mt-2 flex flex-wrap items-baseline justify-between gap-x-4 text-ui text-muted-foreground">
        <span className="min-h-5 flex-1 basis-64">{point && !table ? `${formatDay(point.date)}: ${formatMinutes(point.minutes)}` : summary}</span>
        <button type="button" className="link min-h-6" onClick={() => setTable(!table)}>{table ? 'Ver como gráfico' : 'Ver como tabela'}</button>
      </figcaption>
    </figure>
  )
}
