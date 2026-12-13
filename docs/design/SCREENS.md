# AI Forge: telas

Regras visuais em [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md). Só o roadmap e a aula têm
protótipo. As rotas de navegador são proposta de design; as de API seguem CONTRACTS.md.

## 1. Navegação

| Contexto | 768 px ou mais | Abaixo de 768 px |
|---|---|---|
| Público | Cabeçalho: marca, "Entrar", "Criar conta" | Igual |
| App | Barra lateral de 224 px: Painel, Roadmap, Laboratórios, Desafios, Projetos, Revisão, Biblioteca, Portfólio. No rodapé, Perfil e tema | Barra inferior: Painel, Roadmap, Revisão, Mais. "Mais" abre uma folha com o restante |
| Aula | A barra lateral passa a listar as aulas do módulo, com a marca levando ao Painel | Botão "Aulas" no cabeçalho abre a lista em folha |
| Desafio | Barra lateral recolhida, espaço para o editor | Abas |

Item atual com `aria-current="page"`, fundo e peso. Revisão mostra a quantidade de cartões
vencidos (`review.due`) quando maior que zero. Módulo, aula, desafio e projeto têm trilha de navegação.
Ctrl+K abre a paleta em qualquer tela autenticada.

## 2. Regras de estado

Valem para todas as telas; as tabelas abaixo só trazem o que é próprio de cada uma.

- **Carregando:** nada até 200 ms; depois, esqueleto com a geometria final. Título e navegação
  aparecem de imediato. Container com `aria-busy`.
- **Vazio:** diz por que está vazio e oferece uma ação. Sem ilustração.
- **Erro de carga:** ocupa só a região afetada, com "Tentar de novo". O resto continua usável.
- **Erro de envio:** mantém tudo o que foi digitado. Mensagem junto do botão, com `role="alert"`.
- **Sucesso:** a própria tela muda. Aviso passageiro só se a mudança ficar fora da vista.

| Código | Tratamento |
|---|---|
| 401 `unauthenticated` | Aviso "Sua sessão terminou. Entre para continuar." Rascunho guardado no dispositivo e retorno à mesma tela |
| 403 `forbidden` | Explica a condição. Solução de desafio: "A solução abre após a primeira tentativa." |
| 404 `not_found` | "Não encontramos esta página", com link para o Roadmap |
| 409 `prerequisites_not_met` | Lista os pré-requisitos pendentes, com link |
| 409 `conflict` | Explica o conflito e oferece recarregar, sem perder o texto |
| 422 `validation_error` | `fields` junto de cada campo; foco no primeiro inválido |
| 429 `rate_limited` | "Muitas tentativas. Aguarde um pouco e tente de novo." |
| Sem rede | Faixa fixa "Sem conexão com o servidor". Leitura em cache e laboratórios continuam |

## 3. Telas públicas

### Landing `/`

- **Conteúdo:** título de uma frase, um parágrafo, "Criar conta" e "Entrar". Abaixo, um recorte real
  do roadmap e um laboratório funcionando sem login. Depois, como a aprendizagem é comprovada
  (os quatro tipos de evidência) e o aviso de que roda localmente, sem API de IA paga.
- **Layout:** texto à esquerda, alinhado à esquerda; laboratório em largura de leitura. Sem grade de
  benefícios, depoimento, logotipo nem número de alunos.
- **Celular:** uma coluna; o recorte vira lista de módulos.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Laboratório reserva a altura | Não se aplica | Laboratório falhou: mensagem no lugar; a página segue | Com sessão ativa, o botão vira "Ir para o painel" |

### Autenticação `/entrar`, `/criar-conta`

- **API:** `POST /auth/login`, `POST /auth/register`.
- **Layout:** uma coluna de 22rem, sem imagem lateral. Rótulos visíveis, mostrar senha,
  `autocomplete` correto, colar permitido. Link para a outra tela.
- **Regras:** requisitos de senha visíveis antes do erro. Não há recuperação de senha no contrato;
  não exibir esse link.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Botão "Entrando" | Não se aplica | Login: "E-mail ou senha incorretos", sem dizer qual. Cadastro: por campo | Login volta ao destino pedido; cadastro vai ao onboarding |

