import { useId } from 'react'
import type { Counts } from './model'

const SIDE = 100

/** Casas de `start` a `start + count`, linha a linha, em uma grade de 100 por 100. */
function cells(start: number, count: number): string {
  let path = ''
  let position = start
  const end = start + count
  while (position < end) {
    const column = position % SIDE
    const row = Math.floor(position / SIDE)
    // Linhas completas viram um retângulo só.
    const full = column === 0 ? Math.floor((end - position) / SIDE) : 0
    const width = full > 0 ? SIDE : Math.min(SIDE - column, end - position)
    const height = Math.max(1, full)
    path += `M${column} ${row}h${width}v${height}h${-width}z`
    position += width * height
  }
  return path
}

/** Cada casa é uma pessoa. Textura e posição distinguem os grupos, além da cor. */
export function PeopleGrid({ counts, describedBy }: { counts: Counts; describedBy: string }) {
  const id = useId()
  const { truePositive, falseNegative, falsePositive, trueNegative } = counts
  const groups = [
    { name: 'Doentes com teste positivo', count: truePositive, fill: 'fill-chart-2', hatch: null },
    { name: 'Doentes com teste negativo', count: falseNegative, fill: 'fill-background', hatch: { d: 'M0 0H2', color: 'stroke-chart-2' } },
    { name: 'Saudáveis com teste positivo', count: falsePositive, fill: 'fill-background', hatch: { d: 'M0 2L2 0', color: 'stroke-chart-1' } },
    { name: 'Saudáveis com teste negativo', count: trueNegative, fill: 'fill-accent', hatch: null },
  ]
  let start = 0
  const areas = groups.map((group, index) => {
    const d = cells(start, group.count)
    start += group.count
    return { ...group, d, pattern: `${id}-${index}` }
  })
  return (
    <div>
      <svg role="img" aria-label="Grade com 10.000 pessoas, separadas por doença e resultado do teste" aria-describedby={describedBy} viewBox="0 0 100 100" className="block w-full max-w-[28rem] border border-input">
        <defs>
          {areas.map((area) => area.hatch && (
            <pattern key={area.pattern} id={area.pattern} width="2" height="2" patternUnits="userSpaceOnUse">
              <path d={area.hatch.d} className={area.hatch.color} strokeWidth={0.9} />
            </pattern>
          ))}
        </defs>
        {areas.map((area) => (
          <g key={area.name}>
            <path d={area.d} className={area.fill} />
            {area.hatch && <path d={area.d} fill={`url(#${area.pattern})`} />}
          </g>
        ))}
      </svg>
      <div className="mt-3 grid gap-1.5">
        {areas.map((area) => (
          <p key={area.name} className="flex items-center gap-2">
            <svg width="16" height="16" viewBox="0 0 4 4" aria-hidden="true" className="shrink-0 border border-input">
              <rect width="4" height="4" className={area.fill} />
              {area.hatch && <rect width="4" height="4" fill={`url(#${area.pattern})`} />}
            </svg>
            {area.name}
          </p>
        ))}
      </div>
    </div>
  )
}
