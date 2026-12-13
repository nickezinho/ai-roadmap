/**
 * Tipos da API, escritos à mão a partir de docs/CONTRACTS.md v1.3.
 * Quando o backend publicar o OpenAPI, ele passa a ser a fonte destes tipos.
 */

export type ModuleState = 'locked' | 'available' | 'in_progress' | 'completed' | 'mastered'
export type Category =
  | 'foundations' | 'data' | 'ml' | 'deep-learning' | 'language' | 'systems' | 'production' | 'specialization'
export type ContentStatus = 'complete' | 'partial' | 'outline'
export type EvidenceType = 'content_viewed' | 'server_graded' | 'browser_verified' | 'self_assessed'
export type Difficulty = 'easy' | 'medium' | 'hard'

export interface Ref { slug: string; title: string }

export interface User {
  id: string | number
  email: string
  display_name: string
  onboarding_completed: boolean
}

export interface Preferences {
  theme: 'dark' | 'light' | 'system'
  motion: 'system' | 'reduced'
  resource_language: ResourceLanguage
  weekly_minutes: number
}

export type Level = 'none' | 'basic' | 'intermediate' | 'advanced'
export type Goal = 'understand' | 'career' | 'build' | 'research'
export type ResourceLanguage = 'pt' | 'en' | 'both'

export interface OnboardingInput {
  programming_experience: Level
  ai_experience: Level
  math_proficiency: Level
  goals: Goal[]
  weekly_minutes: number
  resource_language: ResourceLanguage
}
export interface Suggestion { module: string; reason: string }
export interface OnboardingResult { suggested: Suggestion[]; diagnostic_recommended: boolean }

export interface RoadmapNode {
  slug: string
  number: number
  title: string
  category: Category
  content_status: ContentStatus
  state: ModuleState
  /** 0 a 1. */
  progress: number
  estimated_hours: number
  unlocked_by: 'prerequisites' | 'placement' | null
  lessons: (Ref & { completed: boolean })[]
}
export interface Roadmap {
  nodes: RoadmapNode[]
  edges: { source: string; target: string }[]
  recommended: string[]
}
export interface LearningPath { slug: string; title: string; description: string; modules: string[] }

export interface Requirement {
  code: string
  label: string
  met: boolean
  current: number | null
  target: number | null
  evidence: EvidenceType | null
}
export interface QuizSummary { slug: string; best_score: number | null; passed: boolean }
export interface ChallengeSummary extends Ref { difficulty: Difficulty; required: boolean; passed: boolean }

export interface ModuleDetail extends Omit<RoadmapNode, 'lessons'> {
  summary: string
  objectives: string[]
  skills: Ref[]
  outline: { topic: string; planned_lesson_slug: string }[]
  prerequisites: (Ref & { state: ModuleState; met: boolean })[]
  labs: string[]
  lessons: (Ref & { order: number; required: boolean; estimated_minutes: number; completed: boolean })[]
  challenges: ChallengeSummary[]
  resources: string[]
  project: (Ref & { status: string }) | null
  quizzes: { module: QuizSummary | null; mastery: QuizSummary | null; placement: QuizSummary | null }
  requirements: { completion: Requirement[]; mastery: Requirement[] }
}

export type QuestionType = 'single' | 'multiple' | 'numeric'
export interface Question {
  slug: string
  type: QuestionType
  prompt: string
  options: { id: string; text: string }[]
}
/** Ids das alternativas (`single`, `multiple`) ou número (`numeric`). */
export type Answer = string[] | number
/** O gabarito numérico pode vir como número ou no formato do seed. */
export type AnswerKey = Answer | { value: number; tolerance?: number }
export interface CheckResult { correct: boolean; answer: AnswerKey; explanation: string }

export interface LessonResource extends Ref {
  provider: string
  url: string
  type: string
  language: 'pt' | 'en'
  access: 'free' | 'freemium' | 'paid'
  estimated_minutes: number | null
  sections: string
  why: string
}
export type LessonStatus = 'not_started' | 'in_progress' | 'completed'
export interface Lesson extends Ref {
  objective: string
  order: number
  estimated_minutes: number
  required: boolean
  body_markdown: string
  skills: Ref[]
  labs: string[]
  module: Ref & { number: number; state: ModuleState }
  status: LessonStatus
  can_progress: boolean
  missing_prerequisites: Ref[]
  lessons: (Ref & { completed: boolean })[]
  previous: Ref | null
  next: Ref | null
  resources: LessonResource[]
  challenges: ChallengeSummary[]
  quiz: (Ref & { best_score: number | null; passed: boolean }) | null
  questions: Question[]
}
export interface LessonCompletion { completed: boolean; xp_awarded: number; next: Ref | null }

export interface Quiz extends Ref {
  kind: 'lesson' | 'module' | 'mastery' | 'placement'
  pass_score: number
  module: Ref
  lesson: Ref | null
  best_score: number | null
  passed: boolean
  questions: (Question & { skill: string })[]
}
export interface QuizAttempt {
  id: string | number
  score: number
  passed: boolean
  xp_awarded: number
  results: (CheckResult & { question: string })[]
}

export interface Note { body: string; updated_at: string | null }
export interface StudySession { id: string | number; minutes: number; active: boolean }

export interface Dashboard {
  continue: { module: string; lesson: string; title: string; started: boolean } | null
  recommendations: { type: string; slug: string; title: string; reason: string }[]
  review: { due: number; weak_skills: (Ref & { accuracy: number })[] }
  progress: { overall: number; by_category: { category: Category; progress: number }[] }
  xp: { total: number; level: number; level_floor: number; next_level_at: number }
  streak: { current: number; longest: number; studied_today: boolean }
  weekly_goal: { target_minutes: number; minutes: number }
  activity: { at: string; type: string; slug: string; title: string; evidence: EvidenceType }[]
  daily_minutes: { date: string; minutes: number }[]
  recent_skills: (Ref & { at: string })[]
  completed_projects: number
  achievements: (Ref & { at: string })[]
}
