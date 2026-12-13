import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { press, reading, slide, status, type } from '../shared/testing'
import Lab from './Lab'

const compose = (label: string) => fireEvent.change(screen.getByRole('combobox'), { target: { value: screen.getByRole<HTMLOptionElement>('option', { name: label }).value } })
const DESTINATION = 'Destino de p = (3; 2)'

beforeEach(() => { render(<Lab />) })
afterEach(cleanup)

describe('laboratório de matrizes', () => {
  it('reproduz as quatro transformações pedidas na aula', () => {
    expect(status()).toContain('identidade')
    press('Esticar na horizontal')
    expect(reading(DESTINATION)).toBe('(6; 2)')
    press('Girar um quarto de volta')
    expect(reading(DESTINATION)).toBe('(−2; 3)')
    expect(status()).toContain('î vai para (0; 1) e ĵ vai para (−1; 0)')
    press('Espelhar')
    expect(status()).toContain('avesso')
    press('Achatar')
    expect(reading('Determinante')).toBe('0')
    expect(status()).toContain('(3; 2) e (7; 0) caem no mesmo lugar')
  })
  it('chega ao achatamento pelos controles', () => {
    slide('ĵ, vertical (d)', 0)
    expect(status()).toContain('achatado em uma reta')
    type('î, horizontal (a), valor exato', '0')
    expect(status()).toContain('matriz nula')
  })
  it('compõe nas duas ordens da aula', () => {
    press('Girar um quarto de volta')
    compose('Esticar na horizontal')
    expect(reading(DESTINATION)).toBe('(−4; 3)')
    press('Esticar na horizontal')
    compose('Girar um quarto de volta')
    expect(reading(DESTINATION)).toBe('(−2; 6)')
    expect(screen.queryByRole('button', { name: /^Destino de î/ })).toBeNull()
  })
  it('move o destino de um eixo pelo teclado e reinicia', () => {
    const handle = screen.getByRole('button', { name: /^Destino de î/ })
    fireEvent.keyDown(handle, { key: 'ArrowUp' })
    expect(reading('Matriz A, por linhas')).toBe('[1  0; 0,5  1]')
    press('Reiniciar')
    expect(reading('Matriz A, por linhas')).toBe('[1  0; 0  1]')
  })
})
