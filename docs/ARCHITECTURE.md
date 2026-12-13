# AI Forge: produto e arquitetura

## Produto

Plataforma interativa, em pt-BR, que leva do zero à Engenharia de IA de produção. O aluno
entende, implementa, visualiza, experimenta, avalia e implanta. Não é um LMS genérico,
uma lista de links, um checklist nem um chatbot. Funciona localmente, sem APIs de IA pagas.

Referências: trilhas do NeetCode, interatividade do Brilliant, árvore do roadmap.sh,
exercícios do Exercism, progressão do Duolingo, domínio de RPG, acabamento do Linear.

Telas: landing, autenticação, onboarding com diagnóstico opcional, dashboard, roadmap,
módulo, aula, laboratórios, desafios, projetos, biblioteca, portfólio, revisão, perfil.

## Decisões

| # | Decisão | Motivo |
|---|---|---|
| 1 | Monólito modular: FastAPI + PostgreSQL + SPA React | Simplicidade operacional |
| 2 | Currículo em YAML/Markdown versionado, importado por seed idempotente | Evolui sem release do frontend |
| 3 | Sessão opaca no servidor, cookie HttpOnly, SameSite=Lax; hash do token no banco | Revogável, sem token em JavaScript |
| 4 | Verificação de Origin em toda escrita | Defesa contra CSRF |
| 5 | Senhas com Argon2id | Padrão recomendado |
| 6 | Python do aluno roda só no navegador (Pyodide em Web Worker, com timeout) | O servidor nunca executa código do aluno |
| 7 | XP é um livro-razão com chave única de idempotência | Impede recompensa duplicada |
| 8 | Quizzes são corrigidos no servidor; gabarito só é enviado após a tentativa | Avaliação íntegra |
| 9 | Módulo bloqueado pode ser lido, mas não aceita progresso | Transparência sem furar pré-requisitos |

Resultados de desafios são calculados no cliente e, portanto, falsificáveis. São gravados
com evidência `browser_verified`, nunca como verificados pelo servidor.

## Estrutura e propriedade de arquivos

| Caminho | Dono |
|---|---|
| `docs/ARCHITECTURE.md`, `docs/CONTRACTS.md`, `docs/STATUS.md`, raiz | Orquestrador |
| `docs/design/` | Product Designer |
| `curriculum/`, `docs/curriculum/` | Curriculum Engineer |
| `backend/` | Backend Engineer |
| `frontend/` exceto `src/labs/` e `src/python/` | Frontend Engineer |
| `frontend/src/labs/`, `frontend/src/python/` | Interactive Lab Engineer |
| `e2e/`, `docs/qa/` | QA e Segurança |

Ninguém edita fora da própria área. Mudança de contrato é pedida ao orquestrador.

## Backend

`backend/app/`: `core` (config, banco, segurança, erros, logs) e domínios `auth`, `profile`,
`curriculum`, `progress`, `assessment`, `projects`, `gamification`, `review`. Cada domínio tem
`models`, `schemas`, `service` e `router`. Regras ficam em `service`.

### Modelo de dados

- Identidade: User, UserProfile, UserPreferences, Session.
- Currículo: CurriculumVersion, LearningPath, Module, ModulePrerequisite, Skill, Lesson,
  Resource, Laboratory, Challenge, ChallengeTestCase, Quiz, Question, Project,
  ProjectMilestone, Flashcard, Achievement.
- Usuário: UserLessonProgress, UserModuleProgress, UserChallengeProgress,
  UserProjectProgress, QuizAttempt, ProjectSubmission, UserAchievement,
  ExperienceTransaction, StudySession, ReviewSchedule, UserNote.

Regras: entidades do currículo têm `slug` único e estável; itens removidos do seed são
arquivados, não apagados, para preservar o progresso. Tabelas do usuário têm `user_id` com
ON DELETE CASCADE e unicidade `(user_id, entidade)`. `ExperienceTransaction` tem unicidade em
`(user_id, source_type, source_id)`. O seed recusa ciclos de pré-requisitos. Datas em UTC;
a sequência de estudo usa o fuso do perfil. Toda consulta pessoal filtra por `user_id`;
recurso de outro usuário responde 404.

## Progressão

- `locked`: algum pré-requisito não concluído.
- `available`: pré-requisitos concluídos, ou teste de nivelamento do módulo aprovado.
- `in_progress`: alguma atividade registrada.
- `completed`: aulas obrigatórias concluídas e quiz do módulo com 70% ou mais.
- `mastered`: concluído, avaliação de domínio com 85% ou mais, desafios obrigatórios
  aprovados e projeto entregue com rubrica preenchida.

Ver conteúdo nunca gera domínio. O onboarding sugere um ponto de partida, sem marcar nada
como dominado.

Tipos de evidência: `content_viewed`, `server_graded`, `browser_verified`, `self_assessed`.

XP: aula 20, quiz aprovado 40, desafio 30/50/80 por dificuldade, projeto 200, domínio 150.
Nível `n` exige `50 * n * (n - 1)` de XP acumulado.

Revisão espaçada: SM-2, notas 0 a 5.

## Frontend

React, TypeScript, Vite, Tailwind, shadcn/ui, React Flow, Motion, Recharts, KaTeX, Monaco,
Pyodide, TanStack Query. Markdown é renderizado sem HTML bruto e com sanitização.

Contrato de laboratório (`src/labs/`): cada um tem `model.ts` (cálculo puro, determinístico,
semente explícita, testado), `Lab.tsx` e registro em `registry.ts` por slug, com carregamento
sob demanda. Simulações se identificam como simulações educacionais; número inventado nunca é
apresentado como benchmark.

## Operação local

Portas: API 8000, web 5173, PostgreSQL 5433. Docker Compose é entregue como caminho de
instalação. Nada é implantado nem enviado a repositório remoto sem autorização.
