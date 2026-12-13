import { describe, expect, it } from 'vitest'
import { fmt, fmtPair, fmtPercent } from './format'
import { niceStep, snap, ticks } from './numbers'
import { createRandom } from './random'
import { createScale, linePath } from './scale'

const margin = { top: 0, right: 0, bottom: 0, left: 0 }

describe('fmt', () => {
  it('usa vírgula, sinal de menos e nunca mostra menos zero', () => {
    expect(fmt(1234.567)).toBe('1.234,57')
    expect(fmt(-0.5)).toBe('−0,5')
    expect(fmt(-0)).toBe('0')
    expect(fmt(-0.0001)).toBe('0')
    expect(fmtPair([3, -4.25])).toBe('(3; −4,25)')
    expect(fmtPercent(0.15384615)).toBe('15,38%')
  })
  it('descreve valores sem número e usa potência de dez nos enormes', () => {
    expect(fmt(NaN)).toBe('indefinido')
    expect(fmt(Infinity)).toBe('infinito')
    expect(fmt(-3.4e12)).toBe('−3,4 × 10¹²')
  })
})

describe('números', () => {
  it('encaixa na malha sem resíduo binário', () => {
    expect(snap(0.31, 0.1)).toBe(0.3)
    expect(snap(-1.3, 0.5)).toBe(-1.5)
  })
  it('gera marcas redondas', () => {
    expect(ticks(-1, 1, 0.5)).toEqual([-1, -0.5, 0, 0.5, 1])
    expect(ticks(0, 0.3, 0.1)).toEqual([0, 0.1, 0.2, 0.3])
    expect(niceStep(50, 5)).toBe(10)
    expect(niceStep(0)).toBe(1)
  })
})

describe('createRandom', () => {
  it('reproduz a sequência conhecida do Mulberry32 e fica em [0, 1)', () => {
    const random = createRandom(1)
    // Valores de referência da implementação original, com semente 1.
    expect(random()).toBeCloseTo(0.62707394058816, 12)
    expect(random()).toBeCloseTo(0.00273572118021, 12)
    const other = createRandom(7)
    const values = Array.from({ length: 1000 }, other)
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true)
  })
})

describe('createScale', () => {
  it('converte nos dois sentidos, com y para cima', () => {
    const s = createScale(200, 100, [-10, 10], [0, 50], margin)
    expect([s.x(0), s.y(50), s.y(0)]).toEqual([100, 0, 100])
    expect(s.invertX(s.x(3.5))).toBeCloseTo(3.5)
    expect(s.invertY(s.y(12))).toBeCloseTo(12)
  })
  it('mantém a mesma unidade nos dois eixos em "equal"', () => {
    const s = createScale(300, 'equal', [-6, 6], [-3, 3], margin)
    expect(s.height).toBe(150)
    expect(s.x(1) - s.x(0)).toBeCloseTo(s.y(0) - s.y(1))
  })
  it('interrompe o caminho em valor não finito', () => {
    const s = createScale(100, 100, [0, 1], [0, 1], margin)
    expect(linePath(s, [[0, 0], [1, 1], [2, Infinity], [0, 0]])).toBe('M0.00 100.00L100.00 0.00')
  })
})
