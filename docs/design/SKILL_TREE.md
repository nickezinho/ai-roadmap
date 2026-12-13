# Roadmap: árvore de módulos

Fonte: `GET /roadmap` e `GET /paths`. Comportamento demonstrado em [`prototype.html`](prototype.html). Os módulos
do protótipo são ilustrativos; nomes e arestas reais vêm do currículo.

## 1. O que a tela responde

Em ordem: onde estou, qual é o próximo passo, o que falta para abrir um módulo.

Estrutura: barra com título, trilha, busca, filtros e seletor Mapa/Lista; área de trabalho; painel de
detalhes à direita. Mapa e lista compartilham trilha, seleção, busca e filtros.

## 2. Layout do grafo

De cima para baixo. O grafo tem muitos níveis e poucos módulos por nível, então cabe melhor na
altura, e rolar para avançar é natural.

1. Camada = maior caminho a partir de um módulo sem pré-requisito.
2. Ordem na camada: baricentro dos pré-requisitos, com empate por `number`.
3. Nó de 264 × 84. Espaço de 40 entre colunas e 60 entre camadas. Camadas centralizadas.
4. Aresta que pula camadas reserva um ponto de passagem em cada camada intermediária, para não
   passar atrás de um nó.
5. Resultado determinístico: mesma resposta, mesmo desenho. O aluno não arrasta nós.

Dagre com `rankdir: TB`, `ranksep: 60` e `nodesep: 40` atende a essas regras. Camada com mais de
quatro módulos quebra em duas linhas. O protótipo usa ordem manual e não implementa o item 4.

## 3. Nó

```
02                      ■ FUN
Matemática para IA
◐ Em andamento       50%   ⌄
```

- Linha 1: `number` com dois dígitos e categoria em sigla.
- Linha 2: título em uma linha, com reticências. O título completo está no painel e no nome acessível.
- Linha 3: estado, depois percentual (só em andamento; `progress` × 100, arredondado para baixo) ou situação do conteúdo, e o botão de aulas.
- Não entram: horas, XP, quantidade de aulas, ícone temático.

| Situação | Tratamento |
|---|---|
| Cinco estados | Glifo, palavra, cor e borda, conforme DESIGN_SYSTEM.md |
| Hover | Fundo `hover` |
| Foco | Contorno `brand` de 2 px, a 3 px |
| Selecionado | Contorno `fg` de 2 px |
| Recomendado | "Próximo passo" em `brand`, acima do nó. Vale para cada slug de `recommended` |
| Fora do filtro | Fundo transparente, borda `line`, tudo em `fg-subtle`. Sem opacidade |
| `content_status` parcial ou esboço | "Parcial" ou "Esboço" na linha 3 |

Se houver percentual e situação do conteúdo, o nó mostra o percentual e o painel mostra ambos.

Abaixo de 60% de zoom, o nó troca para a forma reduzida: número e glifo em cima, título em até duas linhas e
24 px. O estado continua no nome acessível. O protótipo não mostra essa forma.

## 4. Arestas

Ortogonais com canto de 8 px (`smoothstep`), sem seta: o sentido é sempre para baixo.

| Aresta | Traço |
|---|---|
| Pré-requisito cumprido (`completed` ou `mastered`) | Contínuo, `edge`, 1,5 px |
| Pré-requisito pendente | Tracejado 5 5, `edge`, 1,5 px |
| No caminho até o módulo selecionado | `edge-active`, 2,5 px, mantendo contínuo ou tracejado, desenhada por cima |

O tracejado é relativo ao pré-requisito, não ao destino: um módulo com `unlocked_by: placement` pode
receber aresta tracejada. Arestas não recebem foco nem clique; a relação está no painel e na lista.

## 5. Câmera

| Ação | Mouse e touchpad | Toque | Teclado, com um nó focado | Botão |
|---|---|---|---|---|
| Mover | Arrastar o fundo, rolar | Um dedo | Setas movem o foco e a câmera segue | - |
| Zoom | Ctrl + rolar, pinça | Pinça | `+` e `-` | Diminuir, Aumentar |
| Ver tudo | - | - | `0` | Ver tudo |

