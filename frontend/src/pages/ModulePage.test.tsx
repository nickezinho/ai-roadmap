import { screen } from '@testing-library/react'
import { expect, it } from 'vitest'
import { moduleDetail } from '@/test/fixtures'
import { deadLinks, HttpError, renderApp, stubApi } from '@/test/render'

it('mostra requisitos com evidência, desafios sem link e a próxima aula', async () => {
  stubApi({ 'GET /modules/matematica': moduleDetail('matematica') })
  renderApp('/modulos/matematica')
  expect(await screen.findByRole('link', { name: 'Continuar: Derivadas' })).toHaveAttribute('href', '/aulas/derivadas')
  expect(screen.getByText('1 de 2')).toBeInTheDocument()
  expect(screen.getByText('Conteúdo lido')).toBeInTheDocument()
  expect(screen.getByText('Descida com parada').closest('a')).toBeNull()
  expect(deadLinks()).toEqual([])
})

it('bloqueado pode ser lido e oferece nivelamento', async () => {
  stubApi({ 'GET /modules/ml': moduleDetail('ml') })
  renderApp('/modulos/ml')
  expect(await screen.findByText('Módulo bloqueado')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ler conteúdo' })).toHaveAttribute('href', '/aulas/regressao')
  expect(screen.getByRole('link', { name: 'Fazer teste de nivelamento' })).toBeInTheDocument()
})

it('esboço lista tópicos em preparação, sem ação nem link', async () => {
  stubApi({ 'GET /modules/agentes': moduleDetail('agentes', { outline: [{ topic: 'Ferramentas', planned_lesson_slug: 'ferramentas' }], quizzes: { module: null, mastery: null, placement: null }, project: null, challenges: [] }) })
  renderApp('/modulos/agentes')
  expect(await screen.findByText('Em preparação')).toBeInTheDocument()
  expect(screen.getByText('Ferramentas').closest('a')).toBeNull()
  expect(screen.queryByRole('link', { name: /Ler|Começar/ })).not.toBeInTheDocument()
})

it('404 leva ao roadmap', async () => {
  stubApi({ 'GET /modules/nada': new HttpError(404, 'not_found') })
  renderApp('/modulos/nada')
  expect(await screen.findByText('Não encontramos este módulo')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ir para o Roadmap' })).toBeInTheDocument()
})