## 4. Entrada

### Onboarding `/comecar`

- **API:** `POST /onboarding`, `GET /diagnostic`, `POST /diagnostic/attempts`.
- **Passos:** objetivos (`goals`, um ou mais); experiência em programação e em IA; matemática; tempo por semana e
  idioma dos recursos; diagnóstico opcional; ponto de partida. "Passo 2 de 6" em texto, com Voltar.
- **Opções:** objetivos são Entender, Carreira, Construir e Pesquisa. Níveis são Nenhum, Básico, Intermediário e
  Avançado. Tempo é escolhido em horas e enviado em `weekly_minutes`. Idioma: Português, Inglês ou Ambos.
- **Envio:** `POST /onboarding` acontece antes do passo do diagnóstico.
- **Diagnóstico:** "Fazer diagnóstico" e "Pular" com o mesmo peso visual. Com `diagnostic_recommended`, uma
  frase recomenda fazer, sem esconder "Pular". Uma questão por vez, sem cronômetro.
- **Resultado:** módulos de `suggested`, cada um com o motivo, o primeiro em destaque, e "Escolher outro módulo". Texto fixo: "Isto é uma
  sugestão. Nenhum módulo foi marcado como dominado."

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Botão "Preparando sugestão" | Sem diagnóstico publicado: o passo não aparece | Respostas mantidas; "Tentar de novo" ou "Ir para o roadmap" | Sugestão e "Começar módulo" |

## 5. App

### Painel `/painel`

- **API:** `GET /dashboard`. Todo número vem de dado gravado; nada é estimado nem simulado no cliente.
- **Perguntas da tela, em ordem:** o que faço agora? Como estou indo?

**Parte 1: agora.** Ocupa o topo, na largura inteira.

1. `continue`: título em 24/32, módulo e a única ação primária da tela. "Continuar" se `started`, senão "Começar".
2. Próximos passos: até três itens de `recommendations`, em linhas, com o motivo.
3. Para revisar: `review.due` com "Revisar agora" em contorno, e as habilidades de `weak_skills` com o acerto
   ("Derivadas, 48% de acerto"). Até cinco, da menor para a maior.

**Parte 2: seu progresso.** Começa com h2 próprio, depois de 48 px e uma linha. Títulos internos em 16/24.

4. Progresso geral: `progress.overall` em uma frase com barra de 4 px, "32% do currículo".
5. Progresso por área: `by_category`, uma linha por categoria na ordem do contrato, com `CategoryLabel`, barra e
   percentual. Barras em `fg-muted`; a cor da categoria fica só no quadrado. Áreas em 0% aparecem.
6. Atividade de estudo: gráfico de barras de `daily_minutes`, com eixo em minutos e datas. Acima, a meta:
   "120 de 300 min nesta semana". Dia sem estudo fica vazio, sem cor de alerta. O gráfico tem resumo em texto e
   "Ver como tabela". Abaixo, `activity` em linhas: data, item e evidência.
7. Habilidades recentes: `recent_skills`, nome e data, em lista.
8. Nível e sequência: lista de termo e valor. "Nível 3, 420 XP, faltam 180 para o nível 4" e "4 dias seguidos,
   recorde de 9". `studied_today` falso acrescenta "Hoje ainda sem estudo", sem tom de cobrança.
9. Projetos concluídos: a quantidade em texto, com link para o Portfólio.
10. Conquistas: `achievements`, título e data, com link para o Perfil.

- **Layout, 1100 px ou mais:** largura máxima de 64rem. Na parte 2, coluna principal com os itens 4 a 6 e coluna de
  18rem com 7 a 10. Abaixo disso, uma coluna na ordem numerada.
- **Forma:** seções separadas por espaço e linha. Nenhum número em cartão, nenhuma grade de estatísticas, nenhum
  número maior que o título de `continue`.
- **Escalas:** `progress` e `accuracy` vão de 0 a 1; percentual arredondado para baixo.

**Conta nova.** A API devolve zeros e listas vazias, e a tela diz isso com clareza, sem exemplo fictício:

