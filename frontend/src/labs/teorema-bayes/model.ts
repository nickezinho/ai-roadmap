export interface BayesInput {
  /** P(H), de 0 a 1. */
  prior: number
  /** P(E | H): fração dos doentes com teste positivo. */
  sensitivity: number
  /** P(E | não H): fração dos saudáveis com teste positivo. */
  falseAlarm: number
}

/** P(E): positivos por qualquer motivo. */
export const evidence = ({ prior, sensitivity, falseAlarm }: BayesInput) => sensitivity * prior + falseAlarm * (1 - prior)

/** P(H | E). `null` quando ninguém dá positivo: não existe grupo para contar. */
export function posterior(input: BayesInput): number | null {
  const total = evidence(input)
  return total === 0 ? null : (input.sensitivity * input.prior) / total
}

/** Quantas vezes um positivo multiplica as chances. `null` em 0/0. */
export function likelihoodRatio({ sensitivity, falseAlarm }: BayesInput): number | null {
  if (falseAlarm === 0) return sensitivity === 0 ? null : Infinity
  return sensitivity / falseAlarm
}

export interface Counts { truePositive: number; falseNegative: number; falsePositive: number; trueNegative: number }

/** Contagens esperadas, que podem ser fracionárias. */
export function expectedCounts({ prior, sensitivity, falseAlarm }: BayesInput, people: number): Counts {
  const sick = people * prior
  const healthy = people - sick
  return {
    truePositive: sick * sensitivity,
    falseNegative: sick * (1 - sensitivity),
    falsePositive: healthy * falseAlarm,
    trueNegative: healthy * (1 - falseAlarm),
  }
}

/** Arredonda os limites acumulados, para que a soma seja sempre o total de pessoas. */
export function wholeCounts(counts: Counts): Counts {
  const { truePositive, falseNegative, falsePositive, trueNegative } = counts
  // 1e-9 desfaz resíduos como 494,99999999 antes do arredondamento.
  const edge = (value: number) => Math.round(value + 1e-9)
  const a = edge(truePositive)
  const b = edge(truePositive + falseNegative)
  const c = edge(truePositive + falseNegative + falsePositive)
  const total = edge(truePositive + falseNegative + falsePositive + trueNegative)
  return { truePositive: a, falseNegative: b - a, falsePositive: c - b, trueNegative: total - c }
}
