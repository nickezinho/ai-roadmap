import { screen, waitFor } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { newDashboard, roadmap, user as account } from '@/test/fixtures'
import { deadLinks, HttpError, OFFLINE, renderApp, stubApi } from '@/test/render'

// O catálogo real é de outra área e muda: aqui só interessa o que o app faz com ele.
vi.mock('@/labs/registry', () => ({ labs: {}, getLab: () => undefined }))

const guest = new HttpError(401, 'unauthenticated')

it('leva visitante à entrada e o devolve à tela pedida após o login', async () => {
  let signedIn = false
  const api = stubApi({
    'GET /auth/me': () => (signedIn ? account : guest), 'GET /roadmap': roadmap, 'GET /paths': { items: [] },
    'POST /auth/login': () => { signedIn = true; return account },
  })
  const { user, router } = renderApp('/roadmap?ver=lista')
  await user.type(await screen.findByLabelText('E-mail'), ' ana@exemplo.com ')
  await user.type(screen.getByLabelText('Senha'), 'senha muito boa')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('heading', { name: 'Roadmap' })).toBeInTheDocument()
  expect(router.state.location.search).toBe('?ver=lista')
  expect(api.to('POST /auth/login')[0]?.body).toEqual({ email: 'ana@exemplo.com', password: 'senha muito boa' })
})

it('login inválido tem uma mensagem só e mantém o que foi digitado', async () => {
  stubApi({ 'GET /auth/me': guest, 'POST /auth/login': guest })
  const { user } = renderApp('/entrar')
  await user.type(await screen.findByLabelText('E-mail'), 'ana@exemplo.com')
  await user.type(screen.getByLabelText('Senha'), 'errada')
  await user.click(screen.getByRole('button', { name: 'Entrar' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou senha incorretos.')
  expect(screen.getByLabelText('E-mail')).toHaveValue('ana@exemplo.com')
  expect(screen.queryByText(/Sua sessão terminou/)).not.toBeInTheDocument()
})

it('cadastro valida na tela, mostra erro da API no campo e segue para o onboarding', async () => {
  let reply: unknown = new HttpError(422, 'validation_error', { email: 'E-mail inválido.' })
  const api = stubApi({ 'GET /auth/me': guest, 'POST /auth/register': () => reply, 'GET /diagnostic': { questions: [] } })
  const { user, router } = renderApp('/criar-conta')
  const submit = await screen.findByRole('button', { name: 'Criar conta' })
  await user.type(screen.getByLabelText('Nome'), 'Ana')
  await user.type(screen.getByLabelText('E-mail'), 'ana@exemplo')
  await user.type(screen.getByLabelText('Senha'), 'curta')
  await user.click(submit)
  expect(screen.getByLabelText('Senha')).toHaveFocus()
  expect(api.to('POST /auth/register')).toHaveLength(0)

  await user.type(screen.getByLabelText('Senha'), ' agora longa')
  await user.click(submit)
  await waitFor(() => expect(screen.getByLabelText('E-mail')).toHaveFocus())
  expect(screen.getByLabelText('E-mail')).toHaveAccessibleDescription('E-mail inválido.')

  reply = { ...account, onboarding_completed: false }
  await user.click(submit)
  await waitFor(() => expect(router.state.location.pathname).toBe('/comecar'))
})

it('sessão que cai no meio do uso explica o motivo', async () => {
  stubApi({ 'GET /dashboard': guest })
  renderApp('/painel')
  await waitFor(() => expect(screen.getByText('Sua sessão terminou. Entre para continuar.')).toBeInTheDocument())
})

it('API fora do ar não é tratada como visitante', async () => {
  const api = stubApi({ 'GET /auth/me': OFFLINE, 'GET /dashboard': newDashboard, 'GET /roadmap': roadmap })
  const { user, router } = renderApp('/painel')
  expect(await screen.findByText('Não foi possível verificar sua sessão')).toBeInTheDocument()
  expect(router.state.location.pathname).toBe('/painel')
  api.handlers['GET /auth/me'] = account
  await user.click(screen.getByRole('button', { name: 'Tentar de novo' }))
  expect(await screen.findByRole('heading', { name: 'Painel' })).toBeInTheDocument()
})

it('sair encerra a sessão, volta ao início e apaga rascunhos', async () => {
  sessionStorage.setItem('aiforge.draft.x', '"a"')
  const api = stubApi({ 'GET /dashboard': newDashboard, 'GET /roadmap': roadmap, 'POST /auth/logout': undefined })
  const { user, router } = renderApp('/painel')
  await user.click(await screen.findByRole('button', { name: 'Sair' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/'))
  expect(api.to('POST /auth/logout')).toHaveLength(1)
  expect(sessionStorage.getItem('aiforge.draft.x')).toBeNull()
})

it('tema muda na hora e volta se não for salvo', async () => {
  const api = stubApi({ 'GET /dashboard': newDashboard, 'GET /roadmap': roadmap, 'PATCH /preferences': new HttpError(422, 'validation_error') })
  const { user } = renderApp('/painel')
  await user.click(await screen.findByRole('button', { name: 'Usar tema claro' }))
  await waitFor(() => expect(api.to('PATCH /preferences')[0]?.body).toEqual({ theme: 'light' }))
  await waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
})

it('a paleta abre com Ctrl+K e leva a uma aula', async () => {
  stubApi({ 'GET /dashboard': newDashboard, 'GET /roadmap': roadmap, 'GET /lessons/regressao': new HttpError(404, 'not_found') })
  const { user, router } = renderApp('/painel')
  await screen.findByRole('heading', { name: 'Painel' })
  await user.keyboard('{Control>}k{/Control}')
  await user.type(await screen.findByPlaceholderText('Buscar tela, módulo ou aula'), 'regressao')
  await user.click(await screen.findByRole('option', { name: 'Regressão' }))
  await waitFor(() => expect(router.state.location.pathname).toBe('/aulas/regressao'))
  expect(await screen.findByText('Não encontramos esta aula')).toBeInTheDocument()
})

it('a landing não tem link morto e não anuncia laboratório inexistente', async () => {
  stubApi({ 'GET /auth/me': guest })
  renderApp('/')
  expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
  expect(await screen.findAllByRole('link', { name: 'Criar conta' })).toHaveLength(2)
  expect(screen.queryByText(/Experimente agora/)).not.toBeInTheDocument()
  expect(deadLinks()).toEqual([])
})