| Item | Texto |
|---|---|
| Continuar | `continue` nulo: a primeira recomendação assume a ação primária. Sem nenhuma, "Ver roadmap" |
| Para revisar | "Nada para revisar. Os cartões surgem conforme você estuda." |
| Parte 2 | No lugar dos itens 5 a 10, um parágrafo: "Você ainda não tem atividade registrada. Progresso por área, tempo de estudo, habilidades, projetos e conquistas aparecem aqui depois da primeira aula." O item 4 mostra "0% do currículo" |

A versão de conta nova vale só quando não há nenhum registro. Com algum, todos os itens aparecem e cada um vazio
tem sua linha: "Nenhum projeto concluído", "Nenhuma conquista ainda", "Nenhum estudo registrado neste período",
"Nenhuma habilidade recente", "Nenhuma habilidade precisa de reforço".

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Esqueleto da parte 1 e linhas da parte 2; sem zeros provisórios | Ver conta nova | Uma só chamada: "Não foi possível carregar o painel", "Tentar de novo" e link para o Roadmap. Nunca mostra zero no lugar de erro | Revisão em dia: "Nada para revisar hoje" em uma linha |

### Roadmap `/roadmap`

Especificado em [`SKILL_TREE.md`](SKILL_TREE.md).

### Módulo `/modulos/:slug`

- **API:** `GET /modules/{slug}`.
- **Layout:** cabeçalho com número, categoria, título, resumo, estado, horas estimadas e ação
  primária. Coluna principal: objetivos, aulas em ordem, laboratórios, desafios, quiz, projeto.
  Coluna lateral de 18rem: pré-requisitos, requisitos de conclusão e de domínio, habilidades.
- **Requisitos:** de `requirements`, cada um com rótulo, "Cumprido" ou valor atual e meta, e evidência.
- **Quizzes:** módulo, domínio e nivelamento vêm de `quizzes`, com melhor nota. Se for `null`, não há ação.
- **Celular:** a lateral sobe para logo depois do cabeçalho, com os requisitos recolhidos.
- **Bloqueado:** aviso com o que falta, "Ler conteúdo" e teste de nivelamento, se houver.
- **Esboço ou parcial:** tópicos de `outline` listados como "Em preparação", sem link.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Cabeçalho e linhas de aula | Sem aulas: lista de tópicos planejados | Região inteira; 404 leva ao Roadmap | Requisito cumprido muda no lugar; módulo concluído mostra o que falta para dominar |

### Aula `/aulas/:slug`

- **API:** `GET /lessons/{slug}`, `POST .../start`, `POST .../complete`, notas, sessão de estudo.
- **Layout:** aulas do módulo à esquerda, leitura de 43rem no centro, índice da aula à direita a
  partir de 1280. Abaixo disso, índice em menu no cabeçalho.
- **Ordem:** título, objetivo, duração e estado; as cinco seções; recursos com o que estudar e por
  quê; desafios e quiz; concluir. Laboratório e pergunta aparecem onde o Markdown os coloca.
- **Notas:** botão no cabeçalho abre painel à direita. Salva sozinha e mostra "Salvo às 14:32".
- **Pergunta embutida:** alternativas, "Verificar resposta", depois resultado, resposta correta e
  explicação, de `POST /questions/{slug}/check`. Abaixo do botão: "Prática: não vale XP nem conta para o domínio."
  Pode ser refeita. Se a verificação falhar, a resposta fica marcada e aparece "Tentar de novo" ao lado do botão.
- **Matemática e código largos:** rolam dentro do próprio bloco, focável por teclado. Código tem "Copiar".
- **Bloqueada:** faixa no topo "Modo leitura. O progresso conta depois de concluir X." O botão de
  concluir fica com `aria-disabled` e a mesma explicação.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Título e linhas de texto; laboratório reserva altura | Não publicada: "Esta aula está em preparação" | Laboratório falhou: só a moldura mostra o erro. Conclusão falhou: botão volta, mensagem ao lado | "Aula concluída", 20 XP somados e link para a próxima |

### Quiz `/quizzes/:slug`

Usado nos quatro tipos (`lesson`, `module`, `mastery`, `placement`).

