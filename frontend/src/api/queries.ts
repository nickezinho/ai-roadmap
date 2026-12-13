import { queryOptions, useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { resetRoadmapSession } from '@/pages/roadmap/session'
import { clearDrafts } from '@/lib/drafts'
import { api, ApiError, path } from './client'
import { ME, SESSION_EXPIRED } from './queryClient'
import type {
  Answer, CheckResult, Dashboard, LearningPath, Lesson, LessonCompletion, LessonStatus, ModuleDetail, Note, OnboardingInput,
  OnboardingResult, Preferences, Question, Quiz, QuizAttempt, Roadmap, Suggestion, User,
} from './types'

export const meQuery = queryOptions({
  queryKey: ME,
  queryFn: async ({ signal }): Promise<User | null> => {
    try {
      return await api.get<User>('/auth/me', signal)
    } catch (error) {
      if (error instanceof ApiError && error.code === 'unauthenticated') return null
      throw error
    }
  },
  staleTime: 5 * 60_000,
})
export const useMe = () => useQuery(meQuery)

/** Tudo o que depende de progresso fica velho quando o aluno avança. */
export const refreshProgress = (client: QueryClient) =>
  client.invalidateQueries({ predicate: ({ queryKey }) => ['roadmap', 'module', 'lesson', 'dashboard'].includes(String(queryKey[0])) })

function useSignIn<T>(url: string) {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: T) => api.post<User>(url, input),
    onSuccess: (user) => {
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== ME[0] })
      client.setQueryData(ME, user)
    },
  })
}
export const useLogin = () => useSignIn<{ email: string; password: string }>('/auth/login')
export const useRegister = () => useSignIn<{ email: string; password: string; display_name: string }>('/auth/register')

export function useLogout() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: () => api.post<void>('/auth/logout'),
    onSuccess: () => {
      clearDrafts()
      resetRoadmapSession()
      client.setQueryData(SESSION_EXPIRED, false)
      client.setQueryData(ME, null)
      client.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== ME[0] && queryKey[0] !== SESSION_EXPIRED[0] })
    },
  })
}

export const usePreferences = (enabled: boolean) =>
  useQuery({ queryKey: ['preferences'], queryFn: ({ signal }) => api.get<Preferences>('/preferences', signal), enabled, staleTime: Infinity })

export const useUpdatePreferences = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: Partial<Preferences>) => api.patch<Preferences>('/preferences', input),
    onSuccess: (saved) => client.setQueryData(['preferences'], saved),
  })
}

export const useOnboarding = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (input: OnboardingInput) => api.post<OnboardingResult>('/onboarding', input),
    onSuccess: () => {
      client.setQueryData<User | null>(ME, (me) => (me ? { ...me, onboarding_completed: true } : me))
      void client.invalidateQueries({ queryKey: ['preferences'] })
      void refreshProgress(client)
    },
  })
}
export const useDiagnostic = () =>
  useQuery({ queryKey: ['diagnostic'], queryFn: ({ signal }) => api.get<{ questions: Question[] }>('/diagnostic', signal), staleTime: Infinity })
export const useDiagnosticAttempt = () =>
  useMutation({ mutationFn: (answers: Record<string, Answer>) => api.post<{ suggested: Suggestion[] }>('/diagnostic/attempts', { answers }) })

export const useRoadmap = (learningPath: string | null = null, enabled = true) =>
  useQuery({
    queryKey: ['roadmap', learningPath],
    queryFn: ({ signal }) => api.get<Roadmap>(path.roadmap(learningPath), signal),
    enabled,
  })
export const usePaths = () =>
  useQuery({ queryKey: ['paths'], queryFn: ({ signal }) => api.get<{ items: LearningPath[] }>('/paths', signal), staleTime: 5 * 60_000 })
export const useModule = (slug: string | null) =>
  useQuery({ queryKey: ['module', slug], queryFn: ({ signal }) => api.get<ModuleDetail>(path.module(slug ?? ''), signal), enabled: slug !== null })
export const useLesson = (slug: string | undefined) =>
  useQuery({ queryKey: ['lesson', slug], queryFn: ({ signal }) => api.get<Lesson>(path.lesson(slug ?? ''), signal), enabled: slug !== undefined })
export const useDashboard = () => useQuery({ queryKey: ['dashboard'], queryFn: ({ signal }) => api.get<Dashboard>('/dashboard', signal) })

export const useStartLesson = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (slug: string) => api.post<{ status: LessonStatus }>(`${path.lesson(slug)}/start`),
    onSuccess: ({ status }, slug) => {
      client.setQueryData<Lesson>(['lesson', slug], (lesson) => lesson && { ...lesson, status })
      void client.invalidateQueries({ predicate: ({ queryKey }) => ['roadmap', 'module', 'dashboard'].includes(String(queryKey[0])) })
    },
  })
}
export const useCompleteLesson = () => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (slug: string) => api.post<LessonCompletion>(`${path.lesson(slug)}/complete`),
    onSuccess: (_, slug) => {
      client.setQueryData<Lesson>(['lesson', slug], (lesson) => lesson && {
        ...lesson,
        status: 'completed',
        lessons: lesson.lessons.map((l) => (l.slug === slug ? { ...l, completed: true } : l)),
      })
      void refreshProgress(client)
    },
  })
}

export const useQuiz = (slug: string) =>
  useQuery({ queryKey: ['quiz', slug], queryFn: ({ signal }) => api.get<Quiz>(path.quiz(slug), signal) })
export const useQuizAttempt = (slug: string) => {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (answers: Record<string, Answer>) => api.post<QuizAttempt>(`${path.quiz(slug)}/attempts`, { answers }),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['quiz', slug] })
      void refreshProgress(client)
    },
  })
}
export const useCheckQuestion = (slug: string) =>
  useMutation({ mutationFn: (answer: Answer) => api.post<CheckResult>(path.check(slug), { answer }) })

export const useNote = (lesson: string, enabled: boolean) =>
  useQuery({ queryKey: ['note', lesson], queryFn: ({ signal }) => api.get<Note>(path.note(lesson), signal), enabled, staleTime: Infinity })
export const useSaveNote = (lesson: string) => {
  const client = useQueryClient()
  return useMutation({
    // Rascunhos salvos em ordem: um PUT atrasado não pode sobrescrever o mais novo.
    scope: { id: `note-${lesson}` },
    mutationFn: async (body: string): Promise<Note> => {
      if (body !== '') return api.put<Note>(path.note(lesson), { body })
      await api.delete<void>(path.note(lesson))
      return { body: '', updated_at: null }
    },
    onSuccess: (note) => client.setQueryData(['note', lesson], note),
  })
}
