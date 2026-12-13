# Contratos compartilhados (v1.5)

Mudanças passam pelo orquestrador.

## 1. Seed do currículo

```
curriculum/
  curriculum.yaml
  resources.yaml
  achievements.yaml
  modules/01-fundamentos-programacao/
    module.yaml
    lessons/01-slug.md
    quizzes.yaml
    challenges.yaml
    project.yaml
    flashcards.yaml
```

Slugs: kebab-case ASCII, únicos por tipo, imutáveis. Texto em pt-BR.

### curriculum.yaml
```yaml
version: "1.0.0"
paths: [{slug, title, description, modules: [module-slug]}]
```

### module.yaml
```yaml
slug: fundamentos-programacao
number: 1
title: Fundamentos de Programação
category: foundations   # foundations|data|ml|deep-learning|language|systems|production|specialization
content_status: complete  # complete|partial|outline
summary: ...
objectives: [...]
estimated_hours: 40
prerequisites: [module-slug]
skills: [{slug, title}]
labs: [lab-slug]
outline: [{topic, planned_lesson_slug}]   # tópicos ainda sem aula
```
Só use `complete` quando todos os tópicos tiverem aula completa, quiz, desafios e projeto.

### Aula (Markdown com frontmatter)
```yaml
slug: ...
title: ...
order: 1
objective: ...
estimated_minutes: 45
required: true
skills: [skill-slug]
labs: [lab-slug]
challenges: [challenge-slug]
resources: [{slug, sections: "o que estudar, específico", why: "..."}]
```
Seções obrigatórias, com `##`: Intuição, Explicação técnica, Exemplos práticos,
Erros comuns, Resumo. Matemática em `$...$` e `$$...$$`. Sem HTML bruto.
Laboratório embutido: linha isolada `::lab{slug="lab-slug"}`.
Pergunta embutida: linha isolada `::check{question="question-slug"}`.

### quizzes.yaml
```yaml
quizzes:
  - slug: ...
    kind: lesson      # lesson|module|mastery|placement
    lesson: lesson-slug   # somente kind=lesson
    title: ...
    pass_score: 70
    questions:
      - slug: ...
        type: single    # single|multiple|numeric
        prompt: ...
        options: [{id: a, text: ...}]
        answer: [a]     # numeric: {value: 1.5, tolerance: 0.01}
        explanation: ...
        skill: skill-slug
```

### challenges.yaml
```yaml
challenges:
  - slug: ...
    title: ...
    difficulty: easy    # easy|medium|hard
    runtime: pyodide    # pyodide|local
    packages: []        # por exemplo numpy
    required: true
    statement: ...
    constraints: [...]
    examples: [{input, output, explanation}]
    starter_code: |
    entrypoint: nome_da_funcao
    tests: [{name, args: [...], expected: ..., tolerance: null, hidden: false}]
    hints: [...]
    reference_solution: |
    solution_explanation: ...
```
A solução de referência deve passar em todos os testes.

### project.yaml
```yaml
slug, title, description, motivation, requirements: [], architecture: ...,
milestones: [{slug, title, description}], constraints: [], deliverables: [],
testing: [], metrics: [], rubric: [{criterion, weight, levels: [{score, description}]}],
extensions: [], estimated_hours
```
Os pesos da rubrica somam 100.

### resources.yaml
```yaml
resources:
  - slug, title, provider, url, type  # course|video|article|docs|book|paper
    language: en     # pt|en
    access: free     # free|freemium|paid
    difficulty: beginner   # beginner|intermediate|advanced
    topics: [], estimated_minutes, description
    verified_at: "AAAA-MM-DD"
```
Só entram URLs abertas e conferidas. Recurso pago indica `free_alternative: slug`.

### flashcards.yaml
`flashcards: [{slug, skill, front, back}]`

### achievements.yaml
`achievements: [{slug, title, description, rule: {type, target, count}}]`
Tipos: module_completed, module_mastered, project_submitted, streak_days, challenges_passed.