- **API:** `GET /quizzes/{slug}`, `POST /quizzes/{slug}/attempts`.
- **Antes:** quantidade de questões, nota mínima e o que a aprovação libera.
- **Durante:** todas as questões em uma coluna, numeradas. Tipo múltiplo diz "Marque todas as
  corretas"; numérico aceita vírgula ou ponto. "Entregar respostas" ao final, com aviso das questões em branco.
- **Depois:** nota de 0 a 100, XP ganho (`xp_awarded`, se maior que zero), situação em palavras, cada questão com sua resposta, a correta e a explicação.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Três questões em esqueleto | Sem quiz: "Quiz em preparação" | Respostas mantidas; "Entregar de novo" | Aprovado: o que foi liberado. Reprovado: nota, habilidades a rever e "Tentar de novo" |

### Laboratórios `/laboratorios`, `/laboratorios/:slug`

- **Fonte:** `registry.ts`, sem rota de lista na API.
- **Lista:** agrupada por módulo, em linhas com título e uma frase. Busca no topo. Só entram os
  laboratórios registrados.
- **Laboratório:** visualização à esquerda, controles e leitura à direita a partir de 1100; empilhado abaixo
  disso, com a visualização primeiro. Link para a aula de origem. Moldura em DESIGN_SYSTEM.md.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Moldura com altura reservada e "Carregando laboratório" | Busca: "Nenhum laboratório corresponde" | "O laboratório não abriu neste navegador", com "Tentar de novo" e link da aula | Leitura textual do resultado. Não há XP |

### Desafios `/desafios`, `/desafios/:slug`

- **API:** `GET /challenges`, `GET /challenges/{slug}`, `POST .../attempts`, `GET .../solution`.
- **Lista:** tabela com título, módulo, dificuldade em texto, obrigatório e situação. Filtros por
  dificuldade, módulo e situação. Paginação com total.
- **Desafio, 1100 px ou mais:** enunciado à esquerda; editor e resultado à direita, divisão ajustável por
  arraste ou teclado. Barra do editor: "Executar testes", "Parar", "Restaurar código inicial" (confirma).
- **Abaixo de 1100:** abas Enunciado, Código, Resultado. Executar leva a Resultado.
- **Resultado:** "4 de 6 testes passaram" e lista com nome, entrada, esperado e obtido. Teste oculto
  mostra só o nome e a situação. Rótulo "Testado no navegador".
- **Dicas:** uma por vez, a pedido. **Solução:** bloqueada até a primeira tentativa, com explicação.
- **`runtime: local`:** sem editor; instruções para rodar no computador e testes copiáveis.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Editor usável logo; "Preparando Python" na primeira execução | Antes de executar: "Execute os testes para ver o resultado" | Exceção do aluno: mensagem e linha. Tempo esgotado: "O código passou do tempo limite. Procure um laço sem fim." Falha do Pyodide: "Tentar de novo", código preservado | "Todos os testes passaram", XP da dificuldade e link para a solução comentada |

Se os testes rodaram e o registro falhou: "Resultado não salvo", com "Salvar de novo", sem reexecutar.

### Projetos `/projetos`, `/projetos/:slug`

- **API:** `GET /projects`, `GET /projects/{slug}`, `PATCH .../progress`, `POST .../submissions`.
- **Lista:** linhas com título, módulo, horas estimadas e "2 de 5 marcos".
- **Projeto:** documento em uma coluna (motivação, requisitos, arquitetura, restrições, entregáveis,
  testes, métricas, extensões) e lateral fixa com marcos em caixas de seleção e "Entregar projeto".
- **Entrega:** página própria, com repositório, rubrica por critério, reflexão e benchmarks opcionais.
  Cada nível da rubrica mostra sua descrição. Total calculado à vista, rotulado "Autoavaliado".
- **Benchmarks:** exigem métrica, valor, unidade e como foi medido.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Título, parágrafos e marcos | Lista: "Os projetos aparecem quando o módulo é publicado" | Marco volta ao valor anterior, com mensagem na linha. Entrega mantém o formulário | "Projeto entregue", 200 XP e "Ver no portfólio" |

### Biblioteca `/biblioteca`

- **API:** `GET /resources`.
- **Layout:** busca e filtros (assunto, dificuldade, idioma, tipo, acesso, duração máxima), refletidos na URL.
  Resultados em linhas: título, fonte, tipo, idioma, duração, acesso, descrição e "Conferido em 12/12/2026".
