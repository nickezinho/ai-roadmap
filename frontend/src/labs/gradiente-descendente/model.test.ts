import { describe, expect, it } from 'vitest'
import { CURVES, descend, descendValley, diagnose, OVERFLOW, secantSlope, valley, valleyFactors, valleyGradient, type Curve } from './model'

const [parabola, narrow, square, twoValleys] = CURVES as [Curve, Curve, Curve, Curve]
const round = (digits: number) => (value: number) => Number(value.toFixed(digits))
const run = (curve: Curve, start: number, rate: number, steps: number) => diagnose(curve, descend(curve.derivative, start, rate, steps), steps)

describe('inclinação', () => {
  it('reproduz a tabela de h da aula 4', () => {
    expect([1, 0.1, 0.01, 0.001].map((h) => round(6)(secantSlope(square.f, 3, h)))).toEqual([7, 6.1, 6.01, 6.001])
  })
  it('concorda com a diferença central em todas as funções', () => {
    for (const { f, derivative } of CURVES) {
      for (const x of [-3, -0.7, 0, 1.9, 3.5]) expect((f(x + 1e-5) - f(x - 1e-5)) / 2e-5).toBeCloseTo(derivative(x), 5)
    }
  })
  it('usa o menor valor real de cada função como piso', () => {
    for (const { f, floor, xDomain } of CURVES) {
      let least = Infinity
      for (let x = xDomain[0]; x <= xDomain[1]; x += 0.001) least = Math.min(least, f(x))
      expect(least).toBeCloseTo(floor, 4)
    }
  })
})

describe('descida', () => {
  it('reproduz os caminhos impressos na aula 5', () => {
    const path = (rate: number) => descend(parabola.derivative, 0, rate, 8).slice(0, 6).map(round(2))
    expect(path(0.1)).toEqual([0, 0.6, 1.08, 1.46, 1.77, 2.02])
    expect(path(0.9)).toEqual([0, 5.4, 1.08, 4.54, 1.77, 3.98])
    expect(path(1.1)).toEqual([0, 6.6, -1.32, 8.18, -3.22, 10.46])
  })
  it('segue o fator 1 − 2η da teoria', () => {
    descend(parabola.derivative, 0, 0.1, 20).forEach((x, n) => expect(x - 3).toBeCloseTo(-3 * 0.8 ** n, 10))
  })
  it('para antes de estourar', () => {
    const path = descend(narrow.derivative, 0, 1.2, 100)
    expect(path.length).toBeLessThan(100)
    expect(path.every((x) => Math.abs(x) <= OVERFLOW)).toBe(true)
  })
  it('diagnostica cada linha da tabela da aula 5', () => {
    expect(run(parabola, 0, 0.1, 5)).toBe('approaching')
    expect(run(parabola, 0, 0.5, 1)).toBe('arrived')
    expect(run(parabola, 0, 0.9, 5)).toBe('zigzag')
    expect(run(parabola, 0, 1, 5)).toBe('bouncing')
    expect(run(parabola, 0, 1.1, 5)).toBe('diverging')
    expect(run(narrow, 0, 0.11, 5)).toBe('diverging')
    expect(run(narrow, 0, 1.2, 100)).toBe('diverging')
  })
  it('reconhece a partida e o ponto plano', () => {
    expect(run(parabola, 0, 0.1, 0)).toBe('start')
    expect(run(parabola, 3, 1.1, 10)).toBe('flat')
  })
  it('chega a vales diferentes conforme a partida', () => {
    const end = (start: number) => descend(twoValleys.derivative, start, 0.1, 500).at(-1)
    expect(end(-3)).toBeCloseTo(-2.1149, 4)
    expect(end(3)).toBeCloseTo(1.8608, 4)
  })
})

describe('vale de duas variáveis', () => {
  it('reproduz o gradiente da aula 4 e o vale alongado da aula 5', () => {
    expect(valleyGradient(3, [2, 1])).toEqual([4, 6])
    expect(valley(3, [2, 1])).toBe(7)
    const end = descendValley(25, [5, 1], 0.03, 20).at(-1) ?? [NaN, NaN]
    expect(end.map(round(4))).toEqual([1.4505, 0])
    expect(valleyFactors(25, 0.03).map(round(10))).toEqual([0.94, -0.5])
  })
  it('para antes de estourar e fica no mínimo se partir dele', () => {
    const path = descendValley(30, [5, 1], 1.2, 100)
    expect(path.length).toBeLessThan(100)
    expect(path.flat().every(Number.isFinite)).toBe(true)
    expect(descendValley(25, [0, 0], 1.2, 5).every(([x, y]) => x === 0 && y === 0)).toBe(true)
  })
})
