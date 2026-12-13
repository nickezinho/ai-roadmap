import { describe, expect, it } from 'vitest'
import { add, angleBetween, cosine, dot, norm, projection, shadow, subtract, turnFrom, turnTo } from './model'

describe('vetores', () => {
  it('reproduz a praça da aula 1', () => {
    expect(add([3, 4], [2, -4])).toEqual([5, 0])
    expect(norm([3, 4])).toBe(5)
    expect(norm([2, -4])).toBeCloseTo(Math.sqrt(20), 12)
    expect(subtract([5, 1], [3, 4])).toEqual([2, -3])
  })
  it('reproduz a sombra da aula 2', () => {
    expect(dot([3, 4], [5, 0])).toBe(15)
    expect(shadow([3, 4], [5, 0])).toBe(3)
    expect(cosine([3, 4], [5, 0])).toBeCloseTo(0.6, 12)
    expect(angleBetween([3, 4], [5, 0])).toBeCloseTo(53.1301, 4)
    expect(projection([3, 4], [5, 0])).toEqual([3, 0])
  })
  it('dá zero em ângulo reto e −1 em sentidos opostos', () => {
    expect(dot([3, 4], [4, -3])).toBe(0)
    expect(cosine([3, 4], [-6, -8])).toBe(-1)
    expect(angleBetween([3, 4], [-6, -8])).toBe(180)
  })
  it('não passa de 1 por arredondamento', () => {
    expect(cosine([0.1, 0.3], [0.7, 2.1])).toBeLessThanOrEqual(1)
    expect(angleBetween([0.1, 0.3], [0.7, 2.1])).toBeCloseTo(0, 4)
  })
  it('devolve null onde o vetor nulo dividiria por zero', () => {
    expect(dot([3, 4], [0, 0])).toBe(0)
    expect(cosine([3, 4], [0, 0])).toBeNull()
    expect(angleBetween([0, 0], [3, 4])).toBeNull()
    expect(shadow([3, 4], [0, 0])).toBeNull()
    expect(projection([3, 4], [0, 0])).toBeNull()
    expect(turnFrom([1, 0], [0, 0])).toBeNull()
  })
  it('gira sem mudar o comprimento, e zera o produto em 90° e 270°', () => {
    for (const degrees of [90, 270]) {
      const v = turnTo([3, 4], [2, -4], degrees)
      expect(norm(v)).toBeCloseTo(Math.sqrt(20), 12)
      expect(dot([3, 4], v)).toBe(0)
      expect(turnFrom([3, 4], v)).toBeCloseTo(degrees, 9)
    }
    expect(dot([3, 4], turnTo([3, 4], [2, -4], 0))).toBeCloseTo(5 * Math.sqrt(20), 12)
  })
})
