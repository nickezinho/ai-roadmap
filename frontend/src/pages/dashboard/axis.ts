/** Topo do eixo em um número redondo de minutos, sempre par de marcas inteiras. */
export function axisTop(max: number): number {
  return [10, 20, 30, 60, 120, 180, 240, 360, 480].find((n) => n >= max) ?? Math.ceil(max / 120) * 120
}
