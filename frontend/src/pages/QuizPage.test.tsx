import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { moduleDetail, quiz } from '@/test/fixtures'
import { deadLinks, HttpError, renderApp, stubApi } from '@/test/render'

const URL = '/quizzes/quiz-derivadas'
const failed = {
  id: 1, score: 33, passed: false, xp_awarded: 0,
  results: [
    { question: 'q-taxa', correct: true, answer: ['b'], explanation: 'Sim.' },
    { question: 'q-multi', correct: false, answer: ['a', 'c'], explanation: 'Dois e quatro.' },
    { question: 'q-num', correct: false, answer: { value: 0.5, tolerance: 0.01 }, explanation: 'Metade.' },
  ],
}

it('avisa das questões em branco e entrega só as respondidas', async () => {
  const api = stubApi({ 'GET /quizzes/quiz-derivadas': quiz(), 'POST /quizzes/quiz-derivadas/attempts': failed, 'GET /modules/matematica': moduleDetail('matematica') })
  const { user } = renderApp(URL)
  expect(await screen.findByText(/3 questões\. Nota mínima: 70 de 100/)).toBeInTheDocument()
  await user.click(screen.getByLabelText(/Diverge/))
  await user.click(screen.getByRole('button', { name: 'Entregar respostas' }))
  expect(screen.getByText('As questões 2 e 3 estão em branco')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Entregar mesmo assim' }))
  expect(await screen.findByText('Ainda não aprovado')).toBeInTheDocument()
  expect(api.to('POST /quizzes/quiz-derivadas/attempts')[0]?.body).toEqual({ answers: { 'q-taxa': ['b'] } })
  expect(screen.getAllByText('Em branco')).toHaveLength(2)
  expect(screen.getByText('Dois e Quatro')).toBeInTheDocument()
  expect(screen.getByText('0,5, com margem de 0,01')).toBeInTheDocument()
  expect(await screen.findByText('Para rever: Cálculo.')).toBeInTheDocument()
  expect(deadLinks()).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(screen.getByLabelText(/Diverge/)).not.toBeChecked()
})

it('aceita vírgula, barra número inválido, mantém respostas no erro e mostra XP', async () => {
  let reply: unknown = new HttpError(409, 'prerequisites_not_met', { missing_prerequisites: ['base'] })
  const api = stubApi({ 'GET /quizzes/quiz-derivadas': quiz(), 'POST /quizzes/quiz-derivadas/attempts': () => reply })
  const { user } = renderApp(URL)
  await user.click(await screen.findByLabelText(/Diverge/))
  await user.click(screen.getByLabelText('Dois'))
  await user.click(screen.getByLabelText('Quatro'))
  const field = screen.getByRole('textbox')
  await user.type(field, 'meio')
  await user.click(screen.getByRole('button', { name: 'Entregar respostas' }))
  expect(screen.getByText('Corrija o número digitado na questão 3.')).toBeInTheDocument()
  await user.clear(field)
  await user.type(field, '0,5')
  await user.click(screen.getByRole('button', { name: 'Entregar respostas' }))
  expect(await screen.findByText(/pré-requisitos do módulo\. Suas respostas foram mantidas/)).toBeInTheDocument()
  expect(field).toHaveValue('0,5')
  reply = { ...failed, score: 100, passed: true, xp_awarded: 40 }
  await user.click(screen.getByRole('button', { name: 'Entregar de novo' }))
  expect(await screen.findByText('40 XP somados')).toBeInTheDocument()
  expect(api.to('POST /quizzes/quiz-derivadas/attempts').at(-1)?.body).toEqual({ answers: { 'q-taxa': ['b'], 'q-multi': ['a', 'c'], 'q-num': 0.5 } })
  expect(sessionStorage.length).toBe(0)
})

it('quiz sem questões está em preparação', async () => {
  stubApi({ 'GET /quizzes/quiz-derivadas': quiz({ questions: [] }) })
  renderApp(URL)
  expect(await screen.findByText('Quiz em preparação')).toBeInTheDocument()
})
