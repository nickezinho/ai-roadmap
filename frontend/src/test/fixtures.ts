/** Dados só de teste. Nada fora de `src/test` e dos arquivos `.test` importa este arquivo. */
import type { Dashboard, Lesson, ModuleDetail, Preferences, Question, Quiz, Roadmap, RoadmapNode, User } from '@/api/types'

export const user: User = { id: 1, email: 'ana@exemplo.com', display_name: 'Ana', onboarding_completed: true }
export const preferences: Preferences = { theme: 'dark', motion: 'system', resource_language: 'both', weekly_minutes: 300 }

const node = (n: Partial<RoadmapNode> & Pick<RoadmapNode, 'slug' | 'number' | 'title'>): RoadmapNode => ({
  category: 'foundations', content_status: 'complete', state: 'locked', progress: 0, estimated_hours: 10, unlocked_by: null, lessons: [], ...n,
})
export const roadmap: Roadmap = {
  nodes: [
    node({ slug: 'base', number: 1, title: 'Programação', state: 'completed', progress: 1, unlocked_by: 'prerequisites', lessons: [{ slug: 'variaveis', title: 'Variáveis', completed: true }] }),
    node({ slug: 'matematica', number: 2, title: 'Matemática', state: 'in_progress', progress: 0.29, unlocked_by: 'prerequisites', lessons: [{ slug: 'vetores', title: 'Vetores', completed: true }, { slug: 'derivadas', title: 'Derivadas', completed: false }] }),
    node({ slug: 'dados', number: 3, title: 'Dados e SQL', category: 'data', state: 'available', unlocked_by: 'placement', content_status: 'partial', lessons: [{ slug: 'consultas', title: 'Consultas', completed: false }] }),
    node({ slug: 'ml', number: 4, title: 'Aprendizado de Máquina', category: 'ml', lessons: [{ slug: 'regressao', title: 'Regressão', completed: false }] }),
    node({ slug: 'agentes', number: 5, title: 'Agentes', category: 'systems', content_status: 'outline' }),
  ],
  edges: [
    { source: 'base', target: 'matematica' }, { source: 'base', target: 'dados' }, { source: 'matematica', target: 'ml' },
    { source: 'dados', target: 'ml' }, { source: 'ml', target: 'agentes' }, { source: 'base', target: 'agentes' },
  ],
  recommended: ['matematica'],
}

export const moduleDetail = (slug: string, patch: Partial<ModuleDetail> = {}): ModuleDetail => {
  const base = roadmap.nodes.find((n) => n.slug === slug)!
  return {
    ...base,
    summary: 'Resumo do módulo.', objectives: ['Explicar a ideia'], skills: [{ slug: 'calculo', title: 'Cálculo' }], outline: [],
    prerequisites: roadmap.edges.filter((e) => e.target === slug).map((e) => {
      const n = roadmap.nodes.find((x) => x.slug === e.source)!
      return { slug: n.slug, title: n.title, state: n.state, met: n.state === 'completed' }
    }),
    labs: ['vetores'],
    lessons: base.lessons.map((l, i) => ({ ...l, order: i + 1, required: true, estimated_minutes: 45 })),
    challenges: [{ slug: 'desafio', title: 'Descida com parada', difficulty: 'medium', required: true, passed: false }],
    resources: [], project: { slug: 'projeto', title: 'Projeto final', status: 'not_started' },
    quizzes: { module: { slug: 'quiz-modulo', best_score: null, passed: false }, mastery: null, placement: { slug: 'nivelamento', best_score: null, passed: false } },
    requirements: {
      completion: [{ code: 'lessons', label: 'Aulas obrigatórias', met: false, current: 1, target: 2, evidence: 'content_viewed' }],
      mastery: [{ code: 'mastery', label: 'Avaliação de domínio', met: false, current: null, target: 85, evidence: 'server_graded' }],
    },
    ...patch,
  }
}

export const single: Question = { slug: 'q-taxa', type: 'single', prompt: 'O que faz uma taxa **alta**?', options: [{ id: 'a', text: 'Converge' }, { id: 'b', text: 'Diverge com `lr`' }] }
export const multiple: Question = { slug: 'q-multi', type: 'multiple', prompt: 'Quais são pares?', options: [{ id: 'a', text: 'Dois' }, { id: 'b', text: 'Três' }, { id: 'c', text: 'Quatro' }] }
export const numeric: Question = { slug: 'q-num', type: 'numeric', prompt: 'Quanto é $1/2$?', options: [] }

