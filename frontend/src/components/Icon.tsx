import type { ModuleState } from '@/api/types'

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.75 } as const
const ICONS = {
  locked: <><path d="M5 7V5a3 3 0 0 1 6 0v2" {...line} strokeWidth={1.5} /><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor" /></>,
  available: <circle cx="8" cy="8" r="5.75" {...line} />,
  in_progress: <><circle cx="8" cy="8" r="5.75" {...line} /><path d="M8 2.25a5.75 5.75 0 0 1 0 11.5z" fill="currentColor" /></>,
  completed: <><circle cx="8" cy="8" r="5.75" {...line} /><path d="m5.3 8.2 1.9 1.9 3.5-4" {...line} /></>,
  mastered: <path fillRule="evenodd" d="M8 .6 15.4 8 8 15.4.6 8zM8 5 5 8l3 3 3-3z" fill="currentColor" />,
  down: <path d="m4 6 4 4 4-4" {...line} />,
  close: <path d="m4 4 8 8m0-8-8 8" {...line} />,
  search: <path d="M10.5 10.5 14 14M12 7A5 5 0 1 1 2 7a5 5 0 0 1 10 0z" {...line} strokeWidth={1.5} />,
} satisfies Record<ModuleState, unknown> & Record<string, unknown>

/** Sempre decorativo: o nome acessível fica no texto ou no controle ao redor. */
export const Icon = ({ name, className }: { name: keyof typeof ICONS; className?: string }) => (
  <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" className={className}>{ICONS[name]}</svg>
)

export const Logo = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M1 4h16v4h-5l-1 3h3v3H4v-3h3L6 8H1z" fill="currentColor" /></svg>
)