Zoom de 35% a 175%. Ao entrar, a câmera enquadra a largura do grafo com 75% a 100% de zoom,
com o módulo recomendado visível. Voltar à tela restaura a câmera e a seleção da sessão.

A câmera só se move sozinha quando o nó focado ou selecionado está fora da área visível.
Movimento de 240 ms, ou imediato com movimento reduzido. Todo arraste tem alternativa por botão
ou teclado.

## 6. Expansão

O botão com seta na linha 3 abre a lista de aulas dentro do nó. É separado da seleção: expandir
não abre o painel.

- O nó cresce para baixo e as camadas seguintes descem. A posição horizontal não muda.
- Vários nós podem ficar abertos. O estado dura a sessão.
- Cada aula é um link com glifo de concluída ou não. Acima de 8 aulas, mostra 8 e "Ver todas no painel".
- Sem aulas publicadas: "Aulas em preparação".

## 7. Busca

- Procura em título de módulo e de aula, sem diferenciar maiúsculas nem acentos, no cliente.
- No mapa, o que não corresponde recua para a forma "fora do filtro". A câmera não se mexe enquanto se digita.
- Enter seleciona o primeiro resultado por `number` e leva a câmera. Esc limpa.
- Quando só a aula corresponde, o painel destaca essa aula com texto em peso 600.
- Região viva: "3 de 16 módulos correspondem", com atraso de 300 ms.

## 8. Trilha e filtros

**Trilha.** Select ao lado do título, com "Todas as trilhas" como padrão e as opções de `GET /paths`. Só aparece
se houver mais de uma trilha. É escolha única e separada do botão Filtros: muda o conjunto de módulos, não o
destaque, e não entra na contagem "Filtros (2)".

- Trocar a trilha chama `GET /roadmap?path={slug}`, refaz o layout e enquadra como na entrada. Busca e
  filtros continuam valendo sobre o novo conjunto, e "N de M módulos" conta só a trilha.
- Durante a troca, o mapa anterior permanece com `aria-busy`. Ao terminar, a região viva diz "Trilha X, 9 módulos".
  Se falhar, a trilha anterior continua selecionada, com aviso fixo e "Tentar de novo".
- Se o módulo selecionado não fizer parte da trilha, o painel fecha e o foco permanece no Select.
- Aresta só é desenhada quando os dois módulos vieram na resposta. Pré-requisito fora da trilha aparece no painel,
  a partir de `prerequisites`, com "Fora desta trilha"; selecioná-lo volta para "Todas as trilhas".
- Trilha inexistente na URL: volta para "Todas as trilhas", com aviso.
- No celular, o Select ocupa a linha abaixo do título.

**Filtros.**

Dois grupos com caixas de seleção: Estado e Categoria. Dentro do grupo vale "ou"; entre grupos e
busca vale "e". O botão mostra a quantidade ativa: "Filtros (2)". Estado e categoria trazem o
glifo ou o quadrado com o nome, funcionando como legenda.

No mapa, o que sobra recua e continua navegável, porque o caminho precisa de contexto. Na lista,
o que sobra sai. Sem resultado: no mapa, aviso fixo no topo do canvas; na lista, estado vazio. Os
dois trazem "Limpar busca e filtros", que não mexe na trilha.

URL: `?trilha=slug&modulo=slug&estado=available,in_progress&categoria=data&q=texto&ver=lista`.

## 9. Painel de detalhes

368 px à direita. Com 1100 px ou mais, divide o espaço. Abaixo disso, sobrepõe como Sheet; no
celular, ocupa a tela inteira.

Conteúdo, nesta ordem:

1. Número, categoria por extenso, fechar.
2. Título, estado e situação do conteúdo.
3. Uma frase que explica o estado.
4. Ações.
5. Pré-requisitos, com estado. Cada um seleciona o módulo correspondente.
6. Aulas.
7. Para concluir e Para dominar: itens de `requirements.completion` e `requirements.mastery`, com rótulo,
   valor atual e meta. Cada item mostra se foi cumprido, em texto.
8. Link "Abrir página do módulo".

