import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { press, reading, status, tableRows, type } from '../shared/testing'
import Lab from './Lab'

const choose = (label: string, option: string) => fireEvent.change(screen.getByRole('combobox', { name: label }), { target: { value: screen.getByRole<HTMLOptionElement>('option', { name: option }).value } })

beforeEach(() => { render(<Lab />) })
afterEach(cleanup)

describe('laboratório de gradiente descendente', () => {
  it('compara três taxas do mesmo início, com os valores da aula na tabela', () => {
    expect(status()).toContain('Preveja')
    type('Taxa B, valor exato', '0,9')
    for (let i = 0; i < 5; i += 1) press('Dar 1 passo')
    expect(tableRows()).toHaveLength(7)
    expect(tableRows()[2]).toHaveTextContent('0,6')
    expect(tableRows()[2]).toHaveTextContent('5,4')
    expect(reading('A: x no passo 5')).toBe('2,017')
    expect(status()).toMatch(/A, com taxa 0,1, aproxima-se.*B, com taxa 0,9, converge em zigue-zague.*C, com taxa 1,1, diverge/)
  })
  it('lê a inclinação no fundo e na encosta', () => {
    press('Inclinação')
    expect(reading('Derivada f′(x)')).toBe('−6')
    type('Posição x, valor exato', '3')
    expect(status()).toContain('o chão é plano')
    choose('Função', 'x²')
    choose('Passo h da inclinação média', '0,01')
    expect(reading('Derivada f′(x)')).toBe('6')
    expect(reading('Inclinação média com h = 0,01')).toBe('6,01')
  })
  it('reproduz o vale alongado com 20 passos', () => {
    press('Em x e y')
    press('Dar 10 passos')
    press('Dar 10 passos')
    expect(reading('Ponto (x; y)')).toBe('(1,4505; 0)')
    expect(status()).toContain('x é multiplicado por 0,94 e y por −0,5')
    type('Taxa η, valor exato', '0,05')
    expect(status()).toContain('diverge')
  })
  it('sobrevive à divergência no limite de passos', () => {
    choose('Função', '10(x − 3)²')
    for (let i = 0; i < 10; i += 1) press('Dar 10 passos')
    expect(status()).toContain('diverge')
    expect(document.body.innerHTML).not.toMatch(/NaN|Infinity/)
    expect(screen.getByRole('button', { name: 'Dar 1 passo' })).toHaveAttribute('aria-disabled', 'true')
    expect(screen.getByText('Limite de 100 passos atingido.')).toBeInTheDocument()
    press('Reiniciar')
    expect(status()).toContain('Preveja')
  })
  it('avisa quando a partida é um ponto plano', () => {
    type('Partida x, igual para as três, valor exato', '3')
    press('Dar 10 passos')
    expect(status()).toContain('partiu de um ponto plano')
  })
  it('limita a partida ao trocar de função e move o ponto pelo teclado', () => {
    type('Partida x, igual para as três, valor exato', '10')
    choose('Função', 'x²')
    const handle = screen.getByRole('button', { name: /^Ponto de partida: x = 5/ })
    fireEvent.keyDown(handle, { key: 'ArrowLeft' })
    expect(handle).toHaveAccessibleName(/x = 4,9/)
  })
})
