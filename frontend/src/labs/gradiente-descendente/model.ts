export interface Curve {
  id: string
  label: string
  f: (x: number) => number
  derivative: (x: number) => number
  /** Segunda derivada, quando é constante. Define o fator de contração 1 − η·curvatura. */
  curvature: number | null
  /** Menor valor da função. */
  floor: number
  xDomain: readonly [number, number]
  yMax: number
}

const TWO_VALLEYS = (x: number) => (x * x - 4) ** 2 / 16 + x / 4

export const CURVES: readonly Curve[] = [
  { id: 'parabola', label: '(x − 3)²', f: (x) => (x - 3) ** 2, derivative: (x) => 2 * (x - 3), curvature: 2, floor: 0, xDomain: [-4, 10], yMax: 50 },
  { id: 'fechada', label: '10(x − 3)²', f: (x) => 10 * (x - 3) ** 2, derivative: (x) => 20 * (x - 3), curvature: 20, floor: 0, xDomain: [-1, 7], yMax: 160 },
  { id: 'quadrado', label: 'x²', f: (x) => x * x, derivative: (x) => 2 * x, curvature: 2, floor: 0, xDomain: [-5, 5], yMax: 26 },
  // Mínimo global em x ≈ −2,1149, raiz de x³ − 4x + 1 = 0.
  { id: 'dois-vales', label: '(x² − 4)²/16 + x/4, dois vales', f: TWO_VALLEYS, derivative: (x) => (x * (x * x - 4) + 1) / 4, curvature: null, floor: TWO_VALLEYS(-2.114907541476756), xDomain: [-4, 4], yMax: 10 },
]

/** Inclinação média entre x e x + h. */
export const secantSlope = (f: (x: number) => number, x: number, h: number) => (f(x + h) - f(x)) / h

/** Além disto o ponto já divergiu. Parar aqui evita infinito e NaN nos gráficos. */
export const OVERFLOW = 1e12

/** Posições do passo 0 ao último. Fica mais curta que `steps + 1` se passar de OVERFLOW. */
export function descend(derivative: (x: number) => number, start: number, rate: number, steps: number): number[] {
  const path = [start]
  let x = start
  for (let i = 0; i < steps; i += 1) {
    x -= rate * derivative(x)
    if (!Number.isFinite(x) || Math.abs(x) > OVERFLOW) break
    path.push(x)
  }
  return path
}

export type Diagnosis = 'start' | 'flat' | 'arrived' | 'diverging' | 'bouncing' | 'zigzag' | 'approaching' | 'unstable'

/** Lê o comportamento só pelo caminho percorrido, como quem olha a curva de perda. */
export function diagnose(curve: Pick<Curve, 'f' | 'derivative'>, path: readonly number[], steps: number): Diagnosis {
  const first = path[0] ?? 0
  if (Math.abs(curve.derivative(first)) < 1e-9) return 'flat'
  if (steps === 0) return 'start'
  if (path.length <= steps) return 'diverging'
  const last = path[path.length - 1] ?? first
  const previous = path[path.length - 2] ?? first
  const [lossFirst, lossPrevious, lossLast] = [curve.f(first), curve.f(previous), curve.f(last)]
  const tolerance = 1e-9 * Math.max(1, Math.abs(lossFirst))
  if (Math.abs(curve.derivative(last)) < 1e-3) return 'arrived'
  if (lossLast > lossFirst + tolerance) return 'diverging'
  if (Math.abs(lossLast - lossPrevious) <= tolerance && Math.abs(last - previous) > 1e-6) return 'bouncing'
  if (lossLast > lossPrevious + tolerance) return 'unstable'
  // Trocou de lado: a inclinação mudou de sinal no último passo.
  return curve.derivative(last) * curve.derivative(previous) < 0 ? 'zigzag' : 'approaching'
}

/** Vale f(x, y) = x² + k·y². */
export type Point = readonly [number, number]
export const valley = (k: number, [x, y]: Point) => x * x + k * y * y
export const valleyGradient = (k: number, [x, y]: Point): Point => [2 * x, 2 * k * y]

export function descendValley(k: number, start: Point, rate: number, steps: number): Point[] {
  const path = [start]
  let point = start
  for (let i = 0; i < steps; i += 1) {
    // As duas parciais são medidas no mesmo ponto, antes de qualquer atualização.
    const gradient = valleyGradient(k, point)
    point = [point[0] - rate * gradient[0], point[1] - rate * gradient[1]]
    if (Math.abs(point[0]) > OVERFLOW || Math.abs(point[1]) > OVERFLOW) break
    path.push(point)
  }
  return path
}

/** Por quanto cada coordenada é multiplicada a cada passo. */
export const valleyFactors = (k: number, rate: number): Point => [1 - 2 * rate, 1 - 2 * k * rate]
