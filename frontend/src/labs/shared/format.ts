const SUPERSCRIPT: Record<string, string> = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' }

/** Número em pt-BR, sem "−0" e com potência de dez a partir de um milhão. */
export function fmt(value: number, digits = 2): string {
  if (Number.isNaN(value)) return 'indefinido'
  if (!Number.isFinite(value)) return value > 0 ? 'infinito' : '−infinito'
  if (Math.abs(value) >= 1e6) {
    const [mantissa = '', exponent = ''] = value.toExponential(1).split('e')
    return `${mantissa.replace('.', ',').replace('-', '−')} × 10${[...exponent.replace('+', '')].map((c) => SUPERSCRIPT[c]).join('')}`
  }
  const text = value.toLocaleString('pt-BR', { maximumFractionDigits: digits, signDisplay: 'negative' })
  return text.replace('-', '−')
}

/** Ponto e vírgula entre coordenadas, porque a vírgula já é o separador decimal. */
export const fmtPair = (v: readonly [number, number], digits = 2) => `(${fmt(v[0], digits)}; ${fmt(v[1], digits)})`

export const fmtPercent = (ratio: number, digits = 2) => `${fmt(ratio * 100, digits)}%`