- **Regras:** link externo avisa que abre em nova aba. Recurso pago mostra a alternativa gratuita logo abaixo.
- **Celular:** filtros em folha, com "Ver 24 recursos".

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Seis linhas; ao refiltrar, mantém a lista anterior com `aria-busy` | "Nenhum recurso com esses filtros" e "Limpar filtros" | Na lista; filtros permanecem | Região viva com o total |

### Portfólio `/portfolio`

- **API:** `GET /portfolio`.
- **Conteúdo:** projetos entregues, em forma de artigo: título, o que foi construído, repositório, rubrica,
  benchmarks com método e reflexão. Depois, módulos dominados. Cada item traz a evidência e a data.
- **Regra:** privado; o contrato não prevê link público, então não há "Compartilhar".

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Dois projetos em esqueleto | "Seu primeiro projeto entregue aparece aqui" e link para o projeto mais próximo | Região inteira | Lista em ordem de entrega |

### Revisão `/revisao`

- **API:** `GET /review/queue`, `POST /review/{flashcard_slug}`.
- **Layout:** um cartão por vez em 43rem. Frente, "Mostrar resposta", verso e notas.
- **Notas:** seis botões com número e palavra: 0 Não lembrei, 1 Errei, 2 Errei por pouco, 3 Lembrei com
  esforço, 4 Lembrei, 5 Foi fácil. No celular, grade de três colunas.
- **Teclado:** Espaço mostra a resposta; 0 a 5 dá a nota. O foco vai ao verso e depois ao próximo cartão.
- **Progresso:** "7 de 20". Sair a qualquer momento, sem confirmação: cada nota já foi salva.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Contorno do cartão | Fila em dia: "Nada para revisar hoje". Conta nova: "Os cartões surgem conforme você estuda" | Nota não salva: mantém o cartão e "Salvar de novo" | Fim: quantidade revisada e volta ao Painel |

### Perfil `/perfil`

- **API:** `GET`, `PATCH /profile` e `/preferences`; `GET /achievements`, `GET /xp`; `DELETE /account`.
- **Abas:**
  - Perfil: nome e fuso horário (explica que define a sequência de estudo).
  - Preferências: tema (Escuro, Claro, Sistema), movimento (Sistema, Reduzido), idioma dos recursos e meta
    semanal, mostrada em horas. Aplicam na hora.
  - Progresso: nível com XP atual e o que falta, sequência, conquistas e histórico de XP em tabela.
  - Conta: sair e excluir conta, com diálogo que lista o que será apagado e pede para digitar EXCLUIR.

| Carregando | Vazio | Erro | Sucesso |
|---|---|---|---|
| Por aba | Conquistas: lista todas, com o critério das pendentes | Por campo. Preferência volta ao valor salvo | "Alterações salvas" junto do botão. Conta excluída: volta à landing com confirmação |

## 6. Decisões do contrato usadas aqui

Resolvidas em CONTRACTS.md v1.1. Não há pergunta de design em aberto.

| # | Tela | Decisão | Contrato |
|---|---|---|---|
| 1 | Aula | `::check` usa `POST /questions/{slug}/check`. É prática: sem XP, sem tentativa e sem efeito no domínio | 2.1 |
| 2 | Todas | `progress` vai de 0 a 1; a interface multiplica por 100. `score` de quiz já vai de 0 a 100 | Roadmap e 2.1 |
| 3 | Painel | Formato de `GET /dashboard` definido. `continue` pode ser `null` | 2.3 |
| 4 | Módulo | `quizzes` traz os slugs, ou `null`; `requirements` traz a situação de cada requisito | 2.2 |
| 5 | Roadmap | `unlocked_by: placement` identifica módulo liberado por nivelamento | Roadmap |
| 6 | Perfil | `/preferences`: tema, movimento, idioma dos recursos e meta semanal. `/profile`: nome e fuso | 2.4 |
| 7 | Onboarding | Campos definidos; devolve `suggested` e `diagnostic_recommended` | 2.4 |
| 8 | Roadmap | `GET /paths` lista as trilhas e `GET /roadmap?path={slug}` filtra | Tabela de rotas |