| Estado | Frase | Ação primária | Secundária |
|---|---|---|---|
| Bloqueado | "Falta concluir X e Y. Você pode ler o conteúdo, mas o progresso só conta após o desbloqueio." | Ler conteúdo | Fazer teste de nivelamento, se `quizzes.placement` existir |
| Disponível | Com `unlocked_by: prerequisites`, "Pré-requisitos concluídos. Você pode começar." Com `placement`, "Liberado pelo teste de nivelamento." | Começar módulo | - |
| Em andamento | "3 de 6 aulas concluídas." | Continuar: nome da aula | - |
| Concluído | "Aulas obrigatórias e quiz concluídos. O domínio ainda está em aberto." | Próximo requisito de domínio pendente | Rever conteúdo |
| Dominado | "Avaliação de domínio, desafios e projeto concluídos." | Rever conteúdo, em contorno | - |
| Esboço, em qualquer estado | "Este módulo é um esboço. Os tópicos estão definidos, e as aulas ainda não foram escritas." | Nenhuma | - |

Itens 1, 2, 5 e 6 vêm de `/roadmap` e aparecem na hora; pré-requisitos fora da trilha chegam com o detalhe. O restante vem de `GET /modules/{slug}`,
com esqueleto só nesse trecho. Se essa chamada falhar, o painel mantém o que já tem e mostra
"Não foi possível carregar os requisitos" com "Tentar de novo".

## 10. Teclado e leitor de tela

O mapa é uma única parada de Tab (`tabindex` móvel). Dentro dele:

| Tecla | Ação |
|---|---|
| ↑ / ↓ | Pré-requisito ou dependente mais próximo na horizontal |
| ← / → | Vizinho na mesma camada |
| Home / End | Primeiro ou último módulo |
| Enter ou Espaço | Abre o painel e leva o foco ao título |
| E | Mostra ou esconde as aulas |
| `+`, `-`, `0` | Zoom e ver tudo |
| `/` | Vai para a busca |
| Esc | Fecha o painel e devolve o foco ao nó |

Tab sai do nó para o botão de aulas, depois para as aulas abertas e para os controles de zoom.

Nome do nó: "Módulo 2: Matemática para IA. Fundamentos. Em andamento, 50%. Próximo passo
recomendado". O canvas é uma região com nome e uma descrição curta das teclas. O SVG das arestas
é `aria-hidden`.

## 11. Lista: alternativa equivalente

A lista faz tudo o que o mapa faz, menos mostrar posição. É o padrão abaixo de 768 px e fica a
um clique em qualquer tamanho; a escolha é lembrada no dispositivo.

Tabela semântica em ordem de `number`: Módulo, Estado, Categoria, Pré-requisitos. O nome do
módulo é um botão que abre o mesmo painel. "Próximo passo" aparece em texto ao lado do título, e
`content_status` também. No celular, cada linha vira um bloco, e a coluna de pré-requisitos ganha
o rótulo "Pré-requisitos:".

Ao trocar de visualização, a seleção se mantém e o foco fica no seletor.

## 12. Estados da tela

| Estado | Tratamento |
|---|---|
| Carregando | Barra real e oito contornos de nó parados, em `line`. Na lista, oito linhas |
| Vazio | "O currículo ainda não foi carregado", com a instrução de rodar o seed em ambiente local |
| Erro | No lugar do canvas: "Não foi possível carregar o roadmap" e "Tentar de novo". A barra permanece |
| Erro com dados em cache | Mantém o mapa e mostra aviso fixo "Mostrando a última versão carregada" |
| Progresso mudou | Nó atualiza no lugar. Região viva: "Machine Learning agora está disponível" |

## 13. React Flow

```tsx
<ReactFlow
  nodesDraggable={false} nodesConnectable={false} edgesFocusable={false}
  nodesFocusable={false}      // o foco fica no botão dentro do nó
  elementsSelectable={false}  // a seleção vem da URL
  disableKeyboardA11y         // as setas são nossas
  panOnScroll zoomOnPinch minZoom={0.35} maxZoom={1.75}
/>
```

- Tipo de nó único `module`, memoizado. Dois botões irmãos, nunca um dentro do outro.
- Botões e links do nó com a classe `nopan`, para o arraste do fundo não roubar o clique.
- Não ativar `onlyRenderVisibleElements`: nó fora da tela precisa existir para o teclado.
- Ordem dos nós no DOM por `number`.
- A posição calculada depende da altura dos nós abertos: recalcular o layout ao expandir.
