import type { Scale } from './scale'

export type Series = 1 | 2 | 3 | 4 | 5

/** Cor, tracejado e marcador andam juntos: a cor nunca é o único sinal. */
const STROKE: Record<Series, string> = { 1: 'stroke-chart-1', 2: 'stroke-chart-2', 3: 'stroke-chart-3', 4: 'stroke-chart-4', 5: 'stroke-chart-5' }
const FILL: Record<Series, string> = { 1: 'fill-chart-1', 2: 'fill-chart-2', 3: 'fill-chart-3', 4: 'fill-chart-4', 5: 'fill-chart-5' }
const DASH: Record<Series, string | undefined> = { 1: undefined, 2: '7 4', 3: '2 4', 4: '10 3 2 3', 5: '4 2' }

type Point = readonly [number, number]

interface LineProps { d: string; series: Series; width?: number; dash?: string | null }

export const Line = ({ d, series, width = 2, dash }: LineProps) => (
  <path d={d} className={`fill-none ${STROKE[series]}`} strokeWidth={width} strokeDasharray={dash === null ? undefined : (dash ?? DASH[series])} />
)

/** Círculo, quadrado ou triângulo, em px. */
export function Marker({ x, y, series, size = 4, hollow }: { x: number; y: number; series: Series; size?: number; hollow?: boolean }) {
  const className = `${STROKE[series]} ${hollow ? 'fill-background' : FILL[series]}`
  if (series === 2) return <rect x={x - size} y={y - size} width={size * 2} height={size * 2} className={className} strokeWidth={1.5} />
  if (series === 3) return <path d={`M${x} ${y - size * 1.2}L${x + size * 1.2} ${y + size}H${x - size * 1.2}Z`} className={className} strokeWidth={1.5} />
  return <circle cx={x} cy={y} r={size} className={className} strokeWidth={1.5} />
}

export function Label({ x, y, children, anchor = 'middle' }: { x: number; y: number; children: string; anchor?: 'start' | 'middle' | 'end' }) {
  return <text x={x} y={y} textAnchor={anchor} className="fill-foreground stroke-background" strokeWidth={4} paintOrder="stroke">{children}</text>
}

interface ArrowProps {
  scale: Scale
  from?: Point
  to: Point
  series: Series
  label?: string
  width?: number
  dash?: string | null
}

/** Seta em coordenadas de dados. Vetor nulo vira um ponto, porque não há direção a mostrar. */
export function Arrow({ scale, from = [0, 0], to, series, label, width = 2.5, dash }: ArrowProps) {
  const [x1, y1, x2, y2] = [scale.x(from[0]), scale.y(from[1]), scale.x(to[0]), scale.y(to[1])]
  const length = Math.hypot(x2 - x1, y2 - y1)
  if (length < 0.5) return <Marker x={x1} y={y1} series={series} size={5} />
  const [dx, dy] = [(x2 - x1) / length, (y2 - y1) / length]
  const head = Math.min(12, length)
  const [bx, by] = [x2 - dx * head, y2 - dy * head]
  return (
    <g>
      <Line d={`M${x1} ${y1}L${bx} ${by}`} series={series} width={width} dash={dash} />
      <path d={`M${x2} ${y2}L${bx - dy * 5} ${by + dx * 5}L${bx + dy * 5} ${by - dx * 5}Z`} className={FILL[series]} />
      {label && <Label x={x2 + dx * 18} y={y2 + dy * 18 + 4}>{label}</Label>}
    </g>
  )
}

/** Amostra para legenda, com o mesmo traço e marcador do gráfico. */
export const Swatch = ({ series }: { series: Series }) => (
  <svg width="32" height="12" aria-hidden="true" className="inline-block shrink-0">
    <Line d="M0 6H32" series={series} />
    <Marker x={16} y={6} series={series} />
  </svg>
)
