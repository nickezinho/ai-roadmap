import { describe, expect, it } from 'vitest'
import { evidence, expectedCounts, likelihoodRatio, posterior, wholeCounts } from './model'

const square = { prior: 0.01, sensitivity: 0.9, falseAlarm: 0.05 }

describe('teorema de Bayes', () => {
  it('reproduz a praça da aula 6', () => {
    const counts = expectedCounts(square, 10_000)
    expect(counts.truePositive).toBeCloseTo(90, 9)
    expect(counts.falsePositive).toBeCloseTo(495, 9)
    expect(counts.falseNegative).toBeCloseTo(10, 9)
    expect(counts.trueNegative).toBeCloseTo(9405, 9)
    expect(evidence(square)).toBeCloseTo(0.0585, 12)
    expect(posterior(square)).toBeCloseTo(90 / 585, 12)
    expect(likelihoodRatio(square)).toBeCloseTo(18, 12)
  })
  it('atualiza em sequência como na aula', () => {
    let prior = 0.01
    const beliefs = [1, 2, 3].map(() => {
      prior = posterior({ ...square, prior }) ?? NaN
      return Number(prior.toFixed(3))
    })
    expect(beliefs).toEqual([0.154, 0.766, 0.983])
  })
  it.each([[0.2, 0.922], [0.02, 0.492], [0.001, 0.045]])('com fraude em %f, a precisão é %f', (prior, precision) => {
    expect(posterior({ prior, sensitivity: 0.95, falseAlarm: 0.02 })).toBeCloseTo(precision, 3)
  })
  it('trata os denominadores zero', () => {
    expect(posterior({ prior: 0.5, sensitivity: 0, falseAlarm: 0 })).toBeNull()
    expect(posterior({ prior: 0, sensitivity: 0.9, falseAlarm: 0 })).toBeNull()
    expect(likelihoodRatio({ prior: 0.5, sensitivity: 0.9, falseAlarm: 0 })).toBe(Infinity)
    expect(likelihoodRatio({ prior: 0.5, sensitivity: 0, falseAlarm: 0 })).toBeNull()
  })
  it('respeita priori extrema e teste inútil', () => {
    expect(posterior({ ...square, prior: 0 })).toBe(0)
    expect(posterior({ ...square, prior: 1 })).toBe(1)
    expect(posterior({ prior: 0.3, sensitivity: 0.4, falseAlarm: 0.4 })).toBeCloseTo(0.3, 12)
  })
  it('arredonda as pessoas sem perder ninguém', () => {
    expect(wholeCounts(expectedCounts(square, 10_000))).toEqual({ truePositive: 90, falseNegative: 10, falsePositive: 495, trueNegative: 9405 })
    for (const prior of [0, 0.001, 0.15384, 0.333, 1]) {
      const counts = Object.values(wholeCounts(expectedCounts({ prior, sensitivity: 0.955, falseAlarm: 0.015 }, 10_000)))
      expect(counts.reduce((a, b) => a + b, 0)).toBe(10_000)
      expect(counts.every((n) => Number.isInteger(n) && n >= 0)).toBe(true)
    }
  })
})
