import { act, renderHook, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { lesson } from '@/test/fixtures'
import { deadLinks, HttpError, renderApp, stubApi } from '@/test/render'
import { useStudySession } from './useStudySession'

// O catálogo real é de outra área e muda: aqui só interessa o que o app faz com ele.
vi.mock('@/labs/registry', () => ({ labs: {}, getLab: () => undefined }))

const base = { 'POST /study-sessions': { id: 7 }, 'POST /lessons/derivadas/start': { status: 'in_progress' } }
afterEach(() => void vi.useRealTimers())

it('registra o início uma vez, mostra recursos e não tem link morto', async () => {
  const api = stubApi({ ...base, 'GET /lessons/derivadas': lesson({ status: 'not_started' }) })
  renderApp('/aulas/derivadas')
  expect(await screen.findByRole('heading', { level: 1, name: 'Derivadas' })).toBeInTheDocument()
  expect(await screen.findByText('Em andamento')).toBeInTheDocument()
  expect(api.to('POST /lessons/derivadas/start')).toHaveLength(1)
  expect(api.to('POST /study-sessions')[0]?.body).toEqual({ target_type: 'lesson', target_slug: 'derivadas' })
  expect(screen.getByText('Laboratório em preparação')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: /Guia/ })).toHaveAttribute('href', 'https://exemplo.org/guia')
  expect(deadLinks()).toEqual([])
})

it('verifica a pergunta embutida, mantém a resposta no erro e permite refazer', async () => {
  let reply: unknown = new HttpError(429, 'rate_limited')
  const api = stubApi({ ...base, 'GET /lessons/derivadas': lesson(), 'POST /questions/q-taxa/check': () => reply })
  const { user } = renderApp('/aulas/derivadas')
  await user.click(await screen.findByRole('button', { name: 'Verificar resposta' }))
  expect(screen.getByText('Responda antes de verificar.')).toBeInTheDocument()
  await user.click(screen.getByLabelText('Converge'))
  await user.click(screen.getByRole('button', { name: 'Verificar resposta' }))
  expect(await screen.findByText(/Muitas tentativas/)).toBeInTheDocument()
  expect(screen.getByLabelText('Converge')).toBeChecked()
  reply = { correct: false, answer: ['b'], explanation: 'O passo **passa** do mínimo.' }
  await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByText('Ainda não')).toBeInTheDocument()
  expect(api.to('POST /questions/q-taxa/check').at(-1)?.body).toEqual({ answer: ['a'] })
  await user.click(screen.getByLabelText(/Diverge/))
  expect(screen.queryByText('Ainda não')).not.toBeInTheDocument()
})

it('conclui a aula, mostra o XP da resposta e a próxima', async () => {
  let current = lesson()
  stubApi({ ...base, 'GET /lessons/derivadas': () => current, 'POST /lessons/derivadas/complete': () => {
    current = lesson({ status: 'completed' })
    return { completed: true, xp_awarded: 20, next: { slug: 'gradiente', title: 'Gradiente' } }
  } })
  const { user } = renderApp('/aulas/derivadas')
  await user.click(await screen.findByRole('button', { name: 'Concluir aula' }))
  expect(await screen.findByText('Aula concluída')).toBeInTheDocument()
  expect(screen.getByText('20 XP somados')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Próxima aula: Gradiente' })).toHaveAttribute('href', '/aulas/gradiente')
})

it('módulo bloqueado: modo leitura, sem início nem conclusão', async () => {
  const api = stubApi({ ...base, 'GET /lessons/derivadas': lesson({ can_progress: false, status: 'not_started', missing_prerequisites: [{ slug: 'base', title: 'Programação' }] }) })
  const { user } = renderApp('/aulas/derivadas')
  expect(await screen.findByText('O progresso conta depois de concluir Programação.')).toBeInTheDocument()
  const button = screen.getByRole('button', { name: 'Concluir aula' })
  expect(button).toHaveAttribute('aria-disabled', 'true')
  expect(button).toHaveAccessibleDescription(/Modo leitura/)
  await user.click(button)
  expect(api.calls.some((c) => /start|complete/.test(c.key))).toBe(false)
})

it('notas salvam sozinhas e o texto sobrevive a falha', async () => {
  let reply: (b: unknown) => unknown = () => new HttpError(429, 'rate_limited')
  const api = stubApi({ ...base, 'GET /lessons/derivadas': lesson(), 'GET /notes/lesson/derivadas': { body: '', updated_at: null }, 'PUT /notes/lesson/derivadas': (b: unknown) => reply(b) })
  const { user } = renderApp('/aulas/derivadas')
  await user.click(await screen.findByRole('button', { name: 'Notas' }))
  const area = await screen.findByRole('textbox', { name: 'Sua nota' })
  await user.type(area, 'regra da cadeia')
  expect(await screen.findByText(/Não salvo/, {}, { timeout: 3000 })).toBeInTheDocument()
  expect(sessionStorage.getItem('aiforge.draft.note.1.derivadas')).toBe('"regra da cadeia"')
  reply = (b) => ({ body: (b as { body: string }).body, updated_at: '2026-12-13T17:32:00Z' })
  await user.click(screen.getByRole('button', { name: 'Salvar de novo' }))
  expect(await screen.findByText(/^Salvo às \d\d:\d\d$/)).toBeInTheDocument()
  expect(api.to('PUT /notes/lesson/derivadas').at(-1)?.body).toEqual({ body: 'regra da cadeia' })
  await waitFor(() => expect(sessionStorage.getItem('aiforge.draft.note.1.derivadas')).toBeNull())
})

it('sessão de estudo envia total acumulado e só reabre após interação', async () => {
  vi.useFakeTimers()
  let active = true
  let id = 0
  const api = stubApi({
    'POST /study-sessions': () => ({ id: ++id }),
    'PATCH /study-sessions/1': (b: unknown) => ({ id: 1, minutes: (b as { minutes: number }).minutes, active }),
    'PATCH /study-sessions/2': { id: 2, minutes: 1, active: true },
  })
  const { unmount } = renderHook(() => useStudySession('derivadas'))
  await act(() => vi.advanceTimersByTimeAsync(125_000))
  expect(api.to('PATCH /study-sessions/1').map((c) => c.body)).toEqual([{ minutes: 1 }, { minutes: 2 }])
  active = false
  await act(() => vi.advanceTimersByTimeAsync(240_000))
  expect(api.to('PATCH /study-sessions/1')).toHaveLength(3)
  expect(api.to('POST /study-sessions')).toHaveLength(1)
  window.dispatchEvent(new Event('pointerdown'))
  await act(() => vi.advanceTimersByTimeAsync(75_000))
  expect(api.to('POST /study-sessions')).toHaveLength(2)
  expect(api.to('PATCH /study-sessions/2')[0]?.body).toEqual({ minutes: 1 })
  unmount()
  const count = api.calls.length
  await vi.advanceTimersByTimeAsync(300_000)
  expect(api.calls.length).toBe(count)
})
