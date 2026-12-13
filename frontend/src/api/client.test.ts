import { expect, it, vi } from 'vitest'
import { api, ApiError, connection, path } from './client'
import { errorMessage } from './errors'

const reply = (body: string | null, init: ResponseInit) => vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response(body, init))))
const fail = () => api.get('/x').then(() => { throw new Error('deveria falhar') }, (e: unknown) => e as ApiError)

it('lê o formato de erro do contrato, com campos', async () => {
  reply(JSON.stringify({ error: { code: 'validation_error', message: 'm', fields: { email: ['Inválido'], password: 'Curta' } } }), { status: 422 })
  const error = await fail()
  expect(error).toMatchObject({ code: 'validation_error', status: 422 })
  expect([error.field('email'), error.field('password'), error.field('nada')]).toEqual(['Inválido', 'Curta', undefined])
})

it('usa Retry-After na mensagem de limite', async () => {
  reply(JSON.stringify({ error: { code: 'rate_limited', message: '', fields: {} } }), { status: 429, headers: { 'Retry-After': '90' } })
  expect(errorMessage(await fail())).toBe('Muitas tentativas. Aguarde 2 min e tente de novo.')
})

it('trata rede caída e erro do proxy como falta de conexão, e se recupera', async () => {
  vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('x'))))
  expect((await fail()).code).toBe('network')
  expect(connection.get()).toBe(false)
  reply('', { status: 500 })
  expect((await fail()).code).toBe('network')
  reply('{}', { status: 200 })
  await api.get('/x')
  expect(connection.get()).toBe(true)
})

it('aceita 204 e recusa 200 que não é JSON', async () => {
  reply(null, { status: 204 })
  await expect(api.delete('/x')).resolves.toBeUndefined()
  reply('<html>', { status: 200 })
  expect((await fail()).code).toBe('unexpected')
})

it('codifica slugs vindos da URL', () => {
  expect(path.lesson('../auth/me')).toBe('/lessons/..%2Fauth%2Fme')
})