## 2. API

Prefixo `/api/v1`, JSON, snake_case, datas ISO 8601 UTC. Sessão por cookie `aiforge_session`.
Erro: `{"error": {"code": "...", "message": "...", "fields": {}}}`.
Códigos: validation_error 422, unauthenticated 401, forbidden 403, not_found 404,
conflict 409, prerequisites_not_met 409, rate_limited 429.

| Método e rota | Uso |
|---|---|
| POST /auth/register, /auth/login, /auth/logout; GET /auth/me | Conta e sessão |
| GET, PATCH /profile; GET, PATCH /preferences; DELETE /account | Perfil |
| POST /onboarding | Salva respostas e devolve sugestões |
| GET /diagnostic; POST /diagnostic/attempts | Diagnóstico opcional |
| GET /dashboard | Métricas reais |
| GET /roadmap?path={slug} | Módulos, arestas, estado e progresso |
| GET /paths | `{items: [{slug, title, description, modules: [slug]}]}` |
| GET /modules/{slug} | Detalhe e requisitos |
| GET /lessons/{slug}; POST /lessons/{slug}/start, /complete | Aula |
| GET /quizzes/{slug}; POST /quizzes/{slug}/attempts | Quiz |
| POST /questions/{slug}/check | Pergunta `::check` da aula; ver 2.1 |
| GET /challenges; GET /challenges/{slug} | Desafios |
| POST /challenges/{slug}/attempts | `{code, results: [{name, passed}]}` |
| GET /challenges/{slug}/solution | 403 antes da primeira tentativa |
| GET /projects; GET /projects/{slug}; PATCH /projects/{slug}/progress | Projeto e marcos |
| POST /projects/{slug}/submissions | Repositório, rubrica, reflexão, benchmarks |
| GET /resources | Filtros: topic, difficulty, language, type, access, max_minutes, q |
| GET /portfolio; GET /achievements; GET /xp | Portfólio e gamificação |
| GET /review/queue; POST /review/{flashcard_slug} | `{grade: 0..5}` |
| GET, PUT, DELETE /notes/{target_type}/{target_slug} | Notas |
| POST /study-sessions; PATCH /study-sessions/{id} | Tempo de estudo |
| GET /health | Saúde |

Coleções paginadas: `{items, total, limit, offset}`.

Roadmap:
```json
{"nodes": [{"slug": "", "number": 1, "title": "", "category": "foundations",
  "content_status": "complete", "state": "available", "progress": 0.0,
  "estimated_hours": 40, "lessons": [{"slug": "", "title": "", "completed": false}]}],
 "edges": [{"source": "", "target": ""}], "recommended": ["module-slug"]}
```

`progress` vai sempre de 0 a 1, em toda a API. Cada nó também traz
`unlocked_by`: `prerequisites`, `placement` ou `null` (bloqueado). Sem `path`, vem tudo.

### 2.1 Perguntas `::check`

`POST /questions/{slug}/check` recebe `{answer}` e devolve `{correct, answer, explanation}`.
Só aceita perguntas de quiz `kind: lesson`; para as demais responde 403, sem revelar gabarito.
É prática: não gera XP, não conta como tentativa e não altera domínio.
Formato de `answer`, igual nas tentativas: lista de ids (`single`, `multiple`) ou número.
Tentativa de quiz: `{answers: {question-slug: answer}}` devolve
`{id, score, passed, xp_awarded, results: [{question, correct, answer, explanation}]}`,
com `score` de 0 a 100, na mesma escala de `pass_score`.

### 2.2 GET /modules/{slug}

