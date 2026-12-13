import { describe, expect, it } from 'vitest'
import { apply, columns, compose, determinant, rank, twin, type Matrix } from './model'

const turn: Matrix = [0, -1, 1, 0]
const stretch: Matrix = [2, 0, 0, 1]
const flat: Matrix = [1, 2, 2, 4]

describe('matrizes', () => {
  it('reproduz o giro e a escala da aula 3', () => {
    expect(apply(turn, [3, 2])).toEqual([-2, 3])
    expect(apply(stretch, [3, 2])).toEqual([6, 2])
    expect(columns(turn)).toEqual([[0, 1], [-1, 0]])
  })
  it('compõe da direita para a esquerda', () => {
    expect(compose(stretch, turn)).toEqual([0, -2, 1, 0])
    expect(apply(compose(stretch, turn), [3, 2])).toEqual([-4, 3])
    expect(apply(compose(turn, stretch), [3, 2])).toEqual([-2, 6])
  })
  it('calcula a área com sinal', () => {
    expect(determinant(stretch)).toBe(2)
    expect(determinant([-1, 0, 0, 1])).toBe(-1)
    expect(determinant([1, 2, 3, 4])).toBe(-2)
  })
  it('reconhece o achatamento, mesmo com resíduo binário', () => {
    expect(determinant(flat)).toBe(0)
    expect(apply(flat, [2, 0])).toEqual([2, 4])
    expect(apply(flat, [0, 1])).toEqual([2, 4])
    expect(determinant([0.1, 0.3, 0.2, 0.6])).toBe(0)
    expect([rank(turn), rank(flat), rank([0, 0, 0, 0])]).toEqual([2, 1, 0])
  })
  it('acha outro ponto com o mesmo destino só quando há perda', () => {
    expect(twin(turn, [3, 2])).toBeNull()
    for (const m of [flat, [0, 0, 0, 0], [0, 0, 1, 3], [0, 2, 0, 0]] as Matrix[]) {
      const other = twin(m, [3, 2])
      expect(other).not.toBeNull()
      expect(other).not.toEqual([3, 2])
      expect(apply(m, other ?? [NaN, NaN])).toEqual(apply(m, [3, 2]))
    }
  })
})
