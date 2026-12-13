import { screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { fullDashboard, newDashboard, roadmap } from '@/test/fixtures'
import { deadLinks, HttpError, renderApp, stubApi } from '@/test/render'

it('mostra todos os campos de GET /dashboard', async () => {
  stubApi({ 'GET /dashboard': fullDashboard, 'GET /roadmap': roadmap })
  const { user } = renderApp('/painel')
  expect(await screen.findByRole('link', { name: 'Continuar' })).toHaveAttribute('href', '/aulas/derivadas')
  expect(await screen.findByText(/Módulo 2:/)).toBeInTheDocument()
  const text = document.body.textContent ?? ''
  for (const expected of [
    'Módulo liberado', '3 cartões vencidos', 'Limites, 48% de acerto', '32% do currículo', '58%', '120 de 300 min nesta semana', 'Testado no navegador',
    'Produto escalar', 'Nível 4', '420 XP, faltam 580 para o nível 5', '4 dias seguidos, recorde de 9', 'Hoje ainda sem estudo', '1 projeto concluído', 'Primeiro módulo',
    '2 h em 2 dias de estudo nos últimos 28 dias',
  ]) expect(text).toContain(expected)
  expect(text.indexOf('Limites')).toBeLessThan(text.indexOf('Matrizes'))
  expect(screen.getAllByRole('progressbar').map((b) => b.getAttribute('aria-label'))).toEqual(['Progresso geral', 'Progresso em Fundamentos', 'Progresso em Dados'])
  expect(deadLinks()).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Ver como tabela' }))
  expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(29)
})

it('conta nova não mostra seções zeradas', async () => {
  stubApi({ 'GET /dashboard': newDashboard, 'GET /roadmap': roadmap })
  renderApp('/painel')
  expect(await screen.findByRole('link', { name: 'Ver roadmap' })).toBeInTheDocument()
  expect(screen.getByText('0% do currículo')).toBeInTheDocument()
  expect(screen.getByText(/Você ainda não tem atividade registrada/)).toBeInTheDocument()
  expect(screen.queryByText('Nível e sequência')).not.toBeInTheDocument()
})

it('conta com algum registro mostra a linha vazia de cada item', async () => {
  stubApi({ 'GET /dashboard': { ...newDashboard, xp: { ...newDashboard.xp, total: 20 }, recommendations: fullDashboard.recommendations }, 'GET /roadmap': roadmap })
  renderApp('/painel')
  expect(await screen.findByRole('link', { name: 'Começar' })).toHaveAttribute('href', '/aulas/consultas')
  for (const line of ['Nenhum projeto concluído', 'Nenhuma conquista ainda', 'Nenhum estudo registrado neste período', 'Nenhuma habilidade recente', 'Nenhuma habilidade precisa de reforço', 'Nada para revisar hoje']) {
    expect(screen.getByText(line)).toBeInTheDocument()
  }
})

it('erro nunca vira zero', async () => {
  stubApi({ 'GET /dashboard': new HttpError(500, 'internal'), 'GET /roadmap': roadmap })
  renderApp('/painel')
  expect(await screen.findByText('Não foi possível carregar o painel')).toBeInTheDocument()
  expect(screen.queryByText(/% do currículo/)).not.toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Ir para o Roadmap' })).toBeInTheDocument()
})
