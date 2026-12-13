import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useMatch } from 'react-router'
import { errorMessage } from '@/api/errors'
import { useLogout, useMe, useUpdatePreferences } from '@/api/queries'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import { applyTheme } from '@/lib/theme'
import { LessonNav } from '@/pages/lesson/LessonNav'
import { CommandPalette } from './CommandPalette'
import { Brand } from './layouts'
import { NAV } from './nav'

function AccountControls({ onSearch }: { onSearch: () => void }) {
  const me = useMe()
  const logout = useLogout()
  const update = useUpdatePreferences()
  const [light, setLight] = useState(() => document.documentElement.dataset.theme === 'light')
  // A preferência salva e o tema do sistema chegam depois da montagem.
  useEffect(() => {
    const observer = new MutationObserver(() => setLight(document.documentElement.dataset.theme === 'light'))
    observer.observe(document.documentElement, { attributeFilter: ['data-theme'] })
    return () => observer.disconnect()
  }, [])
  const toggle = () => {
    const before = light ? 'light' : 'dark'
    const next = light ? 'dark' : 'light'
    applyTheme(next)
    update.mutate({ theme: next }, { onError: () => applyTheme(before) })
  }
  const error = logout.error ?? update.error
  return (
    <div className="grid gap-2">
      <Button onClick={onSearch} className="justify-between">Buscar <kbd className="mono text-muted-foreground">Ctrl K</kbd></Button>
      <Button onClick={toggle}>{light ? 'Usar tema escuro' : 'Usar tema claro'}</Button>
      <Button variant="ghost" busy={logout.isPending} onClick={() => logout.mutate()}>{logout.isPending ? 'Saindo' : 'Sair'}</Button>
      {error && <p role="alert" className="text-ui text-danger">{errorMessage(error)}</p>}
      <p className="truncate px-2 text-xs text-muted-foreground">{me.data?.display_name}</p>
    </div>
  )
}

export function AppLayout() {
  const lesson = useMatch('/aulas/:slug')?.params.slug
  const [more, setMore] = useState(false)
  const [palette, setPalette] = useState(false)

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey) return
      event.preventDefault()
      setPalette((open) => !open)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const search = () => {
    setMore(false)
    setPalette(true)
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 pb-15 md:grid-cols-[var(--sidebar-w)_minmax(0,1fr)] md:pb-0">
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r px-3 py-4 md:flex">
        <div className="px-2"><Brand to="/painel" /></div>
        {lesson ? (
          <LessonNav slug={lesson} />
        ) : (
          <nav aria-label="Principal">
            <ul className="grid gap-0.5">
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink to={item.to} className="flex min-h-8 items-center rounded-md px-2 text-muted-foreground hover:bg-accent hover:text-foreground aria-[current=page]:bg-accent aria-[current=page]:font-medium aria-[current=page]:text-foreground">
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        )}
        <div className="mt-auto"><AccountControls onSearch={search} /></div>
      </aside>

      <main id="conteudo" tabIndex={-1} className="min-w-0 outline-none"><Outlet /></main>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] flex h-15 border-t bg-card md:hidden">
        {NAV.map((item) => (
          <NavLink key={item.to} to={item.to} className="grid flex-1 place-items-center text-ui text-muted-foreground focus-visible:outline-offset-[-3px] aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:shadow-[inset_0_2px_0_var(--fg)]">
            {item.label}
          </NavLink>
        ))}
        <button type="button" aria-haspopup="dialog" onClick={() => setMore(true)} className="flex-1 text-ui text-muted-foreground focus-visible:outline-offset-[-3px]">Mais</button>
      </nav>
      <Sheet open={more} onOpenChange={setMore} title="Mais" side="bottom"><AccountControls onSearch={search} /></Sheet>
      <CommandPalette open={palette} onOpenChange={setPalette} />
    </div>
  )
}

export const Crumbs = ({ items, current }: { items: { to: string; label: string }[]; current: string }) => (
  <nav aria-label="Trilha de navegação" className="min-w-0 truncate text-muted-foreground">
    {items.map((item) => <span key={item.to}><Link to={item.to} className="link">{item.label}</Link> / </span>)}
    <span aria-current="page">{current}</span>
  </nav>
)
