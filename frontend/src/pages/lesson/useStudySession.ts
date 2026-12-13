import { useEffect } from 'react'
import { api } from '@/api/client'
import type { StudySession } from '@/api/types'

const TICK = 15_000
/** Intervalo maior que isto é computador suspenso, não estudo. */
const MAX_GAP = 2 * TICK
const INTERACTIONS = ['pointerdown', 'keydown', 'wheel'] as const

/**
 * Envia o tempo visível da aula (CONTRACTS.md 2.8). Falhas são silenciosas: medir tempo não pode atrapalhar a leitura.
 * Sessão encerrada pelo servidor só é substituída quando o aluno volta a interagir com esta aba.
 */
export function useStudySession(lesson: string | undefined): void {
  useEffect(() => {
    if (!lesson) return
    let id: StudySession['id'] | null = null
    let opening = false
    let disposed = false
    let visibleMs = 0
    let sent = 0
    let last = performance.now()

    const open = async () => {
      if (opening || id !== null || disposed) return
      opening = true
      try {
        const session = await api.post<{ id: StudySession['id'] }>('/study-sessions', { target_type: 'lesson', target_slug: lesson })
        visibleMs = 0
        sent = 0
        last = performance.now()
        id = session.id
      } catch {
        // Nova tentativa na próxima interação.
      } finally {
        opening = false
      }
    }
    const count = (visible: boolean) => {
      const now = performance.now()
      if (visible && id !== null) visibleMs += Math.min(now - last, MAX_GAP)
      last = now
    }
    const send = async (keepalive = false) => {
      const minutes = Math.floor(visibleMs / 60_000)
      if (id === null || minutes <= sent) return
      const session = id
      const before = sent
      sent = minutes
      try {
        const result = await api.patch<StudySession>(`/study-sessions/${encodeURIComponent(session)}`, { minutes }, keepalive)
        if (!result.active && id === session) id = null
      } catch {
        if (id === session) sent = before
      }
    }
    const onTick = () => {
      count(document.visibilityState === 'visible')
      void send()
    }
    const onVisibility = () => {
      const hidden = document.visibilityState === 'hidden'
      // Ao esconder, conta o trecho que acabou; ao voltar, descarta o tempo escondido.
      count(hidden)
      if (hidden) void send(true)
    }
    const onInteraction = () => void open()

    if (document.visibilityState === 'visible') void open()
    const timer = setInterval(onTick, TICK)
    document.addEventListener('visibilitychange', onVisibility)
    INTERACTIONS.forEach((e) => window.addEventListener(e, onInteraction, { passive: true }))
    return () => {
      count(document.visibilityState === 'visible')
      void send(true)
      disposed = true
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
      INTERACTIONS.forEach((e) => window.removeEventListener(e, onInteraction))
    }
  }, [lesson])
}