Inclui os campos do nó do roadmap e: `summary`, `objectives`, `skills`, `outline`,
`prerequisites: [{slug, title, state, met}]`, `labs: [slug]`,
`lessons: [{slug, title, order, required, estimated_minutes, completed}]`,
`challenges: [{slug, title, difficulty, required, passed}]`, `resources: [slug]`,
`project: {slug, title, status} | null`,
`quizzes: {module, mastery, placement}`, cada um `{slug, best_score, passed} | null`,
`requirements: {completion: [...], mastery: [...]}`, itens
`{code, label, met, current, target, evidence}`.

### 2.3 GET /dashboard

```json
{"continue": {"module": "slug", "lesson": "slug", "title": "", "started": true},
 "recommendations": [{"type": "lesson", "slug": "", "title": "", "reason": ""}],
 "review": {"due": 0, "weak_skills": [{"slug": "", "title": "", "accuracy": 0.0}]},
 "progress": {"overall": 0.0, "by_category": [{"category": "", "progress": 0.0}]},
 "xp": {"total": 0, "level": 1, "level_floor": 0, "next_level_at": 100},
 "streak": {"current": 0, "longest": 0, "studied_today": false},
 "weekly_goal": {"target_minutes": 300, "minutes": 0},
 "activity": [{"at": "", "type": "", "slug": "", "title": "", "evidence": "server_graded"}],
 "daily_minutes": [{"date": "", "minutes": 0}],
 "recent_skills": [{"slug": "", "title": "", "at": ""}],
 "completed_projects": 0, "achievements": [{"slug": "", "title": "", "at": ""}]}
```
`daily_minutes` traz sempre os últimos 28 dias, do mais antigo para hoje, no fuso do perfil,
com zero nos dias sem estudo. `activity` traz os 10 itens mais recentes; `recent_skills`, 5.
`continue` é `null` sem próxima aula. Conta nova recebe zeros e listas vazias.

### 2.4 Onboarding e preferências

`POST /onboarding`: `programming_experience`, `ai_experience`, `math_proficiency`
(`none|basic|intermediate|advanced`), `goals: [understand|career|build|research]`,
`weekly_minutes`, `resource_language` (`pt|en|both`). Devolve
`{suggested: [{module, reason}], diagnostic_recommended}`. Não altera progresso.

`/preferences`: `theme` (`dark|light|system`, padrão `dark`), `motion` (`system|reduced`),
`resource_language`, `weekly_minutes`. `/profile`: `display_name`, `timezone`.

### 2.5 Autenticação

`POST /auth/register`: `{email, password, display_name}`, 201. `POST /auth/login`: `{email, password}`.
Ambos e `GET /auth/me` devolvem `{id, email, display_name, onboarding_completed}`.
`POST /auth/logout`: 204. Senha de 10 a 128 caracteres, sem regra de composição.
E-mail comparado sem diferenciar maiúsculas. Login inválido responde sempre o mesmo 401,
sem dizer se o e-mail existe. Cadastro e login têm limite de tentativas (429 com `Retry-After`).

### 2.6 Aula

`GET /lessons/{slug}`: `slug, title, objective, order, estimated_minutes, required,
body_markdown, skills: [{slug, title}], labs: [slug]`,
`module: {slug, number, title, state}`, `status` (`not_started|in_progress|completed`),
`can_progress`, `missing_prerequisites: [{slug, title}]`,
`lessons: [{slug, title, completed}]`, `previous` e `next`: `{slug, title} | null`,
`resources: [{slug, title, provider, url, type, language, access, estimated_minutes, sections, why}]`,
`challenges: [{slug, title, difficulty, required, passed}]`,
`quiz: {slug, title, best_score, passed} | null`,
`questions: [{slug, type, prompt, options}]`, só as citadas por `::check` e sem gabarito.

`POST /lessons/{slug}/start`: 200 `{status}`; não rebaixa aula concluída.
`POST /lessons/{slug}/complete`: 200 `{completed, xp_awarded, next: {slug, title} | null}`;
repetir é seguro e devolve `xp_awarded: 0`.

### 2.7 Quiz e diagnóstico

