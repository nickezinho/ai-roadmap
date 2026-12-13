import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { leave, press, reading, slide, status, type } from '../shared/testing'
import Lab from './Lab'

beforeEach(() => { render(<Lab />) })
afterEach(cleanup)

describe('laboratório de vetores', () => {
  it('abre com os números da praça e descreve a figura', () => {
    expect(reading('u + v')).toBe('(5; 0)')
    expect(status()).toContain('9,47')
    const ids = screen.getByRole('img').getAttribute('aria-describedby')?.split(' ') ?? []
    expect(ids).toHaveLength(2)
    expect(ids.every((id) => document.getElementById(id))).toBe(true)
  })
  it('faz a soma desaparecer pelos campos e reinicia', () => {
    type('v, horizontal, valor exato', '-3')
    leave('v, horizontal, valor exato')
    expect(status()).toContain('a soma desaparece')
    expect(reading('u + v')).toBe('(0; 0)')
    press('Reiniciar')
    expect(reading('u + v')).toBe('(5; 0)')
  })
  it('mostra o produto escalar da aula 2', () => {
    press('Sombra no eixo')
    expect(reading('u · v')).toBe('15')
    expect(reading('Sombra de u sobre v')).toBe('3')
    expect(reading('Cosseno')).toBe('0,6')
    expect(reading('Ângulo')).toBe('53,1°')
  })
  it('passa por zero ao girar 90° e 270°', () => {
    press('Produto escalar')
    for (const degrees of [90, 270]) {
      slide('Girar v: ângulo a partir de u', degrees)
      expect(reading('u · v')).toBe('0')
      expect(reading('Comprimento de v')).toBe('4,47')
      expect(status()).toContain('ângulo reto')
    }
    slide('Girar v: ângulo a partir de u', 180)
    expect(status()).toContain('menor valor possível')
  })
  it('trata o vetor nulo', () => {
    press('Produto escalar')
    press('Vetor nulo')
    expect(reading('Cosseno')).toBe('indefinido')
    expect(status()).toContain('dividiria por zero')
    expect(screen.queryByRole('slider', { name: /Girar v/ })).toBeNull()
  })
  it('move a ponta pelo teclado, com passo fino em Shift', async () => {
    const user = userEvent.setup()
    const handle = screen.getByRole('button', { name: /^Ponta de u/ })
    handle.focus()
    await user.keyboard('{ArrowRight}{ArrowDown}{Shift>}{ArrowLeft}{/Shift}')
    expect(handle).toHaveAccessibleName(/\(3,4; 3,5\)/)
    expect(reading('u + v')).toBe('(5,4; −0,5)')
  })
  it('recusa valor fora do limite e o ajusta ao sair do campo', () => {
    type('u, vertical, valor exato', '99')
    expect(screen.getByRole('textbox', { name: 'u, vertical, valor exato' })).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('Use um número de −10 a 10.')).toBeInTheDocument()
    leave('u, vertical, valor exato')
    expect(screen.getByRole('slider', { name: 'u, vertical' })).toHaveValue('10')
  })
  it('segura a região viva durante o arraste e atualiza ao soltar', () => {
    const before = status()
    const slider = screen.getByRole('slider', { name: 'u, vertical' })
    fireEvent.pointerDown(slider)
    slide('u, vertical', 1)
    expect(status()).toBe(before)
    expect(reading('u + v')).toBe('(5; −3)')
    fireEvent.pointerUp(window)
    expect(status()).toContain('(5; −3)')
  })
})
