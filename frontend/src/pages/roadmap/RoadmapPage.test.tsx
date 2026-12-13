import { screen, waitFor, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { moduleDetail, roadmap } from '@/test/fixtures'
import { deadLinks, HttpError, renderApp, stubApi } from '@/test/render'
import { setViewport } from '@/test/setup'

const paths = { items: [{ slug: 'curta', title: 'Curta', description: '', modules: ['dados', 'ml'] }, { slug: 'longa', title: 'Longa', description: '', modules: roadmap.nodes.map((n) => n.slug) }] }
const base = { 'GET /roadmap': roadmap, 'GET /paths': paths, 'GET /modules/matematica': moduleDetail('matematica'), 'GET /modules/ml': moduleDetail('ml'), 'GET /modules/dados': moduleDetail('dados'), 'GET /modules/base': moduleDetail('base') }
const node = (name: RegExp) => screen.findByRole('button', { name })

it('mapa: nomes acessíveis, uma parada de Tab, setas e painel', async () => {
  stubApi(base)
  const { user, router } = renderApp('/roadmap')
  const math = await node(/^Módulo 2: Matemática\. Fundamentos\. Em andamento, 29%\. Próximo passo recomendado$/)
  expect([...document.querySelectorAll('[data-node][tabindex="0"]')]).toEqual([math])
  math.focus()
  await user.keyboard('{ArrowRight}')
  expect(await node(/^Módulo 3/)).toHaveFocus()
  expect(await node(/^Módulo 3/)).toHaveAttribute('tabindex', '0')
  await user.keyboard('{ArrowDown}{Enter}')
  await waitFor(() => expect(router.state.location.search).toBe('?modulo=ml'))
  const title = await screen.findByRole('heading', { name: 'Aprendizado de Máquina' })
  expect(title).toHaveFocus()
  expect(screen.getByText(/Falta concluir Matemática e Dados e SQL\./)).toBeInTheDocument()
  expect(await screen.findByRole('link', { name: 'Fazer teste de nivelamento' })).toHaveAttribute('href', '/quizzes/nivelamento')
  expect(deadLinks()).toEqual([])
  await user.keyboard('{Escape}')
  await waitFor(() => expect(screen.queryByRole('heading', { name: 'Aprendizado de Máquina' })).not.toBeInTheDocument())
  expect(await node(/^Módulo 4/)).toHaveFocus()
})

it('mapa: E mostra as aulas sem abrir o painel', async () => {
  stubApi(base)
  const { user, router } = renderApp('/roadmap')
  ;(await node(/^Módulo 2/)).focus()
  await user.keyboard('e')
  expect(await screen.findByRole('link', { name: 'Derivadas' })).toHaveAttribute('href', '/aulas/derivadas')
  expect(router.state.location.search).toBe('')
})

it('lista: busca sem acento, filtro e estado vazio', async () => {
  stubApi(base)
  const { user, router } = renderApp('/roadmap?ver=lista')
  expect(within(await screen.findByRole('table')).getAllByRole('row')).toHaveLength(6)
  await user.type(screen.getByRole('searchbox'), 'regressao')
  await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(2))
  expect(await screen.findByText('1 de 5 módulos correspondem')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Filtros' }))
  await user.click(screen.getByRole('checkbox', { name: 'Disponível' }))
  expect(await screen.findByText('Nenhum módulo corresponde à busca')).toBeInTheDocument()
  expect(router.state.location.search).toContain('q=regressao')
  await user.click(screen.getByRole('button', { name: 'Limpar busca e filtros' }))
  await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(6))
  expect(router.state.location.search).toBe('?ver=lista')
})

it('no celular a lista é o padrão e o painel é um diálogo', async () => {
  setViewport(375)
  stubApi(base)
  const { user } = renderApp('/roadmap')
  await user.click(await screen.findByRole('button', { name: 'Dados e SQL' }))
  const dialog = await screen.findByRole('dialog', { name: 'Detalhes do módulo' })
  expect(within(dialog).getByText('Liberado pelo teste de nivelamento.')).toBeInTheDocument()
})

const short = { nodes: roadmap.nodes.filter((n) => ['dados', 'ml'].includes(n.slug)), edges: roadmap.edges.filter((e) => e.source === 'dados' && e.target === 'ml'), recommended: [] }

it('pré-requisito fora da trilha aparece só no painel e volta para todas as trilhas', async () => {
  stubApi({ ...base, 'GET /roadmap?path=curta': short })
  const { user, router } = renderApp('/roadmap?trilha=curta&modulo=ml')
  expect(await screen.findByText('Fora desta trilha')).toBeInTheDocument()
  expect(document.querySelectorAll('svg path[stroke-width="2.5"]')).toHaveLength(1)
  await user.click(screen.getByRole('button', { name: 'Matemática' }))
  await waitFor(() => expect(router.state.location.search).toBe('?modulo=matematica'))
  expect(await screen.findByRole('heading', { name: 'Matemática' })).toBeInTheDocument()
})

it('trocar de trilha fecha o módulo que ficou de fora; falha mantém a anterior', async () => {
  stubApi({ ...base, 'GET /roadmap?path=curta': short, 'GET /roadmap?path=longa': new HttpError(404, 'not_found') })
  const { user, router } = renderApp('/roadmap?ver=lista&modulo=matematica')
  const select = await screen.findByRole('combobox', { name: 'Trilha' })
  await screen.findByRole('table')
  await user.selectOptions(select, 'curta')
  await waitFor(() => expect(screen.getAllByRole('row')).toHaveLength(3))
  expect(router.state.location.search).not.toContain('modulo')
  expect(screen.getByText('Trilha Curta, 2 módulos')).toBeInTheDocument()
  await user.selectOptions(select, 'longa')
  expect(await screen.findByText('Não foi possível trocar de trilha')).toBeInTheDocument()
  expect(select).toHaveValue('curta')
  expect(screen.getAllByRole('row')).toHaveLength(3)
})

it('trilha inexistente na URL volta para todas, com aviso', async () => {
  const api = stubApi(base)
  renderApp('/roadmap?trilha=nada&ver=lista')
  expect(await screen.findByText('Trilha não encontrada')).toBeInTheDocument()
  expect(api.calls.some((c) => c.key.includes('path='))).toBe(false)
})

it('erro tem nova tentativa; currículo vazio explica o seed', async () => {
  const api = stubApi({ ...base, 'GET /roadmap': new HttpError(404, 'not_found') })
  const { user } = renderApp('/roadmap')
  expect(await screen.findByText('Não foi possível carregar o roadmap')).toBeInTheDocument()
  api.handlers['GET /roadmap'] = { nodes: [], edges: [], recommended: [] }
  await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByText('O currículo ainda não foi carregado')).toBeInTheDocument()
})

it('voltar à tela recupera filtros e seleção, e limpar continua limpo', async () => {
  stubApi(base)
  const { user, router } = renderApp('/roadmap?ver=lista&modulo=dados')
  await screen.findByRole('heading', { name: 'Dados e SQL' })
  await router.navigate('/modulos/dados')
  await screen.findByRole('heading', { level: 1, name: 'Dados e SQL' })
  await router.navigate('/roadmap')
  await waitFor(() => expect(router.state.location.search).toBe('?ver=lista&modulo=dados'))
  await user.click(await screen.findByRole('button', { name: 'Fechar detalhes' }))
  await waitFor(() => expect(router.state.location.search).toBe('?ver=lista'))
})
