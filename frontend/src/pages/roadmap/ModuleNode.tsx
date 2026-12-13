import { useStore, type NodeProps } from '@xyflow/react'
import { memo, use } from 'react'
import { Link } from 'react-router'
import type { ModuleState } from '@/api/types'
import { CategoryLabel } from '@/components/CategoryLabel'
import { Icon } from '@/components/Icon'
import { LessonGlyph, StateLabel } from '@/components/StateLabel'
import { pad2, percent } from '@/lib/format'
import { CONTENT_STATUS } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { NodeActions, nodeName, SHOWN, type ModuleFlowNode } from './node'

const BORDER: Record<ModuleState, string> = {
  locked: 'border border-dashed border-input bg-background',
  available: 'border border-input bg-card',
  in_progress: 'border border-input bg-card',
  completed: 'border border-input bg-card',
  mastered: 'border-3 border-double border-state-mastered bg-card',
}

export const ModuleNode = memo(function ModuleNode({ data }: NodeProps<ModuleFlowNode>) {
  const { module, open, selected, recommended, dim, tabbable } = data
  const { onSelect, onToggle, onFocus } = use(NodeActions)
  const reduced = useStore((s) => s.transform[2] < 0.6)
  const tabIndex = tabbable ? 0 : -1
  const aside = module.state === 'in_progress' ? `${percent(module.progress)}%` : CONTENT_STATUS[module.content_status]

  return (
    <div
      className={cn(
        'pointer-events-auto relative h-full w-full rounded-md text-sm hover:bg-accent has-[[data-node]:focus-visible]:outline-2 has-[[data-node]:focus-visible]:outline-offset-3 has-[[data-node]:focus-visible]:outline-ring',
        BORDER[module.state],
        selected && 'outline-2 outline-foreground',
        dim && 'border border-solid border-border bg-transparent text-subtle [&_*]:!text-subtle',
      )}
    >
      {recommended && <span aria-hidden="true" className="absolute -top-[22px] left-0 text-xs/[18px] font-semibold text-brand">Próximo passo</span>}
      <button
        type="button" data-node={module.slug} tabIndex={tabIndex} aria-label={nodeName(module, recommended)} aria-expanded={selected}
        onClick={() => onSelect(module.slug)} onFocus={() => onFocus(module.slug)}
        className={cn('nopan absolute inset-x-0 top-0 grid h-[78px] content-between rounded-md px-3 text-left focus-visible:outline-none', reduced ? 'py-1' : 'py-2')}
      >
        {reduced ? (
          <>
            <span className="flex items-center justify-between"><span className="mono text-subtle">{pad2(module.number)}</span><StateGlyph state={module.state} /></span>
            <span className="line-clamp-2 text-2xl/[1.5rem] font-semibold">{module.title}</span>
          </>
        ) : (
          <>
            <span className="flex items-center justify-between"><span className="mono text-subtle">{pad2(module.number)}</span><CategoryLabel category={module.category} compact /></span>
            <span className="truncate font-semibold">{module.title}</span>
            <span className="flex items-center justify-between pr-6"><StateLabel state={module.state} /><span className="mono text-muted-foreground">{aside}</span></span>
          </>
        )}
      </button>
      {!reduced && (
        <button
          type="button" tabIndex={tabIndex} aria-expanded={open} aria-label={`Aulas de ${module.title}`} onClick={() => onToggle(module.slug)}
          className="nopan absolute top-[50px] right-1.5 grid size-[26px] place-items-center rounded-sm text-muted-foreground hover:bg-border hover:text-foreground"
        >
          <Icon name="down" className={cn(open && 'rotate-180')} />
        </button>
      )}
      {open && (
        <ul className="absolute inset-x-3 top-[80px] border-t py-1 text-ui">
          {module.lessons.slice(0, SHOWN).map((lesson) => (
            <li key={lesson.slug}>
              <Link to={`/aulas/${lesson.slug}`} tabIndex={tabIndex} className="nopan flex h-7 items-center gap-2 text-muted-foreground hover:text-foreground">
                <LessonGlyph completed={lesson.completed} /><span className="truncate">{lesson.title}</span>
              </Link>
            </li>
          ))}
          {module.lessons.length > SHOWN && (
            <li><button type="button" tabIndex={tabIndex} onClick={() => onSelect(module.slug)} className="nopan link h-7">Ver todas no painel</button></li>
          )}
          {module.lessons.length === 0 && <li className="flex h-7 items-center text-muted-foreground">Aulas em preparação</li>}
        </ul>
      )}
    </div>
  )
})

/** Só na forma reduzida: o estado em palavra está no nome acessível do nó. */
const GLYPH: Record<ModuleState, string> = {
  locked: 'text-state-locked', available: 'text-state-available', in_progress: 'text-state-in-progress',
  completed: 'text-state-completed', mastered: 'text-state-mastered',
}
const StateGlyph = ({ state }: { state: ModuleState }) => <span className={GLYPH[state]}><Icon name={state} /></span>
