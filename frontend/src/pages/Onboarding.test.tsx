import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { numeric, roadmap, single } from '@/test/fixtures'
import { deadLinks, HttpError, renderApp, stubApi } from '@/test/render'

async function fill(user: ReturnType<typeof renderApp>['user']) {
  const next = () => user.click(screen.getByRole('button', { name: 'Avançar' }))
  await user.click(await screen.findByLabelText(/Construir/))
  await next()
  const basic = screen.getAllByLabelText('Básico')
  await user.click(basic[0]!)
  await user.click(basic[1]!)
  await next()
  await user.click(screen.getByLabelText('Avançado'))
  await next()
  await user.type(screen.getByLabelText('Horas de estudo por semana'), '2,5')
  await user.click(screen.getByLabelText('Ambos'))
}
const suggestion = { suggested: [{ module: 'matematica', reason: 'Você já programa.' }], diagnostic_recommended: true }

it('envia o contrato, mantém respostas no erro e mostra a sugestão', async () => {
  let reply: unknown = new HttpError(429, 'rate_limited')
  const api = stubApi({ 'GET /diagnostic': { questions: [] }, 'GET /roadmap': roadmap, 'POST /onboarding': () => reply })
  const { user } = renderApp('/comecar')
  await fill(user)
  expect(screen.getByText('Passo 4 de 5')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Ver sugestão' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Suas respostas foram mantidas')
  reply = suggestion
  await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByRole('heading', { name: 'Matemática' })).toBeInTheDocument()
  expect(api.to('POST /onboarding').at(-1)?.body).toEqual({
    goals: ['build'], programming_experience: 'basic', ai_experience: 'basic', math_proficiency: 'advanced', weekly_minutes: 150, resource_language: 'both',
  })
  expect(screen.getByText(/Nenhum módulo foi marcado como dominado/)).toBeInTheDocument()
  expect(deadLinks()).toEqual([])
})

it('oferece o diagnóstico publicado e usa a sugestão dele', async () => {
  const api = stubApi({
    'GET /diagnostic': { questions: [single, numeric] }, 'GET /roadmap': roadmap, 'POST /onboarding': suggestion,
    'POST /diagnostic/attempts': { suggested: [{ module: 'dados', reason: 'Foi bem no diagnóstico.' }] },
  })
  const { user } = renderApp('/comecar')
  await fill(user)
  await user.click(screen.getByRole('button', { name: 'Ver sugestão' }))
  expect(await screen.findByRole('button', { name: 'Pular' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Fazer diagnóstico' }))
  await user.click(screen.getByLabelText(/Diverge/))
  await user.click(screen.getByRole('button', { name: 'Avançar' }))
  await user.type(screen.getByRole('textbox'), '0,5')
  await user.click(screen.getByRole('button', { name: 'Concluir diagnóstico' }))
  expect(await screen.findByText('Foi bem no diagnóstico.')).toBeInTheDocument()
  expect(api.to('POST /diagnostic/attempts')[0]?.body).toEqual({ answers: { 'q-taxa': ['b'], 'q-num': 0.5 } })
})
