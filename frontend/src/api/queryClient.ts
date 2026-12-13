import { QueryCache, MutationCache, QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'
import type { User } from './types'

export const ME = ['me'] as const
/** Marca que havia sessão e ela caiu, para a tela de entrada explicar o motivo. */
export const SESSION_EXPIRED = ['session-expired'] as const

export function createQueryClient(): QueryClient {
  const onError = (error: unknown) => {
    if (error instanceof ApiError && error.code === 'unauthenticated' && client.getQueryData<User | null>(ME)) {
      client.setQueryData(SESSION_EXPIRED, true)
      client.setQueryData(ME, null)
    }
  }
  const client: QueryClient = new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        refetchOnWindowFocus: false,
        // O app local fala com localhost: "offline" do navegador não quer dizer API fora do ar.
        networkMode: 'always',
        retry: (count, error) => count < 1 && error instanceof ApiError && error.code === 'network',
        retryDelay: 800,
      },
      mutations: { networkMode: 'always' },
    },
  })
  return client
}
