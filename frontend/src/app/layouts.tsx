import { useEffect, useRef, useSyncExternalStore } from 'react'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { connection } from '@/api/client'
import { useMe, usePreferences } from '@/api/queries'
import { NotFound } from '@/components/ErrorState'
import { Logo } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { applyMotion, applyTheme } from '@/lib/theme'

/** Na troca de tela, o foco vai ao conteúdo. Mudança só de busca ou âncora não mexe no foco. */
function useRouteFocus() {
  const { pathname } = useLocation()
  const previous = useRef(pathname)
  useEffect(() => {
    if (previous.current === pathname) return
    previous.current = pathname
    document.getElementById('conteudo')?.focus({ preventScroll: true })
  }, [pathname])
}

function useSavedPreferences() {
  const me = useMe()
  const { data } = usePreferences(Boolean(me.data))
  useEffect(() => {
    if (!data) return
    applyTheme(data.theme)
    applyMotion(data.motion)
  }, [data])
}

export function RootLayout() {
  useRouteFocus()
  useSavedPreferences()
  const reachable = useSyncExternalStore(connection.subscribe, connection.get)
  return (
    <>
      <a href="#conteudo" className="fixed top-2 left-2 z-[var(--z-toast)] -translate-y-[200%] rounded-md bg-primary px-3 py-2 text-primary-foreground focus:translate-y-0">
        Ir para o conteúdo
      </a>
      <div role="status">
        {!reachable && <p className="bg-warning-soft px-4 py-2 text-center text-warning">Sem conexão com o servidor</p>}
      </div>
      <Outlet />
      <ScrollRestoration />
    </>
  )
}

export const Brand = ({ to }: { to: string }) => (
  <Link to={to} className="inline-flex min-h-6 items-center gap-2 text-base font-semibold tracking-[-0.01em]"><Logo />AI Forge</Link>
)

export function PublicLayout() {
  const me = useMe()
  const { pathname } = useLocation()
  return (
    <div className="min-h-dvh">
      <header className="mx-auto flex min-h-[var(--topbar-h)] max-w-5xl items-center justify-between gap-3 px-4 py-2 md:px-6">
        <Brand to="/" />
        {me.data ? (
          pathname !== '/comecar' && <Button asChild variant="ghost"><Link to="/painel">Ir para o painel</Link></Button>
        ) : (
          <nav aria-label="Conta" className="flex gap-1">
            <Button asChild variant="ghost"><Link to="/entrar">Entrar</Link></Button>
            <Button asChild variant="ghost"><Link to="/criar-conta">Criar conta</Link></Button>
          </nav>
        )}
      </header>
      <main id="conteudo" tabIndex={-1} className="mx-auto max-w-5xl px-4 pb-24 outline-none md:px-6"><Outlet /></main>
    </div>
  )
}

export function PublicNotFound() {
  const me = useMe()
  if (me.data) return <NotFound />
  return (
    <div className="max-w-lg py-12">
      <h1 className="text-2xl font-semibold">Não encontramos esta página</h1>
      <p className="mt-2 text-muted-foreground">O endereço pode ter mudado ou estar incompleto.</p>
      <Button asChild className="mt-4"><Link to="/">Ir para o início</Link></Button>
    </div>
  )
}

/** Defeito de renderização ou arquivo de tela que não baixou. */
export function RouteCrash() {
  return (
    <main className="mx-auto max-w-lg px-4 py-12" role="alert">
      <h1 className="text-2xl font-semibold">Esta tela não abriu</h1>
      <p className="mt-2 text-muted-foreground">Recarregue a página. Seu progresso salvo não foi afetado.</p>
      <Button className="mt-4" onClick={() => window.location.reload()}>Recarregar</Button>
    </main>
  )
}
