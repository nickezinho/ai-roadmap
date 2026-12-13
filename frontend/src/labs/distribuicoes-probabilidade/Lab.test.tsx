import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { press, reading, slide, status, tableRows, type } from '../shared/testing'
import Lab from './Lab'

const choose = (label: string, value: string) => fireEvent.change(screen.getByRole('combobox', { name: label }), { target: { value } })

beforeEach(() => { render(<Lab />) })
afterEach(cleanup)

describe('laboratório de distribuições', () => {
  it('muda a amostra com a semente e a repete ao reiniciar', () => {
    const first = reading('Média da amostra')
    press('Sortear outra amostra')
    expect(reading('Média da amostra')).not.toBe(first)
    press('Reiniciar')
    expect(reading('Média da amostra')).toBe(first)
  })
  it('mostra os momentos teóricos de cada distribuição', () => {
    choose('Distribuição', 'binomial')
    slide('Chance de sucesso p', 0.3)
    expect([reading('Média teórica'), reading('Variância teórica')]).toEqual(['3', '2,1'])
    expect(tableRows()).toHaveLength(12)
    choose('Distribuição', 'poisson')
    expect([reading('Média teórica'), reading('Variância teórica')]).toEqual(['3', '3'])
    choose('Distribuição', 'uniform')
    expect(reading('Variância teórica')).toBe('1,333')
  })
  it('trata amostra de um valor e distribuição sem variação', () => {
    choose('Tamanho da amostra', '1')
    expect(reading('Variância da amostra')).toBe('indefinido')
    expect(status()).toContain('dividiria por zero')
    choose('Distribuição', 'poisson')
    slide('Taxa média λ', 0)
    expect(status()).toContain('todo sorteio dá 0')
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/)
  })
  it('avisa sobre valores fora da área', () => {
    slide('Média μ', 5)
    slide('Desvio padrão σ', 4)
    expect(status()).toContain('fora da área desenhada')
  })
  it('só aceita tentativas inteiras', () => {
    choose('Distribuição', 'binomial')
    type('Tentativas n, valor exato', '2,5')
    expect(screen.getByText('Use um número inteiro de 1 a 30.')).toBeInTheDocument()
    expect(reading('Média teórica')).toBe('5')
  })
})
