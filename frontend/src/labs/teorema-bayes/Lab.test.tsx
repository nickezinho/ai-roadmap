import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { press, reading, slide, status, type } from '../shared/testing'
import Lab from './Lab'

const RESULT = 'P(doente | positivo)'

beforeEach(() => { render(<Lab />) })
afterEach(cleanup)

describe('laboratório de Bayes', () => {
  it('abre com os números da praça', () => {
    expect(reading('Doentes com positivo')).toBe('90')
    expect(reading('Saudáveis com positivo')).toBe('495')
    expect(reading('Razão de verossimilhança')).toBe('18')
    expect(reading(RESULT)).toBe('15,38%')
    expect(status()).toContain('585 de 10.000')
  })
  it('responde à priori, à sensibilidade e ao alarme falso', () => {
    slide('Priori: pessoas doentes', 20)
    expect(reading(RESULT)).toBe('81,82%')
    press('Reiniciar')
    type('Sensibilidade: doentes com positivo, valor exato em %', '100')
    expect(reading(RESULT)).toBe('16,81%')
    press('Reiniciar')
    slide('Alarme falso: saudáveis com positivo', 1)
    expect(reading(RESULT)).toBe('47,62%')
  })
  it('encadeia testes positivos', () => {
    press('Somar outro teste positivo')
    expect(reading(RESULT)).toBe('76,6%')
    press('Somar outro teste positivo')
    expect(reading(RESULT)).toBe('98,33%')
    expect(status()).toContain('2 testes positivos')
  })
  it('explica quando ninguém dá positivo', () => {
    slide('Sensibilidade: doentes com positivo', 0)
    slide('Alarme falso: saudáveis com positivo', 0)
    expect(reading(RESULT)).toBe('indefinido')
    expect(reading('Razão de verossimilhança')).toBe('indefinido')
    expect(status()).toContain('dividiria por zero')
    const button = screen.getByRole('button', { name: 'Somar outro teste positivo' })
    expect(button).toHaveAttribute('aria-disabled', 'true')
    press('Somar outro teste positivo')
    expect(reading(RESULT)).toBe('indefinido')
  })
  it('explica teste inútil e priori extrema', () => {
    slide('Alarme falso: saudáveis com positivo', 90)
    expect(status()).toContain('não informa nada')
    slide('Priori: pessoas doentes', 0)
    expect(status()).toContain('nenhuma evidência muda a crença')
  })
})
