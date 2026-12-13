import { fireEvent, screen, within } from '@testing-library/react'

/** Valor ao lado de um rótulo na leitura textual. */
export function reading(label: string): string {
  const term = screen.getByText(label, { selector: 'dt' })
  return term.nextElementSibling?.textContent ?? ''
}

export const status = () => screen.getByRole('status').textContent ?? ''
export const slide = (label: string, value: number) => fireEvent.change(screen.getByRole('slider', { name: label }), { target: { value: String(value) } })
export const press = (name: string) => fireEvent.click(screen.getByRole('button', { name }))
export const type = (label: string, text: string) => fireEvent.change(screen.getByRole('textbox', { name: label }), { target: { value: text } })
export const leave = (label: string) => fireEvent.blur(screen.getByRole('textbox', { name: label }))
export const tableRows = () => within(screen.getByRole('table', { hidden: true })).getAllByRole('row', { hidden: true })
