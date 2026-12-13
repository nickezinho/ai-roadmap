export type Domain = readonly [number, number]

export interface Margin { top: number; right: number; bottom: number; left: number }

export interface Scale {
  width: number
  height: number
  left: number
  right: number
  top: number
  bottom: number
  xDomain: Domain
  yDomain: Domain
  x: (value: number) => number
  y: (value: number) => number
  invertX: (px: number) => number
  invertY: (px: number) => number
  contains: (x: number, y: number) => boolean
}

/** `height: 'equal'` usa a mesma escala nos dois eixos, para que ângulos e áreas apareçam sem distorção. */
export function createScale(width: number, height: number | 'equal', xDomain: Domain, yDomain: Domain, margin: Margin): Scale {
  const innerWidth = Math.max(1, width - margin.left - margin.right)
  const xSpan = xDomain[1] - xDomain[0]
  const ySpan = yDomain[1] - yDomain[0]
  const innerHeight = height === 'equal' ? (innerWidth * ySpan) / xSpan : Math.max(1, height - margin.top - margin.bottom)
  const bottom = margin.top + innerHeight
  return {
    width,
    height: bottom + margin.bottom,
    left: margin.left,
    right: margin.left + innerWidth,
    top: margin.top,
    bottom,
    xDomain,
    yDomain,
    x: (value) => margin.left + ((value - xDomain[0]) / xSpan) * innerWidth,
    y: (value) => bottom - ((value - yDomain[0]) / ySpan) * innerHeight,
    invertX: (px) => xDomain[0] + ((px - margin.left) / innerWidth) * xSpan,
    invertY: (px) => yDomain[0] + ((bottom - px) / innerHeight) * ySpan,
    contains: (x, y) => x >= xDomain[0] && x <= xDomain[1] && y >= yDomain[0] && y <= yDomain[1],
  }
}

/** Caminho SVG por pontos de dados. Para no primeiro valor não finito. */
export function linePath(scale: Scale, points: readonly (readonly [number, number])[]): string {
  const limit = 1e5
  let path = ''
  for (const [x, y] of points) {
    if (!Number.isFinite(x) || !Number.isFinite(y)) break
    const px = Math.min(limit, Math.max(-limit, scale.x(x)))
    const py = Math.min(limit, Math.max(-limit, scale.y(y)))
    path += `${path ? 'L' : 'M'}${px.toFixed(2)} ${py.toFixed(2)}`
  }
  return path
}
