import type { RouteObject } from 'react-router'
import { AppLayout } from './AppLayout'
import { GuestOnly, RequireAuth } from './auth'
import { restoreRoadmap } from '@/pages/roadmap/session'
import { PublicLayout, PublicNotFound, RootLayout, RouteCrash } from './layouts'

/** Só existem rotas de telas prontas. As demais entram aqui e em `NAV` quando forem construídas. */
export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <RouteCrash />,
    hydrateFallbackElement: <></>,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: '/', lazy: async () => ({ Component: (await import('@/pages/Landing')).Landing }) },
          {
            element: <GuestOnly />,
            children: [
              { path: '/entrar', lazy: async () => ({ Component: (await import('@/pages/Auth')).Login }) },
              { path: '/criar-conta', lazy: async () => ({ Component: (await import('@/pages/Auth')).Register }) },
            ],
          },
          {
            element: <RequireAuth />,
            children: [{ path: '/comecar', lazy: async () => ({ Component: (await import('@/pages/Onboarding')).Onboarding }) }],
          },
          { path: '*', element: <PublicNotFound /> },
        ],
      },
      {
        element: <RequireAuth />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: '/painel', lazy: async () => ({ Component: (await import('@/pages/dashboard/DashboardPage')).DashboardPage }) },
              { path: '/roadmap', lazy: async () => ({ Component: (await import('@/pages/roadmap/RoadmapPage')).RoadmapPage }), loader: restoreRoadmap },
              { path: '/modulos/:slug', lazy: async () => ({ Component: (await import('@/pages/ModulePage')).ModulePage }) },
              { path: '/aulas/:slug', lazy: async () => ({ Component: (await import('@/pages/lesson/LessonPage')).LessonPage }) },
              { path: '/quizzes/:slug', lazy: async () => ({ Component: (await import('@/pages/QuizPage')).QuizPage }) },
            ],
          },
        ],
      },
    ],
  },
]
