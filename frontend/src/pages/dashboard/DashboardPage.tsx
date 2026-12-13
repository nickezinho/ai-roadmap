import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useDashboard, useRoadmap } from '@/api/queries'
import type { Category, Dashboard } from '@/api/types'
import { CategoryLabel } from '@/components/CategoryLabel'
import { ErrorState } from '@/components/ErrorState'
import { EvidenceLabel } from '@/components/EvidenceLabel'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatNumber, percent, plural } from '@/lib/format'
import { usePageTitle } from '@/lib/hooks'
import { CATEGORIES } from '@/lib/labels'
import { StudyChart } from './StudyChart'

export function DashboardPage() {
  usePageTitle('Painel')
  const query = useDashboard()
  return (
    <div className="mx-auto max-w-5xl px-4 pt-6 pb-24 md:px-6">
      <h1 className="text-base font-semibold">Painel</h1>
      {query.data ? <Content data={query.data} /> : query.isError ? (
        <ErrorState title="Não foi possível carregar o painel" error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching}>
          <Button asChild variant="ghost"><Link to="/roadmap">Ir para o Roadmap</Link></Button>
        </ErrorState>
      ) : (
        <Loading label="Carregando painel" className="mt-6">
          <Skeleton className="h-8 w-2/3" /><Skeleton className="mt-3 h-9 w-28" />
          {[1, 2, 3].map((i) => <Skeleton key={i} className="mt-4 h-6" />)}
          <div className="mt-12 grid gap-4 border-t pt-8">{[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-5" />)}</div>
        </Loading>
      )}
    </div>
  )
}

/** Link só para telas que existem; os demais tipos aparecem como texto. */
function hrefFor(type: string, slug: string): string | null {
  const base = { lesson: '/aulas/', module: '/modulos/', quiz: '/quizzes/' }[type]
  return base ? base + slug : null
}
function ItemTitle({ type, slug, title }: { type: string; slug: string; title: string }) {
  const href = hrefFor(type, slug)
  return href ? <Link to={href} className="link font-medium">{title}</Link> : <span className="font-medium">{title}</span>
}

/** Conta sem nenhum registro. Com qualquer um, todos os itens aparecem. */
const isNew = (d: Dashboard) =>
  d.progress.overall === 0 && d.progress.by_category.every((c) => c.progress === 0) && d.xp.total === 0 && d.streak.longest === 0 && d.streak.current === 0 &&
  d.weekly_goal.minutes === 0 && d.activity.length === 0 && d.daily_minutes.every((m) => m.minutes === 0) && d.recent_skills.length === 0 &&
  d.completed_projects === 0 && d.achievements.length === 0 && d.review.due === 0 && d.review.weak_skills.length === 0

const H2 = ({ children }: { children: ReactNode }) => <h2 className="mb-3 text-base font-semibold">{children}</h2>
const H3 = ({ children }: { children: ReactNode }) => <h3 className="mb-3 text-base font-semibold">{children}</h3>
const Muted = ({ children }: { children: ReactNode }) => <p className="text-muted-foreground">{children}</p>

function Content({ data }: { data: Dashboard }) {
  const fresh = isNew(data)
  const overall = percent(data.progress.overall)
  const progress = (
    <section>
      <H3>Progresso geral</H3>
      <p className="mb-2">{overall}% do currículo</p>
      <Progress value={overall} label="Progresso geral" />
    </section>
  )
  return (
    <>
      <Now data={data} fresh={fresh} />
      <div className="mt-12 border-t pt-8">
        <h2 className="mb-6 text-xl font-semibold tracking-[-0.01em]">Seu progresso</h2>
        {fresh ? (
          <div className="max-w-[var(--measure)]">
            {progress}
            <p className="mt-6 text-muted-foreground">
              Você ainda não tem atividade registrada. Progresso por área, tempo de estudo, habilidades, projetos e conquistas aparecem aqui depois da primeira aula.
            </p>
          </div>
        ) : (
          <div className="grid gap-x-16 gap-y-10 min-[1100px]:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="grid content-start gap-10">{progress}<ByCategory data={data} /><Study data={data} /></div>
            <div className="grid content-start gap-10"><Aside data={data} /></div>
          </div>
        )}
      </div>
    </>
  )
}

function Now({ data, fresh }: { data: Dashboard; fresh: boolean }) {
  const roadmap = useRoadmap()
  const next = data.continue
  const module = roadmap.data?.nodes.find((n) => n.slug === next?.module)
  // Sem próxima aula, a primeira recomendação com tela assume a ação primária.
  const lead = next ? undefined : data.recommendations.find((r) => hrefFor(r.type, r.slug))
  const others = data.recommendations.filter((r) => r !== lead).slice(0, 3)
  const weak = [...data.review.weak_skills].sort((a, b) => a.accuracy - b.accuracy).slice(0, 5)
  const title = next?.title ?? lead?.title ?? 'Escolha por onde seguir'
  const action = next
    ? { to: `/aulas/${next.lesson}`, label: next.started ? 'Continuar' : 'Começar' }
    : lead ? { to: hrefFor(lead.type, lead.slug)!, label: 'Começar' } : { to: '/roadmap', label: 'Ver roadmap' }

  return (
    <>
      <section aria-labelledby="agora" className="mt-6">
        <h2 id="agora" className="text-2xl font-semibold tracking-[-0.015em] text-balance">{title}</h2>
        {next && module && <p className="mt-1 text-muted-foreground">Módulo {module.number}: <Link to={`/modulos/${module.slug}`} className="link">{module.title}</Link></p>}
        {lead && <p className="mt-1 text-muted-foreground">{lead.reason}</p>}
        <Button asChild variant="primary" className="mt-4"><Link to={action.to}>{action.label}</Link></Button>
      </section>
      {others.length > 0 && (
        <section className="mt-10">
          <H2>Próximos passos</H2>
          <ul>{others.map((r) => <li key={`${r.type}/${r.slug}`} className="border-b py-3"><ItemTitle {...r} /><p className="mt-0.5 text-muted-foreground">{r.reason}</p></li>)}</ul>
        </section>
      )}
      <section className="mt-10">
        <H2>Para revisar</H2>
        {fresh ? <Muted>Nada para revisar. Os cartões surgem conforme você estuda.</Muted> : (
          <>
            {data.review.due > 0 ? (
              <p>{plural(data.review.due, 'cartão vencido', 'cartões vencidos')}. <span className="text-muted-foreground">A tela de revisão ainda está em construção.</span></p>
            ) : <Muted>Nada para revisar hoje</Muted>}
            {weak.length > 0 ? (
              <ul className="mt-2">{weak.map((s) => <li key={s.slug} className="py-1">{s.title}, <span className="text-muted-foreground">{percent(s.accuracy)}% de acerto</span></li>)}</ul>
            ) : <p className="mt-1 text-muted-foreground">Nenhuma habilidade precisa de reforço</p>}
          </>
        )}
      </section>
    </>
  )
}

function ByCategory({ data }: { data: Dashboard }) {
  const order = Object.keys(CATEGORIES) as Category[]
  const rows = [...data.progress.by_category].sort((a, b) => order.indexOf(a.category) - order.indexOf(b.category))
  return (
    <section>
      <H3>Progresso por área</H3>
      <ul className="grid gap-3">
        {rows.map((c) => {
          const value = percent(c.progress)
          return (
            <li key={c.category} className="grid grid-cols-[9rem_1fr_2.5rem] items-center gap-3">
              <CategoryLabel category={c.category} /><Progress value={value} label={`Progresso em ${CATEGORIES[c.category].name}`} /><span className="mono text-right text-muted-foreground">{value}%</span>
            </li>
          )
        })}
      </ul>
      {rows.length === 0 && <Muted>Nenhuma área no currículo</Muted>}
    </section>
  )
}

function Study({ data }: { data: Dashboard }) {
  return (
    <section>
      <H3>Atividade de estudo</H3>
      <p className="mb-4">{formatNumber(data.weekly_goal.minutes)} de {formatNumber(data.weekly_goal.target_minutes)} min nesta semana</p>
      <StudyChart days={data.daily_minutes} />
      {data.activity.length > 0 ? (
        <ul className="mt-6">
          {data.activity.map((a, i) => (
            <li key={`${a.at}/${a.type}/${a.slug}/${i}`} className="grid gap-x-4 gap-y-0.5 border-b py-2.5 sm:grid-cols-[7.5rem_1fr_auto]">
              <time dateTime={a.at} className="text-ui text-muted-foreground">{formatDate(a.at)}</time><ItemTitle {...a} /><EvidenceLabel type={a.evidence} />
            </li>
          ))}
        </ul>
      ) : <p className="mt-4 text-muted-foreground">Nenhuma atividade recente</p>}
    </section>
  )
}

function Dated({ items, empty }: { items: { slug: string; title: string; at: string }[]; empty: string }) {
  if (items.length === 0) return <Muted>{empty}</Muted>
  return <ul className="grid gap-2">{items.map((i) => <li key={i.slug} className="flex justify-between gap-3"><span>{i.title}</span><time dateTime={i.at} className="text-ui whitespace-nowrap text-muted-foreground">{formatDate(i.at)}</time></li>)}</ul>
}

function Aside({ data: { xp, streak, recent_skills, completed_projects, achievements } }: { data: Dashboard }) {
  const missing = Math.max(0, xp.next_level_at - xp.total)
  return (
    <>
      <section><H3>Habilidades recentes</H3><Dated items={recent_skills} empty="Nenhuma habilidade recente" /></section>
      <section>
        <H3>Nível e sequência</H3>
        <dl className="grid gap-3">
          <div><dt className="text-muted-foreground">Nível {xp.level}</dt><dd>{formatNumber(xp.total)} XP, {missing === 1 ? 'falta' : 'faltam'} {formatNumber(missing)} para o nível {xp.level + 1}</dd></div>
          <div>
            <dt className="text-muted-foreground">Sequência</dt>
            <dd>{plural(streak.current, 'dia seguido', 'dias seguidos')}, recorde de {formatNumber(streak.longest)}{!streak.studied_today && <span className="block text-muted-foreground">Hoje ainda sem estudo</span>}</dd>
          </div>
        </dl>
      </section>
      <section><H3>Projetos concluídos</H3>{completed_projects > 0 ? <p>{plural(completed_projects, 'projeto concluído', 'projetos concluídos')}</p> : <Muted>Nenhum projeto concluído</Muted>}</section>
      <section><H3>Conquistas</H3><Dated items={achievements} empty="Nenhuma conquista ainda" /></section>
    </>
  )
}
