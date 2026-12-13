import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { useSearchParams } from 'react-router'
import { usePaths, useRoadmap } from '@/api/queries'
import type { Category, ModuleState, Roadmap } from '@/api/types'
import { CategoryLabel } from '@/components/CategoryLabel'
import { ErrorState } from '@/components/ErrorState'
import { Icon } from '@/components/Icon'
import { StateLabel } from '@/components/StateLabel'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input, Select } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { Sheet } from '@/components/ui/sheet'
import { Loading } from '@/components/ui/skeleton'
import { plural } from '@/lib/format'
import { useDebounced, useMediaQuery, usePageTitle } from '@/lib/hooks'
import { CATEGORIES, STATES } from '@/lib/labels'
import { isFiltering, matches, readFilters } from './filters'
import { ModulePanel } from './ModulePanel'
import { RoadmapList } from './RoadmapList'
import { focusNode } from './node'
import { RoadmapMap } from './RoadmapMap'
import { roadmapSession } from './session'

type View = 'mapa' | 'lista'
const VIEWS = [{ value: 'mapa', label: 'Mapa' }, { value: 'lista', label: 'Lista' }] as const
const VIEW_KEY = 'aiforge.roadmap.view'
const savedView = (): View | null => {
  try {
    const value = localStorage.getItem(VIEW_KEY)
    return value === 'mapa' || value === 'lista' ? value : null
  } catch {
    return null
  }
}

interface Loaded { path: string | null; data: Roadmap; news: string }

/** O que mudou entre duas respostas da mesma trilha, para a região viva. */
function describeChange(before: Loaded | null, path: string | null, data: Roadmap, pathTitle: string): string {
  if (!before) return ''
  if (before.path !== path) return `${pathTitle}, ${plural(data.nodes.length, 'módulo', 'módulos')}`
  const old = new Map(before.data.nodes.map((n) => [n.slug, n.state]))
  return data.nodes.filter((n) => old.has(n.slug) && old.get(n.slug) !== n.state).map((n) => `${n.title} agora está ${STATES[n.state].toLowerCase()}`).join('. ')
}

