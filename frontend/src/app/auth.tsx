import { useQueryClient } from '@tanstack/react-query'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useMe } from '@/api/queries'
import { SESSION_EXPIRED } from '@/api/queryClient'
import { ErrorState } from '@/components/ErrorState'
import { fromState, type FromState } from './fromState'
import { Loading } from '@/components/ui/skeleton'

function SessionError({ error, onRetry, retrying }: { error: unknown; onRetry: () => void; retrying: boolean }) {
  return (
    <main id="conteudo" tabIndex={-1} className="mx-auto max-w-3xl px-4 outline-none md:px-6">
      <ErrorState title="Não foi possível verificar sua sessão" error={error} onRetry={onRetry} retrying={retrying} />
    </main>
  )
}

/** Protege rotas pela sessão do servidor (`GET /auth/me`). */
export function RequireAuth() {
  const me = useMe()
  const client = useQueryClient()
  const location = useLocation()
  if (me.isPending) return <Loading label="Verificando sessão" className="p-6"><p>Verificando sessão</p></Loading>
  if (me.data) return <Outlet />
  if (me.isError) return <SessionError error={me.error} onRetry={() => void me.refetch()} retrying={me.isFetching} />
  // `false` quer dizer que o aluno acabou de sair por vontade própria.
  if (client.getQueryData(SESSION_EXPIRED) === false) return <Navigate to="/" replace />
  return <Navigate to="/entrar" replace state={{ from: location.pathname + location.search + location.hash } satisfies FromState} />
}

/** Entrada e cadastro: com sessão ativa, segue para o destino. */
export function GuestOnly() {
  const me = useMe()
  const location = useLocation()
  if (!me.data) return <Outlet />
  const registering = location.pathname === '/criar-conta'
  const home = me.data.onboarding_completed ? '/painel' : '/comecar'
  return <Navigate to={(registering ? undefined : fromState(location.state)) ?? home} replace />
}
