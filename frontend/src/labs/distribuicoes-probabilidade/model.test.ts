import { describe, expect, it } from 'vitest'
import { density, histogram, moments, sample, summarize, type Distribution } from './model'

const ALL: Distribution[] = [
  { kind: 'normal', mean: 1, sd: 2 },
  { kind: 'uniform', start: -2, width: 4 },
  { kind: 'binomial', trials: 10, p: 0.3 },
  { kind: 'poisson', rate: 3 },
]

describe('teoria', () => {
  it('bate com valores tabelados', () => {
    expect(density({ kind: 'normal', mean: 0, sd: 1 }, 0)).toBeCloseTo(0.3989422804, 9)
    expect(density({ kind: 'normal', mean: 0, sd: 1 }, 1)).toBeCloseTo(0.2419707245, 9)
    expect(density({ kind: 'uniform', start: -2, width: 4 }, 0)).toBe(0.25)
    expect(density({ kind: 'uniform', start: -2, width: 4 }, 3)).toBe(0)
    expect(density({ kind: 'binomial', trials: 10, p: 0.5 }, 5)).toBeCloseTo(252 / 1024, 12)
    expect(density({ kind: 'poisson', rate: 3 }, 2)).toBeCloseTo(4.5 * Math.exp(-3), 12)
    expect(moments({ kind: 'uniform', start: -2, width: 4 })).toEqual({ mean: 0, variance: 16 / 12 })
    expect(moments({ kind: 'binomial', trials: 10, p: 0.3 }).variance).toBeCloseTo(2.1, 12)
  })
  it('soma 1 nas discretas', () => {
    for (const d of ALL.slice(2)) {
      expect(Array.from({ length: 60 }, (_, k) => density(d, k)).reduce((a, b) => a + b, 0)).toBeCloseTo(1, 10)
    }
  })
  it('aceita os casos sem variação', () => {
    expect(density({ kind: 'binomial', trials: 4, p: 0 }, 0)).toBe(1)
    expect(density({ kind: 'binomial', trials: 4, p: 1 }, 4)).toBe(1)
    expect(density({ kind: 'poisson', rate: 0 }, 0)).toBe(1)
    expect(sample({ kind: 'poisson', rate: 0 }, 20, 1).every((x) => x === 0)).toBe(true)
    expect(sample({ kind: 'binomial', trials: 4, p: 1 }, 20, 1).every((x) => x === 4)).toBe(true)
  })
})

describe('amostra', () => {
  it.each(ALL)('$kind: repete com a mesma semente e muda com outra', (d) => {
    expect(sample(d, 50, 1)).toEqual(sample(d, 50, 1))
    expect(sample(d, 50, 1)).not.toEqual(sample(d, 50, 2))
  })
  it.each(ALL)('$kind: média e variância se aproximam da teoria', (d) => {
    const n = 20_000
    const { mean, variance } = moments(d)
    const observed = summarize(sample(d, n, 42))
    // Cinco erros padrão para a média; 6% para a variância.
    expect(Math.abs((observed.mean ?? NaN) - mean)).toBeLessThan(5 * Math.sqrt(variance / n))
    expect(Math.abs((observed.variance ?? NaN) / variance - 1)).toBeLessThan(0.06)
  })
  it('usa n − 1 e não inventa variância para um valor só', () => {
    expect(summarize([2, 4, 4, 4, 5, 5, 7, 9])).toEqual({ mean: 5, variance: 32 / 7 })
    expect(summarize([3])).toEqual({ mean: 3, variance: null })
    expect(summarize([])).toEqual({ mean: null, variance: null })
  })
  it('conta no histograma o que cai fora', () => {
    const { bins, outside } = histogram([-11, -10, 0, 9.99, 10, 12], -10, 10, 4)
    expect(bins.map((bin) => bin.count)).toEqual([1, 0, 1, 2])
    expect(outside).toBe(2)
  })
})
