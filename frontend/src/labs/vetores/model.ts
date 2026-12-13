export type Vec = readonly [number, number]

/** Abaixo disto, um resultado é tratado como zero: é resíduo de arredondamento, não geometria. */
export const EPSILON = 1e-9

export const add = (u: Vec, v: Vec): Vec => [u[0] + v[0], u[1] + v[1]]
/** Seta que vai de v até u. */
export const subtract = (u: Vec, v: Vec): Vec => [u[0] - v[0], u[1] - v[1]]
export const norm = (v: Vec) => Math.hypot(v[0], v[1])
export const isZero = (v: Vec) => norm(v) < EPSILON

export function dot(u: Vec, v: Vec): number {
  const value = u[0] * v[0] + u[1] * v[1]
  return Math.abs(value) < EPSILON ? 0 : value
}

/** `null` quando um dos vetores é nulo: não há direção a comparar. */
export function cosine(u: Vec, v: Vec): number | null {
  if (isZero(u) || isZero(v)) return null
  return Math.min(1, Math.max(-1, dot(u, v) / (norm(u) * norm(v))))
}

/** Ângulo entre as setas, de 0 a 180 graus. */
export function angleBetween(u: Vec, v: Vec): number | null {
  const cos = cosine(u, v)
  return cos === null ? null : (Math.acos(cos) * 180) / Math.PI
}

/** Comprimento com sinal da sombra de u sobre v. */
export const shadow = (u: Vec, v: Vec): number | null => (isZero(v) ? null : dot(u, v) / norm(v))

/** A sombra como seta, sobre a reta de v. */
export function projection(u: Vec, v: Vec): Vec | null {
  if (isZero(v)) return null
  const factor = dot(u, v) / dot(v, v)
  return [v[0] * factor, v[1] * factor]
}

const direction = (v: Vec) => (isZero(v) ? 0 : Math.atan2(v[1], v[0]))

/** Giro anti-horário de u até v, de 0 a 360 graus. Com u nulo, conta a partir do eixo x. */
export function turnFrom(u: Vec, v: Vec): number | null {
  if (isZero(v)) return null
  const degrees = ((direction(v) - direction(u)) * 180) / Math.PI
  const turn = ((degrees % 360) + 360) % 360
  return turn > 360 - 1e-9 ? 0 : turn
}

/** Mantém o comprimento de v e o põe a `degrees` graus de u. */
export function turnTo(u: Vec, v: Vec, degrees: number): Vec {
  const angle = direction(u) + (degrees * Math.PI) / 180
  const length = norm(v)
  return [length * Math.cos(angle), length * Math.sin(angle)]
}
