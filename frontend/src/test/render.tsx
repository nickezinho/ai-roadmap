import { QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from '@/api/queryClient'
import { routes } from '@/app/routes'
import { preferences, user } from './fixtures'

type Reply = unknown | ((body: unknown, url: string) => unknown)
export interface Call { key: string; body: unknown }

export class HttpError {
  readonly status: number
  readonly code: string
  readonly fields: Record<string, unknown>
  readonly headers: Record<string, string>
  constructor(status: number, code: string, fields: Record<string, unknown> = {}, headers: Record<string, string> = {}) {
    this.status = status
    this.code = code
    this.fields = fields
    this.headers = headers
  }
}
export const OFFLINE = Symbol('offline')

/** Responde no lugar do servidor, por "MÉTODO /rota". Rota não prevista falha alto. */
export function stubApi(handlers: Record<string, Reply>) {
  const calls: Call[] = []
  const all: Record<string, Reply> = { 'GET /auth/me': user, 'GET /preferences': preferences, ...handlers }
  vi.stubGlobal('fetch', vi.fn((url: string, init: RequestInit) => {
    const key = `${init.method} ${url.replace('/api/v1', '')}`
    const body: unknown = init.body ? JSON.parse(init.body as string) : undefined
    calls.push({ key, body })
    if (!(key in all)) return Promise.reject(new Error(`rota não prevista no teste: ${key}`))
    const handler = all[key]
    const reply: unknown = typeof handler === 'function' ? (handler as (b: unknown, u: string) => unknown)(body, url) : handler
    if (reply === OFFLINE) return Promise.reject(new TypeError('fetch failed'))
    if (reply instanceof HttpError) {
      return Promise.resolve(new Response(JSON.stringify({ error: { code: reply.code, message: '', fields: reply.fields } }), { status: reply.status, headers: reply.headers }))
    }
    return Promise.resolve(reply === undefined ? new Response(null, { status: 204 }) : new Response(JSON.stringify(reply), { status: 200 }))
  }))
  return { calls, handlers: all, to: (key: string) => calls.filter((c) => c.key === key) }
}

export function renderApp(url: string) {
  const client = createQueryClient()
  client.setDefaultOptions({ queries: { ...client.getDefaultOptions().queries, retry: false } })
  const router = createMemoryRouter(routes, { initialEntries: [url] })
  const view = render(<QueryClientProvider client={client}><RouterProvider router={router} /></QueryClientProvider>)
  return { ...view, router, client, user: userEvent.setup() }
}

/** Links internos da tela que não levam a nenhuma rota construída. */
export const deadLinks = () =>
  [...document.querySelectorAll<HTMLAnchorElement>('a[href^="/"]')].map((a) => a.getAttribute('href')!).filter((href) => {
    const match = matchRoutes(routes, href.split(/[?#]/)[0]!)?.at(-1)
    return !match || match.route.path === '*'
  })