`GET /quizzes/{slug}`: `slug, kind, title, pass_score, module: {slug, title},
lesson: {slug, title} | null, best_score, passed,
questions: [{slug, type, prompt, options, skill}]`, sem gabarito.
`best_score` é `null` antes da primeira tentativa. `options` é `[]` em `numeric`.

`GET /diagnostic`: `{questions: [...]}`, mesmo formato; lista vazia significa não publicado.
`POST /diagnostic/attempts`: `{answers}` devolve `{suggested: [{module, reason}]}`.
O diagnóstico só sugere. Quem libera módulo é o quiz `placement` daquele módulo, que por isso
aceita tentativa com o módulo bloqueado.

Em `prerequisites_not_met`, `fields` é `{"missing_prerequisites": ["module-slug"]}`.
A interface usa `missing_prerequisites` da aula para mostrar títulos.

### 2.8 Notas e sessões de estudo

`target_type`: `lesson|module|project|challenge|lab`. Alvo inexistente responde 404.

`GET /notes/{target_type}/{target_slug}`: `{body, updated_at}`; sem nota, `""` e `null`.
`PUT` recebe `{body}` (até 20000 caracteres) e devolve o mesmo formato. `DELETE`: 204.

`POST /study-sessions`: `{target_type, target_slug}`, 201 `{id}`. Encerra a sessão aberta
anterior do usuário, para que abas simultâneas não somem tempo em dobro.
`PATCH /study-sessions/{id}`: `{minutes}`, inteiro com o total acumulado de tempo visível;
200 `{id, minutes, active}`. O servidor nunca reduz o valor e o limita ao tempo decorrido desde
o início e a 240. Sessão encerrada não muda mais e devolve `active: false`.
Os minutos contam no dia em que a sessão começou, no fuso do perfil.

Tempo de estudo não gera XP. A sequência conta dias com aula concluída, tentativa de quiz ou
desafio, revisão ou entrega de projeto; só deixar a página aberta não conta.

### 2.9 Comparação de resultados de desafio

Vale igual no navegador e no validador. Tuplas viram listas antes de comparar. Com
`tolerance: null`, igualdade exata. Com tolerância, cada número aceita erro absoluto até esse
valor, recursivamente em listas e dicionários; tamanhos, chaves, textos, booleanos e `None`
precisam ser iguais. Booleano nunca equivale a número; NaN e infinito reprovam. Arrays e
escalares NumPy são convertidos para listas e números antes. Cada teste recebe uma cópia nova
dos argumentos. Testes `hidden` chegam ao navegador, pois rodam nele: a interface só não
mostra seus dados, e isso não é uma proteção.

### 2.10 Origem do diagnóstico

O diagnóstico reúne as perguntas dos quizzes `placement`. Sem nenhum, a lista vem vazia.

### 2.11 Desafios locais

Com `runtime: local`, a interface mostra instruções, código inicial e testes visíveis, sem botão
de executar. `POST /challenges/{slug}/attempts` recebe `{code, self_reported: {completed, notes}}`
no lugar de `results`. A evidência é `self_assessed`: não gera XP nem conta para domínio, e
desafio local nunca é `required`. A tentativa libera a solução de referência. Enviar `results`
em desafio local, ou `self_reported` em desafio `pyodide`, responde 422.

O OpenAPI gerado pelo backend passa a ser a fonte dos tipos do frontend quando existir.

## 3. Slugs dos laboratórios

vetores, transformacao-matrizes, distribuicoes-probabilidade, teorema-bayes,
gradiente-descendente, regressao-linear, fronteira-decisao, k-means, rede-neural,
funcoes-ativacao, retropropagacao, convolucao, tokenizacao, similaridade-embeddings,
mapa-atencao, arquitetura-transformer, estrategias-amostragem, pipeline-rag,
grafo-execucao-agente, escalonador-multiagente, metricas-fine-tuning, latencia-inferencia.