export function RoadmapPage() {
  usePageTitle('Roadmap')
  const [params, setParams] = useSearchParams()
  const wide = useMediaQuery('(min-width: 1100px)')
  const desktop = useMediaQuery('(min-width: 768px)')
  const [q, setQ] = useState(params.get('q') ?? '')
  const [showFilters, setShowFilters] = useState(false)
  const search = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const wantsFocus = useRef(false)

  const paths = usePaths()
  const asked = params.get('trilha')
  const invalidPath = asked !== null && paths.isSuccess && !paths.data.items.some((p) => p.slug === asked)
  const path = invalidPath ? null : asked
  const query = useRoadmap(path, asked === null || !paths.isPending)
  const pathTitle = (slug: string | null) => (slug ? `Trilha ${paths.data?.items.find((p) => p.slug === slug)?.title ?? slug}` : 'Todas as trilhas')

  // Guarda a última resposta boa: ela continua na tela enquanto outra trilha carrega ou falha.
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  if (query.data && (loaded?.data !== query.data || loaded.path !== path)) {
    setLoaded({ path, data: query.data, news: describeChange(loaded, path, query.data, pathTitle(path)) })
  }
  const roadmap = query.data ?? loaded?.data
  const shownPath = query.data ? path : (loaded?.path ?? null)
  const switchFailed = query.isError && !query.data && roadmap !== undefined

  const filters = { q, ...readFilters(params) }
  const filtering = isFiltering(filters)
  const shown = (roadmap?.nodes ?? []).filter((n) => matches(n, filters)).sort((a, b) => a.number - b.number)
  const selected = roadmap?.nodes.find((n) => n.slug === params.get('modulo')) ?? null
  const asView = (value: string | null): View | null => (value === 'mapa' || value === 'lista' ? value : null)
  const view = asView(params.get('ver')) ?? savedView() ?? (desktop ? 'mapa' : 'lista')
  const count = filtering && roadmap ? `${shown.length} de ${roadmap.nodes.length} módulos correspondem` : ''
  const announced = useDebounced(count, 300)

  const update = useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(roadmapSession.search)
    for (const [key, value] of Object.entries(patch)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    const text = next.toString()
    // Antes de navegar: o loader da rota usa este valor para saber que a limpeza foi intencional.
    roadmapSession.search = text && `?${text}`
    setParams(next, { replace: true, preventScrollReset: true })
  }, [setParams])

  const select = useCallback((slug: string) => {
    wantsFocus.current = true
    update({ modulo: slug })
    if (slug === selected?.slug) heading.current?.focus()
  }, [update, selected?.slug])
  const selectedSlug = selected?.slug ?? null
  useEffect(() => {
    if (selectedSlug && wantsFocus.current) heading.current?.focus()
    wantsFocus.current = false
  }, [selectedSlug])

  const close = () => {
    const slug = selected?.slug
    update({ modulo: null })
    if (slug) focusNode(slug)
  }
  const toggleFilter = (key: 'estado' | 'categoria', current: string[], value: string) =>
    update({ [key]: (current.includes(value) ? current.filter((v) => v !== value) : [...current, value]).join(',') })
  const clear = () => {
    setQ('')
    update({ q: null, estado: null, categoria: null })
    search.current?.focus()
  }
  const changePath = (slug: string) => {
    const modules = paths.data?.items.find((p) => p.slug === slug)?.modules
    const keep = !modules || !selected || modules.includes(selected.slug)
    update({ trilha: slug || null, ...(keep ? {} : { modulo: null }) })
  }
  const changeView = (value: View) => {
    try {
      localStorage.setItem(VIEW_KEY, value)
    } catch {
      // Sem armazenamento, a escolha vale pela URL.
    }
    update({ ver: value })
  }
  const onSearchKey = (event: KeyboardEvent) => {
    if (event.key === 'Enter' && filtering && shown[0]) select(shown[0].slug)
    if (event.key === 'Escape') {
      event.stopPropagation()
      setQ('')
      update({ q: null })
    }
  }
  const active = filters.states.length + filters.categories.length
  const clearButton = <Button onClick={clear}>Limpar busca e filtros</Button>
  const panel = selected && roadmap && (
    <ModulePanel key={selected.slug} module={selected} roadmap={roadmap} query={q} onSelect={select} headingRef={heading}
      onSelectOutside={(slug) => {
        wantsFocus.current = true
        update({ trilha: null, modulo: slug })
      }} />
  )

  return (
    // Esc fecha o painel de qualquer ponto da tela; os controles têm os próprios manipuladores.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className="flex h-[calc(100dvh-3.75rem)] flex-col md:h-dvh"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && selected && wide) close()
      }}
    >
      <header className="flex min-h-[var(--topbar-h)] flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2">
        <h1 className="text-base font-semibold max-md:w-full">Roadmap</h1>
        {paths.data && paths.data.items.length > 1 && (
          <Select aria-label="Trilha" value={shownPath !== path && query.isError ? (shownPath ?? '') : (path ?? '')} onChange={(e) => changePath(e.target.value)} className="max-md:w-full md:max-w-64">
            <option value="">Todas as trilhas</option>
            {paths.data.items.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
          </Select>
        )}
        <div className="relative ml-auto w-full md:w-60">
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground" />
          <Input
            ref={search} type="text" role="searchbox" aria-label="Buscar módulo ou aula" placeholder="Buscar módulo ou aula" autoComplete="off"
            className="pl-9" value={q} onKeyDown={onSearchKey}
            onChange={(e) => {
              setQ(e.target.value)
              update({ q: e.target.value })
            }}
          />
        </div>
        <Button aria-expanded={showFilters} aria-controls="filtros" onClick={() => setShowFilters(!showFilters)}>{active ? `Filtros (${active})` : 'Filtros'}</Button>
        <Segmented label="Visualização" value={view} options={VIEWS} onChange={changeView} />
      </header>

      <div id="filtros" hidden={!showFilters} className="grid gap-3 border-b px-4 py-3">
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="float-left mr-4 text-subtle max-md:w-full">Estado</legend>
          {(Object.keys(STATES) as ModuleState[]).map((s) => (
            <label key={s} className="flex min-h-7 items-center gap-2"><input type="checkbox" checked={filters.states.includes(s)} onChange={() => toggleFilter('estado', filters.states, s)} /><StateLabel state={s} /></label>
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap gap-x-4 gap-y-1">
          <legend className="float-left mr-4 text-subtle max-md:w-full">Categoria</legend>
          {(Object.keys(CATEGORIES) as Category[]).map((c) => (
            <label key={c} className="flex min-h-7 items-center gap-2"><input type="checkbox" checked={filters.categories.includes(c)} onChange={() => toggleFilter('categoria', filters.categories, c)} /><CategoryLabel category={c} /></label>
          ))}
        </fieldset>
      </div>
      <div role="status" className="sr-only"><p>{announced}</p><p>{loaded?.news}</p></div>

      {invalidPath && <Alert tone="warning" title="Trilha não encontrada" className="rounded-none"><p>Mostrando todas as trilhas.</p></Alert>}
      {switchFailed && (
        <Alert tone="danger" role="alert" title="Não foi possível trocar de trilha" className="rounded-none" action={<Button busy={query.isFetching} onClick={() => void query.refetch()}>Tentar de novo</Button>}>
          <p>A trilha anterior continua na tela.</p>
        </Alert>
      )}
      {query.isError && query.data && (
        <Alert tone="warning" role="alert" title="Mostrando a última versão carregada" className="rounded-none" action={<Button busy={query.isFetching} onClick={() => void query.refetch()}>Tentar de novo</Button>} />
      )}

      <div className="flex min-h-0 flex-1">
        <div className="relative min-w-0 flex-1" aria-busy={query.isPending || undefined}>
          {!roadmap && query.isError && <div className="px-4"><ErrorState title="Não foi possível carregar o roadmap" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} /></div>}
          {!roadmap && !query.isError && <RoadmapSkeleton view={view} />}
          {roadmap && roadmap.nodes.length === 0 && (
            <div className="max-w-lg px-4 py-12">
              <h2 className="text-base font-semibold">O currículo ainda não foi carregado</h2>
              <p className="mt-2 text-muted-foreground">Nesta instalação local, rode o seed do currículo no backend e tente de novo.</p>
              <Button className="mt-4" busy={query.isFetching} onClick={() => void query.refetch()}>Tentar de novo</Button>
            </div>
          )}
          {roadmap && roadmap.nodes.length > 0 && view === 'mapa' && (
            <>
              <RoadmapMap roadmap={roadmap} path={shownPath} selected={selectedSlug} matching={filtering ? new Set(shown.map((n) => n.slug)) : null} onSelect={select} onSearch={() => search.current?.focus()} />
              {filtering && shown.length === 0 && <Alert tone="info" title="Nenhum módulo corresponde à busca" action={clearButton} className="absolute inset-x-4 top-4" />}
            </>
          )}
          {roadmap && roadmap.nodes.length > 0 && view === 'lista' && (
            shown.length > 0 ? <RoadmapList roadmap={roadmap} shown={shown} selected={selectedSlug} onSelect={select} /> : (
              <div className="max-w-lg px-4 py-12">
                <h2 className="text-base font-semibold">Nenhum módulo corresponde à busca</h2>
                <p className="mt-2 mb-4 text-muted-foreground">Revise o termo ou remova os filtros ativos.</p>
                {clearButton}
              </div>
            )
          )}
        </div>
        {panel && wide && (
          <aside aria-label="Detalhes do módulo" className="relative w-[var(--panel-w)] shrink-0 overflow-y-auto border-l bg-card px-6 pt-4 pb-8">
            <Button variant="ghost" size="icon" className="absolute top-2 right-3" aria-label="Fechar detalhes" onClick={close}><Icon name="close" /></Button>
            {panel}
          </aside>
        )}
      </div>
      {!wide && (
        <Sheet open={selected !== null} onOpenChange={(open) => !open && update({ modulo: null })} title="Detalhes do módulo">{panel}</Sheet>
      )}
    </div>
  )
}

function RoadmapSkeleton({ view }: { view: View }) {
  const eight = Array.from({ length: 8 }, (_, i) => i)
  return (
    <Loading label="Carregando roadmap" className="h-full overflow-hidden p-4">
      {view === 'lista' ? eight.map((i) => <div key={i} className="h-12 border-b" />) : (
        <div className="flex flex-wrap justify-center gap-x-10 gap-y-15 pt-4">{eight.map((i) => <div key={i} className="h-21 w-66 rounded-md border" />)}</div>
      )}
    </Loading>
  )
}