export const lesson = (patch: Partial<Lesson> = {}): Lesson => ({
  slug: 'derivadas', title: 'Derivadas', objective: 'Calcular derivadas simples.', order: 2, estimated_minutes: 75, required: true,
  body_markdown: [
    '## Intuição', '', 'A inclinação $\\eta$ no ponto.', '', '::lab{slug="vetores"}', '', '## Uso de `f(x)`', '', '```python', '## não é título', 'x = 1', '```', '',
    '::check{question="q-taxa"}', '', '## Intuição', '', 'De novo.',
  ].join('\n'),
  skills: [], labs: ['vetores'], module: { slug: 'matematica', number: 2, title: 'Matemática', state: 'in_progress' }, status: 'in_progress',
  can_progress: true, missing_prerequisites: [], lessons: [{ slug: 'vetores', title: 'Vetores', completed: true }, { slug: 'derivadas', title: 'Derivadas', completed: false }],
  previous: { slug: 'vetores', title: 'Vetores' }, next: { slug: 'gradiente', title: 'Gradiente' },
  resources: [{ slug: 'r', title: 'Guia', provider: 'Fonte', url: 'https://exemplo.org/guia', type: 'docs', language: 'en', access: 'free', estimated_minutes: 30, sections: 'Capítulo 2', why: 'Traz figuras' }],
  challenges: [{ slug: 'desafio', title: 'Descida com parada', difficulty: 'medium', required: true, passed: false }],
  quiz: { slug: 'quiz-derivadas', title: 'Quiz de derivadas', best_score: null, passed: false }, questions: [single], ...patch,
})

export const quiz = (patch: Partial<Quiz> = {}): Quiz => ({
  slug: 'quiz-derivadas', kind: 'lesson', title: 'Quiz de derivadas', pass_score: 70, module: { slug: 'matematica', title: 'Matemática' },
  lesson: { slug: 'derivadas', title: 'Derivadas' }, best_score: null, passed: false,
  questions: [{ ...single, skill: 'calculo' }, { ...multiple, skill: 'calculo' }, { ...numeric, skill: 'calculo' }], ...patch,
})

const days = (minutes: (i: number) => number) =>
  Array.from({ length: 28 }, (_, i) => ({ date: new Date(Date.UTC(2026, 10, 16 + i)).toISOString().slice(0, 10), minutes: minutes(i) }))
export const newDashboard: Dashboard = {
  continue: null, recommendations: [], review: { due: 0, weak_skills: [] }, progress: { overall: 0, by_category: [{ category: 'data', progress: 0 }, { category: 'foundations', progress: 0 }] },
  xp: { total: 0, level: 1, level_floor: 0, next_level_at: 100 }, streak: { current: 0, longest: 0, studied_today: false },
  weekly_goal: { target_minutes: 300, minutes: 0 }, activity: [], daily_minutes: days(() => 0), recent_skills: [], completed_projects: 0, achievements: [],
}
export const fullDashboard: Dashboard = {
  ...newDashboard,
  continue: { module: 'matematica', lesson: 'derivadas', title: 'Derivadas', started: true },
  recommendations: [{ type: 'lesson', slug: 'consultas', title: 'Consultas', reason: 'Módulo liberado' }, { type: 'challenge', slug: 'desafio', title: 'Descida com parada', reason: 'Desafio pendente' }],
  review: { due: 3, weak_skills: [{ slug: 's1', title: 'Matrizes', accuracy: 0.6 }, { slug: 's2', title: 'Limites', accuracy: 0.489 }] },
  progress: { overall: 0.329, by_category: [{ category: 'data', progress: 0 }, { category: 'foundations', progress: 0.58 }] },
  xp: { total: 420, level: 4, level_floor: 600, next_level_at: 1000 }, streak: { current: 4, longest: 9, studied_today: false },
  weekly_goal: { target_minutes: 300, minutes: 120 },
  activity: [{ at: '2026-12-12T15:00:00Z', type: 'lesson', slug: 'vetores', title: 'Vetores', evidence: 'content_viewed' }, { at: '2026-12-11T15:00:00Z', type: 'challenge', slug: 'desafio', title: 'Soma de listas', evidence: 'browser_verified' }],
  daily_minutes: days((i) => (i === 26 ? 45 : i === 20 ? 75 : 0)), recent_skills: [{ slug: 's3', title: 'Produto escalar', at: '2026-12-10T12:00:00Z' }],
  completed_projects: 1, achievements: [{ slug: 'c', title: 'Primeiro módulo', at: '2026-12-09T12:00:00Z' }],
}
