import type { ModuleState } from '@/api/types'
import { STATES } from '@/lib/labels'
import { cn } from '@/lib/utils'
import { Icon } from './Icon'

const COLORS: Record<ModuleState, string> = {
  locked: 'text-state-locked',
  available: 'text-state-available',
  in_progress: 'text-state-in-progress',
  completed: 'text-state-completed',
  mastered: 'text-state-mastered',
}

/** Único jeito de mostrar estado: glifo, palavra e cor. `children` troca a palavra ("Não iniciada"). */
export function StateLabel({ state, children, className }: { state: ModuleState; children?: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap', COLORS[state], className)}>
      <Icon name={state} />
      {children ?? STATES[state]}
    </span>
  )
}

/** Glifo de aula, com a situação em texto para leitor de tela. */
export function LessonGlyph({ completed }: { completed: boolean }) {
  const state = completed ? 'completed' : 'available'
  return (
    <span className={cn('shrink-0', COLORS[state])}>
      <Icon name={state} />
      {completed && <span className="sr-only">Concluída: </span>}
    </span>
  )
}
