import type { ModuleDetail, ModuleState, RoadmapNode } from '@/api/types'
import { joinList } from '@/lib/format'

export interface Action { to: string; label: string }
export interface ModuleActions { primary: Action | null; secondary: Action | null }

type ModuleBase = Pick<RoadmapNode, 'slug' | 'state' | 'content_status' | 'unlocked_by'> & { lessons: { slug: string; title: string; completed: boolean }[] }
type Quizzes = ModuleDetail['quizzes']

const lesson = (slug: string) => `/aulas/${slug}`
const quiz = (slug: string) => `/quizzes/${slug}`

/** Próxima ação do módulo (SKILL_TREE.md, seção 9). `quizzes` só existe depois de `GET /modules/{slug}`. */
export function moduleActions(module: ModuleBase, quizzes?: Quizzes): ModuleActions {
  const first = module.lessons[0]
  const pending = module.lessons.find((l) => !l.completed)
  const read = first ? { to: lesson(first.slug), label: module.state === 'locked' ? 'Ler conteúdo' : 'Rever conteúdo' } : null
  if (module.content_status === 'outline') return { primary: null, secondary: null }
  switch (module.state) {
    case 'locked':
      return { primary: read, secondary: quizzes?.placement ? { to: quiz(quizzes.placement.slug), label: 'Fazer teste de nivelamento' } : null }
    case 'available':
      return { primary: first ? { to: lesson(first.slug), label: 'Começar módulo' } : null, secondary: null }
    case 'in_progress':
      if (pending) return { primary: { to: lesson(pending.slug), label: `Continuar: ${pending.title}` }, secondary: null }
      return { primary: quizzes?.module && !quizzes.module.passed ? { to: quiz(quizzes.module.slug), label: 'Fazer quiz do módulo' } : null, secondary: read }
    case 'completed':
      return { primary: quizzes?.mastery && !quizzes.mastery.passed ? { to: quiz(quizzes.mastery.slug), label: 'Fazer avaliação de domínio' } : null, secondary: read }
    case 'mastered':
      return { primary: null, secondary: read }
  }
}

export const isDone = (state: ModuleState) => state === 'completed' || state === 'mastered'

export function stateSentence(module: ModuleBase, missing: string[]): string {
  const done = module.lessons.filter((l) => l.completed).length
  switch (module.state) {
    case 'locked':
      return `${missing.length ? `Falta concluir ${joinList(missing)}.` : 'Faltam pré-requisitos.'} Você pode ler o conteúdo, mas o progresso só conta após o desbloqueio.`
    case 'available':
      return module.unlocked_by === 'placement' ? 'Liberado pelo teste de nivelamento.' : 'Pré-requisitos concluídos. Você pode começar.'
    case 'in_progress': return `${done} de ${module.lessons.length} aulas concluídas.`
    case 'completed': return 'Aulas obrigatórias e quiz concluídos. O domínio ainda está em aberto.'
    case 'mastered': return 'Avaliação de domínio, desafios e projeto concluídos.'
  }
}
export const OUTLINE_NOTE = 'Este módulo é um esboço. Os tópicos estão definidos, e as aulas ainda não foram escritas.'
