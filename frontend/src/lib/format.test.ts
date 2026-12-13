import { expect, it } from 'vitest'
import { axisTop } from '@/pages/dashboard/axis'
import { formatDay, formatMinutes, joinList, normalize, parseDecimal, percent } from './format'

it('arredonda percentual para baixo sem erro de ponto flutuante', () => {
  expect([0.29, 0.999, 1, 0, 1.2].map(percent)).toEqual([29, 99, 100, 0, 100])
})
it('aceita vírgula ou ponto e recusa o que não é número', () => {
  expect(['0,5', '1.5', '-2', '−3', ',5', '1e-3'].map(parseDecimal)).toEqual([0.5, 1.5, -2, -3, 0.5, 0.001])
  expect(['', 'abc', '1.000,5', '1 2', 'Infinity', '0x10'].map(parseDecimal)).toEqual([null, null, null, null, null, null])
})
it('formata textos em pt-BR', () => {
  expect([formatMinutes(45), formatMinutes(60), formatMinutes(75)]).toEqual(['45 min', '1 h', '1 h 15 min'])
  expect([joinList([]), joinList(['A']), joinList(['A', 'B', 'C'])]).toEqual(['', 'A', 'A, B e C'])
  expect(normalize(' Regressão ')).toBe('regressao')
  expect(formatDay('2026-12-01')).toMatch(/^1 de dez/)
})
it('escolhe topo de eixo que cobre o maior valor', () => {
  expect([1, 45, 60, 130, 500, 700].map(axisTop)).toEqual([10, 60, 60, 180, 600, 720])
})
