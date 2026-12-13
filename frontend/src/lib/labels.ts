import type { Category, ContentStatus, Difficulty, EvidenceType, ModuleState } from '@/api/types'

export const STATES: Record<ModuleState, string> = {
  locked: 'Bloqueado', available: 'Disponível', in_progress: 'Em andamento', completed: 'Concluído', mastered: 'Dominado',
}
export const CATEGORIES: Record<Category, { name: string; code: string }> = {
  foundations: { name: 'Fundamentos', code: 'FUN' },
  data: { name: 'Dados', code: 'DAD' },
  ml: { name: 'Machine learning', code: 'ML' },
  'deep-learning': { name: 'Deep learning', code: 'DL' },
  language: { name: 'Linguagem', code: 'LIN' },
  systems: { name: 'Sistemas', code: 'SIS' },
  production: { name: 'Produção', code: 'PRD' },
  specialization: { name: 'Especialização', code: 'ESP' },
}
export const EVIDENCE: Record<EvidenceType, { label: string; help: string }> = {
  content_viewed: { label: 'Conteúdo lido', help: 'Você marcou a aula como concluída.' },
  server_graded: { label: 'Corrigido no servidor', help: 'O servidor corrigiu suas respostas.' },
  browser_verified: { label: 'Testado no navegador', help: 'Os testes rodaram no seu navegador, sem conferência do servidor.' },
  self_assessed: { label: 'Autoavaliado', help: 'Você preencheu a rubrica.' },
}
export const CONTENT_STATUS: Record<ContentStatus, string | null> = { complete: null, partial: 'Parcial', outline: 'Esboço' }
export const DIFFICULTY: Record<Difficulty, string> = { easy: 'Fácil', medium: 'Médio', hard: 'Difícil' }
export const RESOURCE_TYPE: Record<string, string> = {
  course: 'Curso', video: 'Vídeo', article: 'Artigo', docs: 'Documentação', book: 'Livro', paper: 'Artigo científico',
}
export const LANGUAGE = { pt: 'Português', en: 'Inglês' } as const
export const ACCESS = { free: 'Gratuito', freemium: 'Parte gratuita', paid: 'Pago' } as const
