import { createRandom } from '../shared/random'

export type Distribution =
  | { kind: 'normal'; mean: number; sd: number }
  | { kind: 'uniform'; start: number; width: number }
  | { kind: 'binomial'; trials: number; p: number }
  | { kind: 'poisson'; rate: number }

export const isDiscrete = (d: Distribution) => d.kind === 'binomial' || d.kind === 'poisson'

export function moments(d: Distribution): { mean: number; variance: number } {
  switch (d.kind) {
    case 'normal': return { mean: d.mean, variance: d.sd ** 2 }
    case 'uniform': return { mean: d.start + d.width / 2, variance: d.width ** 2 / 12 }
    case 'binomial': return { mean: d.trials * d.p, variance: d.trials * d.p * (1 - d.p) }
    case 'poisson': return { mean: d.rate, variance: d.rate }
  }
}

function binomial(k: number, n: number, p: number): number {
  let value = 1
  for (let i = 1; i <= k; i += 1) value *= (n - k + i) / i
  return value * p ** k * (1 - p) ** (n - k)
}

function poisson(k: number, rate: number): number {
  let value = Math.exp(-rate)
  for (let i = 1; i <= k; i += 1) value *= rate / i
  return value
}

/** Densidade nas contínuas e probabilidade de cada valor nas discretas. */
export function density(d: Distribution, x: number): number {
  switch (d.kind) {
    case 'normal': return Math.exp(-0.5 * ((x - d.mean) / d.sd) ** 2) / (d.sd * Math.sqrt(2 * Math.PI))
    case 'uniform': return x >= d.start && x <= d.start + d.width ? 1 / d.width : 0
    case 'binomial': return Number.isInteger(x) && x >= 0 && x <= d.trials ? binomial(x, d.trials, d.p) : 0
    case 'poisson': return Number.isInteger(x) && x >= 0 ? poisson(x, d.rate) : 0
  }
}

/** `count` sorteios. A mesma semente dá sempre a mesma amostra. */
export function sample(d: Distribution, count: number, seed: number): number[] {
  const random = createRandom(seed)
  const draw = (): number => {
    switch (d.kind) {
      // Box–Muller. 1 − u evita log(0), porque u pode ser 0 e nunca é 1.
      case 'normal': return d.mean + d.sd * Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
      case 'uniform': return d.start + d.width * random()
      case 'binomial': {
        let successes = 0
        for (let i = 0; i < d.trials; i += 1) if (random() < d.p) successes += 1
        return successes
      }
      case 'poisson': {
        // Knuth: conta fatores uniformes até o produto cair para e^(−taxa) ou menos.
        const limit = Math.exp(-d.rate)
        let events = 0
        let product = 1 - random()
        while (product > limit) {
          events += 1
          product *= 1 - random()
        }
        return events
      }
    }
  }
  return Array.from({ length: count }, draw)
}

/** Variância amostral com divisor n − 1: não existe com um só valor. */
export function summarize(values: readonly number[]): { mean: number | null; variance: number | null } {
  const n = values.length
  if (n === 0) return { mean: null, variance: null }
  const mean = values.reduce((sum, value) => sum + value, 0) / n
  return { mean, variance: n < 2 ? null : values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (n - 1) }
}

export interface Bin { start: number; end: number; count: number }

/** Faixas [início, fim), com a última fechada. O que cai fora do intervalo vai para `outside`. */
export function histogram(values: readonly number[], min: number, max: number, bins: number): { bins: Bin[]; outside: number } {
  const width = (max - min) / bins
  const result = Array.from({ length: bins }, (_, i) => ({ start: min + i * width, end: min + (i + 1) * width, count: 0 }))
  let outside = 0
  for (const value of values) {
    const bin = value < min || value > max ? undefined : result[Math.min(bins - 1, Math.floor((value - min) / width))]
    if (bin) bin.count += 1
    else outside += 1
  }
  return { bins: result, outside }
}
