# Status do projeto

Mantido pelo orquestrador. "Feito" exige critérios de aceite validados.

| ID | Tarefa | Agente | Depende de | Status | Critérios de aceite | Testes | Bloqueios |
|---|---|---|---|---|---|---|---|
| T01 | Arquitetura e contratos | Orquestrador | - | Feito (v1) | Docs escritos antes do código | Nenhum (documentação) | - |
| T02 | Ambiente local (git, Python, PostgreSQL) | Orquestrador | - | Bloqueado | API e banco sobem localmente | - | Instalação aguarda permissão |
| T03 | Design system e telas | Product Designer | T01 | Feito (documentos); validação visual segue em T06 | Tokens, estados, telas, contraste AA | Contraste: 298 pares, 0 falhas | Falta validar em Tailwind e leitor de tela |
| T04 | Currículo: módulos 1 e 2 (parciais), mapa dos 16 | Curriculum Engineer | T01 | Feito | Seed no contrato, links conferidos, soluções passam | validate.py: 22 soluções, 99 testes; 95 gabaritos revisados pelo orquestrador | Nada rodou no Pyodide; 1 exemplo depende de pytest |
| T04b | Completar módulo 1; nivelamento do módulo 1 | Curriculum Engineer | T04 | Feito | Módulo 1 sem tópicos em outline | validate.py repetido: 44 soluções, 212 testes (módulos 1 e 2); gabaritos novos revisados; prática de Git seguida pelo orquestrador | Pyodide em T08a; pytest, mypy e venv das aulas sem execução |
| T04c | Completar módulo 2 | Curriculum Engineer | T04b | Pausado | Todos os tópicos do briefing, quiz placement | - | Limite de uso; nada escrito ainda |
| T05 | Backend: banco, auth, seed, currículo | Backend Engineer | T02 | Pendente | Migrações e testes de isolamento passam | - | T02 |
| T06 | Frontend: shell, auth, roadmap, aula | Frontend Engineer | T03; T05 para integrar | Em andamento | Fluxo real contra a API | - | Integração espera T05 |
| T07 | Laboratórios iniciais (5) | Interactive Lab Engineer | T03 e base de T06 | Feito | Cálculos testados, números das aulas reproduzíveis | 81 testes, lint e tipos repetidos pelo orquestrador; modelos lidos | Falta: leitor de tela, foco visível, uso dentro da aula real |
| T08a | Execução de Python no navegador | Interactive Lab Engineer | T04, T07 | Em andamento | 22 soluções passam no Pyodide; laço infinito é interrompido; nada vai ao servidor | - | - |
| T08 | Desafios, projetos, portfólio | Backend e Frontend | T05, T06 | Pendente | Execução só no navegador | - | - |
| T09 | XP, conquistas, revisão | Backend e Frontend | T05 | Pendente | XP sem duplicação | - | - |
| T10 | Currículo: módulos 3 a 16 e especializações | Curriculum Engineer | T04 | Pendente | Esboço nunca marcado como completo | - | - |
| T11 | Laboratórios avançados | Interactive Lab Engineer | T07 | Pendente | Cálculos testados | - | - |
| T12 | QA, segurança, acessibilidade | QA e Segurança | T06 | Pendente | Suíte completa e relatório | - | - |
| T13 | Compose, CI, documentação, capturas | Orquestrador | T12 | Pendente | Instalação reproduzível | - | Sem acesso ao socket do Docker |

## Retomada

- Limite de uso atingido em 2026-12-13; volta às 20h (America/Sao_Paulo).
- T06 (`frontend`, t12): em verificação final; entrega ainda não revisada.
- T08a (`labs`, t13): motor Pyodide recém-iniciado; ainda precisa propor como servir NumPy e pandas.
- T04c (`curriculum`, t11): tarefa já enviada; retomar do início.
- T02: Git e `uv` aguardam permissão; T05 (backend) depende disso.
