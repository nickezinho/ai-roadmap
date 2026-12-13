export const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** Remove o resíduo binário de somas como 0,1 + 0,2. */
export const tidy = (value: number) => Number(value.toFixed(10))

export const snap = (value: number, step: number) => tidy(Math.round(value / step) * step)

/** Múltiplos de `step` dentro do intervalo, para as marcas dos eixos. */
export function ticks(min: number, max: number, step: number): number[] {
  const first = Math.ceil(min / step - 1e-9)
  const last = Math.floor(max / step + 1e-9)
  return Array.from({ length: Math.max(0, last - first + 1) }, (_, i) => tidy((first + i) * step))
}

/** Passo de marca "redondo" (1, 2 ou 5 vezes potência de dez) para cerca de `count` marcas. */
export function niceStep(span: number, count = 5): number {
  if (!(span > 0) || !Number.isFinite(span)) return 1
  const raw = span / count
  const power = 10 ** Math.floor(Math.log10(raw))
  const unit = raw / power
  return (unit <= 1 ? 1 : unit <= 2 ? 2 : unit <= 5 ? 5 : 10) * power
}
