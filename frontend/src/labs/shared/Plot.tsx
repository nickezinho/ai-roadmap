import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { fmt } from './format'
import { niceStep, ticks } from './numbers'
import { createScale, type Domain, type Margin, type Scale } from './scale'
import { useWidth } from './useWidth'

interface PlotProps {
  /** Nome acessível da figura. Os valores ficam na leitura textual, indicada em `describedBy`. */
  label: string
  describedBy: string
  xDomain: Domain
  yDomain: Domain
  height: number | 'equal'
  xLabel?: string
  yLabel?: string
  xStep?: number
  yStep?: number
  grid?: boolean
  /** Eixos passando pela origem, para planos cartesianos. */
  centered?: boolean
  margin?: Partial<Margin>
  className?: string
  children: (scale: Scale) => ReactNode
  /** Controles HTML sobre a figura. Ficam fora do `role="img"`, que esconde os próprios filhos. */
  overlay?: (scale: Scale) => ReactNode
}

const MARGIN: Margin = { top: 20, right: 12, bottom: 42, left: 44 }
const CENTERED: Margin = { top: 10, right: 10, bottom: 10, left: 10 }

export function Plot({ label, describedBy, xDomain, yDomain, height, xLabel, yLabel, xStep, yStep, grid, centered, margin, className, children, overlay }: PlotProps) {
  const [ref, width] = useWidth(640)
  const clip = useId()
  const scale = createScale(width, height, xDomain, yDomain, { ...(centered ? CENTERED : MARGIN), ...margin })
  const { left, right, top, bottom } = scale
  const xs = ticks(xDomain[0], xDomain[1], xStep ?? niceStep(xDomain[1] - xDomain[0], width < 420 ? 4 : 7))
  const ys = ticks(yDomain[0], yDomain[1], yStep ?? niceStep(yDomain[1] - yDomain[0], 4))
  const axisY = centered ? scale.y(0) : bottom
  const axisX = centered ? scale.x(0) : left
  return (
    <div ref={ref} className={cn('relative w-full', className)}>
      <svg
        role="img"
        aria-label={label}
        aria-describedby={describedBy}
        viewBox={`0 0 ${width} ${scale.height}`}
        className="block h-auto w-full fill-muted-foreground font-mono text-xs"
        strokeLinejoin="round"
      >
        <defs>
          <clipPath id={clip}><rect x={left} y={top} width={right - left} height={bottom - top} /></clipPath>
        </defs>
        {grid && (
          <path
            d={xs.map((v) => `M${scale.x(v)} ${top}V${bottom}`).join('') + ys.map((v) => `M${left} ${scale.y(v)}H${right}`).join('')}
            className="fill-none stroke-border"
          />
        )}
        <path d={`M${left} ${axisY}H${right}M${axisX} ${top}V${bottom}`} className="fill-none stroke-input" />
        {xs.map((v) => (centered && v === 0 ? null : (
          <text key={v} x={scale.x(v)} y={axisY + 16} textAnchor="middle" className="stroke-background" strokeWidth={4} paintOrder="stroke">{fmt(v)}</text>
        )))}
        {ys.map((v) => (centered && v === 0 ? null : (
          <text key={v} x={axisX - 6} y={scale.y(v) + 4} textAnchor="end" className="stroke-background" strokeWidth={4} paintOrder="stroke">{fmt(v, 4)}</text>
        )))}
        <g clipPath={`url(#${clip})`}>{children(scale)}</g>
        {xLabel && <text x={right} y={centered ? axisY - 6 : bottom + 34} textAnchor="end">{xLabel}</text>}
        {yLabel && <text x={axisX + 8} y={top + (centered ? 10 : -6)}>{yLabel}</text>}
      </svg>
      {overlay?.(scale)}
    </div>
  )
}
