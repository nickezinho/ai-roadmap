import { redirect, type LoaderFunctionArgs } from 'react-router'

/** Câmera, aulas abertas e busca da última visita. Dura a sessão da página e some ao sair da conta. */
interface RoadmapSession {
  search: string
  camera: { path: string | null; viewport: { x: number; y: number; zoom: number } } | null
  expanded: string[]
  cursor: string | null
}
const empty = (): RoadmapSession => ({ search: '', camera: null, expanded: [], cursor: null })

export const roadmapSession = empty()
export const resetRoadmapSession = () => void Object.assign(roadmapSession, empty())

/** Voltar a `/roadmap` sem parâmetros recupera seleção e filtros da visita anterior. */
export function restoreRoadmap({ request }: LoaderFunctionArgs) {
  const { search } = new URL(request.url)
  if (search) roadmapSession.search = search
  else if (roadmapSession.search) return redirect(`/roadmap${roadmapSession.search}`)
  return null
}
