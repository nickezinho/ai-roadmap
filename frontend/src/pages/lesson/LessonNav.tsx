import { Link } from 'react-router'
import { useLesson } from '@/api/queries'
import { Icon } from '@/components/Icon'
import { LessonGlyph } from '@/components/StateLabel'
import { Loading, Skeleton } from '@/components/ui/skeleton'
import { pad2 } from '@/lib/format'
import { cn } from '@/lib/utils'

/** Aulas do módulo: na barra lateral e, no celular, dentro da folha "Aulas". */
export function LessonNav({ slug, onNavigate }: { slug: string; onNavigate?: () => void }) {
  const { data: lesson, isPending } = useLesson(slug)
  if (isPending) return <Loading label="Carregando aulas" className="grid gap-3 px-2"><Skeleton className="h-4 w-20" /><Skeleton className="mt-3 h-4" /><Skeleton className="mt-3 h-4" /></Loading>
  if (!lesson) return <Link to="/roadmap" className="link px-2">Ir para o Roadmap</Link>
  return (
    <nav aria-label="Aulas do módulo">
      <p className="px-2 pb-2 text-ui"><span className="mono text-subtle">Módulo {pad2(lesson.module.number)}</span><br />
        <Link to={`/modulos/${lesson.module.slug}`} onClick={onNavigate} className="link font-medium">{lesson.module.title}</Link>
      </p>
      <ul className="grid gap-0.5">
        {lesson.lessons.map((item) => {
          const current = item.slug === lesson.slug
          return (
            <li key={item.slug}>
              <Link to={`/aulas/${item.slug}`} onClick={onNavigate} aria-current={current ? 'page' : undefined}
                className={cn('flex gap-2 rounded-md px-2 py-1.5 text-ui hover:bg-accent hover:text-foreground [&_svg]:mt-0.5', current ? 'bg-accent font-medium' : 'text-muted-foreground')}>
                {current && !item.completed && lesson.status === 'in_progress' ? <span className="shrink-0 text-state-in-progress"><Icon name="in_progress" /></span> : <LessonGlyph completed={item.completed} />}<span className="min-w-0">{item.title}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
