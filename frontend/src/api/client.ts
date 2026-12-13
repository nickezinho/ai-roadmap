const BASE = '/api/v1'

export type ErrorCode =
  | 'validation_error' | 'unauthenticated' | 'forbidden' | 'not_found' | 'conflict'
  | 'prerequisites_not_met' | 'rate_limited'
  /** Sem resposta da API: rede caída ou backend fora do ar. */
  | 'network'
  /** Resposta fora do contrato. */
  | 'unexpected'

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  readonly fields: Record<string, unknown>
  readonly retryAfter: number | null

  constructor(code: ErrorCode | (string & {}), status: number, message = '', fields: Record<string, unknown> = {}, retryAfter: number | null = null) {
    super(message || code)
    this.name = 'ApiError'
    this.code = code
    this.status = status
    this.fields = fields
    this.retryAfter = retryAfter
  }

  /** Mensagem de um campo em erro de validação. */
  field(name: string): string | undefined {
    const value = this.fields[name]
    const first: unknown = Array.isArray(value) ? value[0] : value
    return typeof first === 'string' ? first : undefined
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function toError(response: Response, body: unknown): ApiError {
  const seconds = Number(response.headers.get('Retry-After') ?? NaN)
  const retryAfter = Number.isFinite(seconds) && seconds > 0 ? seconds : null
  if (isRecord(body) && isRecord(body.error) && typeof body.error.code === 'string') {
    const { code, message, fields } = body.error
    return new ApiError(code as string, response.status, typeof message === 'string' ? message : '', isRecord(fields) ? fields : {}, retryAfter)
  }
  // Sem o formato de erro do contrato, quem respondeu foi o proxy, não a API.
  return new ApiError(response.status >= 500 ? 'network' : 'unexpected', response.status, '', {}, retryAfter)
}

/** A última chamada chegou à API? Alimenta a faixa "Sem conexão com o servidor". */
let reachable = true
const listeners = new Set<() => void>()
const setReachable = (value: boolean) => {
  if (value === reachable) return
  reachable = value
  listeners.forEach((notify) => notify())
}
export const connection = {
  get: () => reachable,
  subscribe: (notify: () => void) => {
    listeners.add(notify)
    return () => void listeners.delete(notify)
  },
}

interface RequestOptions { body?: unknown; signal?: AbortSignal; keepalive?: boolean }

async function request<T>(method: string, path: string, { body, signal, keepalive }: RequestOptions = {}): Promise<T> {
  let response: Response
  try {
    response = await fetch(BASE + path, {
      method,
      credentials: 'same-origin',
      headers: { Accept: 'application/json', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
      keepalive,
    })
  } catch (cause) {
    if (signal?.aborted) throw cause
    setReachable(false)
    throw new ApiError('network', 0)
  }
  if (response.status === 204) {
    setReachable(true)
    return undefined as T
  }
  const text = await response.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    parsed = undefined
  }
  if (!response.ok) {
    const error = toError(response, parsed)
    setReachable(error.code !== 'network')
    throw error
  }
  setReachable(true)
  if (parsed === undefined) throw new ApiError('unexpected', response.status)
  return parsed as T
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>('GET', path, { signal }),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, { body }),
  put: <T>(path: string, body: unknown) => request<T>('PUT', path, { body }),
  patch: <T>(path: string, body: unknown, keepalive = false) => request<T>('PATCH', path, { body, keepalive }),
  delete: <T>(path: string) => request<T>('DELETE', path),
}

const seg = encodeURIComponent
export const path = {
  module: (slug: string) => `/modules/${seg(slug)}`,
  lesson: (slug: string) => `/lessons/${seg(slug)}`,
  quiz: (slug: string) => `/quizzes/${seg(slug)}`,
  check: (slug: string) => `/questions/${seg(slug)}/check`,
  note: (lesson: string) => `/notes/lesson/${seg(lesson)}`,
  roadmap: (learningPath: string | null) => (learningPath ? `/roadmap?path=${seg(learningPath)}` : '/roadmap'),
}
