export type Vec = readonly [number, number]
/** [a, b, c, d], lida por linhas: a e b em cima, c e d embaixo. */
export type Matrix = readonly [number, number, number, number]

export const IDENTITY: Matrix = [1, 0, 0, 1]
export const EPSILON = 1e-9

export const apply = ([a, b, c, d]: Matrix, [x, y]: Vec): Vec => [a * x + b * y, c * x + d * y]
/** Destinos dos dois eixos: as colunas. */
export const columns = ([a, b, c, d]: Matrix): readonly [Vec, Vec] => [[a, c], [b, d]]
/** Aplica `first` e depois `second`: a matriz é second · first. */
export function compose(second: Matrix, first: Matrix): Matrix {
  const [i, j] = columns(first)
  const [p, q] = [apply(second, i), apply(second, j)]
  return [p[0], q[0], p[1], q[1]]
}

export function determinant([a, b, c, d]: Matrix): number {
  const value = a * d - b * c
  return Math.abs(value) < EPSILON ? 0 : value
}

/** 2: plano inteiro. 1: tudo cai em uma reta. 0: tudo cai na origem. */
export function rank(m: Matrix): 0 | 1 | 2 {
  if (determinant(m) !== 0) return 2
  return m.some((value) => Math.abs(value) >= EPSILON) ? 1 : 0
}

/** Outro ponto com o mesmo destino de `p`, ou `null` quando a transformação não perde informação. */
export function twin(m: Matrix, p: Vec): Vec | null {
  const r = rank(m)
  if (r === 2) return null
  if (r === 0) return [p[0] + 1, p[1]]
  const [a, b, c, d] = m
  const kernel: Vec = Math.hypot(a, b) >= Math.hypot(c, d) ? [b, -a] : [d, -c]
  return [p[0] + kernel[0], p[1] + kernel[1]]
}
