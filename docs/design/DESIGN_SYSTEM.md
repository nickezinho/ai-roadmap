# AI Forge: design system

Valores em [`tokens.css`](tokens.css). Referência visual em [`prototype.html`](prototype.html).
Telas em [`SCREENS.md`](SCREENS.md), roadmap em [`SKILL_TREE.md`](SKILL_TREE.md).

## 1. Princípios

1. **Ferramenta, não vitrine.** A interface é grafite e tinta. Cor só aparece com significado.
2. **Uma cor de marca, um sentido.** A cor `brand` (brasa) quer dizer "você está aqui ou siga por
   aqui": foco do teclado e próximo passo recomendado. Nunca é decoração nem cor de botão.
3. **Hierarquia por tipo e espaço.** Antes de criar uma caixa, tente um título, um espaço ou
   uma linha. Cartão só para objeto que se move ou se seleciona, como o nó do roadmap.
4. **Número com contexto.** Todo número vem de dado gravado e traz unidade e referência, como a meta ou
   o total. A próxima ação vem antes dos números.
5. **Evidência honesta.** A interface sempre distingue o que foi lido, testado no navegador,
   corrigido no servidor ou autoavaliado.

Não usar: gradiente decorativo, vidro fosco, brilho, sombra em elemento da página, emoji como
ícone, confete, mascote, faixa colorida na lateral de cartão, grade de estatísticas, texto em
caixa alta com espaçamento.

## 2. Cor

### Papéis

| Token | Uso |
|---|---|
| `bg` | Página e canvas |
| `surface` | Painel, nó, barra inferior |
| `raised` | Menu, diálogo, tooltip |
| `hover` | Hover, item atual, botão secundário |
| `fg`, `fg-muted`, `fg-subtle` | Texto principal, secundário, metadado |
| `line` | Divisória decorativa. Não usar como única borda de um controle |
| `line-strong` | Borda de campo, botão e nó |
| `brand`, `brand-soft` | Foco e próximo passo |
| `danger`, `success`, `warning`, `info` e `-soft` | Feedback, sempre com título em texto |

Ação primária é `fg` sobre `bg` invertido (botão claro no escuro, escuro no claro). No máximo
uma ação primária por região da tela.

No shadcn/ui, `accent` é o fundo de hover. Para a marca, use `brand`.

### Estados do módulo

Estado é sempre **glifo + palavra + cor**. A borda do nó é um quarto sinal. Nenhum componente
pode mostrar só a cor ou só o glifo sem nome acessível.

| Estado | Rótulo | Glifo | Borda do nó | Token |
|---|---|---|---|---|
| `locked` | Bloqueado | Cadeado | Tracejada | `state-locked` |
| `available` | Disponível | Círculo vazio | Contínua | `state-available` |
| `in_progress` | Em andamento | Círculo meio cheio | Contínua, com percentual | `state-in-progress` |
| `completed` | Concluído | Círculo com visto | Contínua | `state-completed` |
| `mastered` | Dominado | Losango cheio vazado | Dupla | `state-mastered` |

Aula e desafio reaproveitam os glifos de disponível, em andamento e concluído. O losango é
exclusivo de domínio de módulo. Bloqueado **não** é desabilitado: pode ser aberto e lido, e o
texto mantém contraste AA.

Os SVGs dos cinco glifos estão em `prototype.html`, como `<symbol id="s-...">`, em grade de 16 px.

### Categorias

Categoria é sempre **quadrado + sigla ou nome**. Use o nome onde houver espaço e a sigla só no nó.

| `category` | Nome | Sigla | Token |
|---|---|---|---|
| `foundations` | Fundamentos | FUN | `cat-foundations` |
| `data` | Dados | DAD | `cat-data` |
| `ml` | Machine learning | ML | `cat-ml` |
| `deep-learning` | Deep learning | DL | `cat-deep-learning` |
| `language` | Linguagem | LIN | `cat-language` |
| `systems` | Sistemas | SIS | `cat-systems` |
| `production` | Produção | PRD | `cat-production` |
| `specialization` | Especialização | ESP | `cat-specialization` |

As cores de categoria têm croma menor que as de estado, para não disputar atenção. Elas não
pintam fundo, título nem botão. Oito matizes não são distinguíveis por todas as pessoas; a
sigla é o que identifica.

### Situação do conteúdo

`content_status` não é estado do aluno e não usa as cores de estado. Aparece em texto `fg-muted`:
`complete` não mostra nada, `partial` mostra "Parcial" e `outline` mostra "Esboço".

### Evidência

| Tipo | Rótulo | Explicação no tooltip ou detalhe |
|---|---|---|
| `content_viewed` | Conteúdo lido | Você marcou a aula como concluída. |
| `server_graded` | Corrigido no servidor | O servidor corrigiu suas respostas. |
| `browser_verified` | Testado no navegador | Os testes rodaram no seu navegador, sem conferência do servidor. |
| `self_assessed` | Autoavaliado | Você preencheu a rubrica. |

Texto simples em `fg-muted`. `browser_verified` nunca usa visto de "verificado" nem selo.

### Contraste

`python3 docs/design/check_contrast.py` lê `tokens.css` e falha se algum par ficar abaixo do mínimo.
Mínimos: 4,5:1 para texto, inclusive grande, e 3:1 para borda de controle e aresta. A tabela traz o pior fundo
de cada tema, truncado em duas casas.

| Par | Mínimo | Escuro, pior caso | Claro, pior caso |
|---|---|---|---|
| fg | 4,5 | 13,41 em `hover` | 15,14 em `hover` |
| fg-muted | 4,5 | 7,63 em `hover` | 7,58 em `hover` |
| fg-subtle | 4,5 | 5,15 em `hover` | 5,15 em `hover` |
| brand | 4,5 | 6,38 em `hover` | 4,81 em `hover` |
| danger | 4,5 | 7,67 em `hover` | 6,39 em `hover` |
| success | 4,5 | 8,57 em `hover` | 5,50 em `hover` |
| warning | 4,5 | 8,02 em `hover` | 5,88 em `hover` |
| info | 4,5 | 8,15 em `hover` | 5,83 em `hover` |
| state-locked | 4,5 | 6,35 em `hover` | 5,82 em `hover` |
| state-available | 4,5 | 8,15 em `hover` | 5,83 em `hover` |
| state-in-progress | 4,5 | 8,02 em `hover` | 5,88 em `hover` |
| state-completed | 4,5 | 8,57 em `hover` | 5,50 em `hover` |
| state-mastered | 4,5 | 7,70 em `hover` | 6,27 em `hover` |
| cat-foundations | 4,5 | 7,52 em `hover` | 5,61 em `hover` |
| cat-data | 4,5 | 7,80 em `hover` | 5,38 em `hover` |
| cat-ml | 4,5 | 7,82 em `hover` | 5,36 em `hover` |
| cat-deep-learning | 4,5 | 7,34 em `hover` | 5,84 em `hover` |
| cat-language | 4,5 | 7,19 em `hover` | 5,95 em `hover` |
| cat-systems | 4,5 | 7,50 em `hover` | 5,67 em `hover` |
| cat-production | 4,5 | 7,25 em `hover` | 5,90 em `hover` |
| cat-specialization | 4,5 | 7,72 em `hover` | 5,50 em `hover` |
| syn-keyword | 4,5 | 8,58 em `code-bg` | 6,22 em `code-bg` |
| syn-string | 4,5 | 9,32 em `code-bg` | 5,60 em `code-bg` |
| syn-number | 4,5 | 8,95 em `code-bg` | 5,93 em `code-bg` |
| syn-function | 4,5 | 8,97 em `code-bg` | 5,86 em `code-bg` |
| syn-comment | 4,5 | 6,14 em `code-bg` | 5,38 em `code-bg` |
| brand no próprio fundo suave | 4,5 | 6,59 em `brand-soft` | 4,82 em `brand-soft` |
| danger no próprio fundo suave | 4,5 | 7,93 em `danger-soft` | 6,35 em `danger-soft` |
| success no próprio fundo suave | 4,5 | 8,73 em `success-soft` | 5,59 em `success-soft` |
| warning no próprio fundo suave | 4,5 | 8,19 em `warning-soft` | 5,91 em `warning-soft` |
| info no próprio fundo suave | 4,5 | 8,36 em `info-soft` | 5,89 em `info-soft` |
| fg e fg-muted em todo fundo suave | 4,5 | 7,77 em `state-completed-soft` | 7,53 em `danger-soft` |
| texto do botão primário e destrutivo | 4,5 | 9,42 em `danger` | 6,93 em `danger` |
| line-strong (borda de controle) | 3 | 3,34 em `hover` | 3,30 em `hover` |
| edge (aresta) | 3 | 4,10 em `bg` | 3,58 em `bg` |
| edge-active (aresta) | 3 | 16,48 em `bg` | 16,42 em `bg` |

Pares fora da tabela não estão liberados: acrescente ao script antes de usar. Não aplique
`opacity` em texto, porque ela invalida o cálculo.

## 3. Tipografia

- **Interface e leitura:** IBM Plex Sans, pesos 400, 500 e 600.
- **Código e dado tabular:** IBM Plex Mono 400. Também em número de módulo, sigla, percentual e
  leitura de laboratório.

A Plex tem desenho técnico, cobre o português e combina texto e código na mesma família. O
frontend deve servir os arquivos localmente, sem CDN, com `font-display: swap`. Até lá vale a
pilha de reserva de `tokens.css`.

| Uso | Tamanho/linha | Peso | Tracking |
|---|---|---|---|
| Título da landing | 52/56 (34/40 no celular) | 600 | -0,025em |
| Título de aula e módulo | 34/40 (28/34 no celular) | 600 | -0,022em |
| h2 de aula | 24/32 | 600 | -0,015em |
| Título de painel, h3 de aula | 20/28 | 600 | -0,01em |
| Leitura de aula | 17/28 | 400 | 0 |
| Título de tela do app | 16/24 | 600 | 0 |
| Interface | 14/20 | 400 ou 500 | 0 |
| Interface densa | 13/20 | 400 | 0 |
| Metadado | 12/16 | 400 ou 500 | 0 |

Leitura limitada a `--measure` (43rem). Nada abaixo de 12 px. Itálico só para termo estrangeiro
ou variável matemática. Títulos em caixa normal, sem ponto final. Números em pt-BR na interface
(`0,10`); em código, a sintaxe da linguagem (`0.1`).

## 4. Espaço, forma e camadas

- Malha de 4 px. Entre itens relacionados, 8 a 12. Entre grupos, 24. Entre seções, 48 ou mais.
- Margem lateral: 16 no celular, 24 a partir de 768.
- Raio: 4 em etiqueta, 6 em controle e nó, 10 em diálogo. Nada totalmente arredondado, exceto
  rádio, interruptor e glifos.
- Profundidade por superfície e linha. Sombra só no que flutua (`--shadow-overlay`).
- Larguras de quebra: 768 (celular para barra lateral), 1100 (painel deixa de sobrepor), 1280 (índice da aula).

## 5. Componentes

### Estados comuns

| Estado | Tratamento |
|---|---|
| Padrão | Borda `line-strong` ou nenhuma |
| Hover | Fundo `hover`. Nunca é o único jeito de revelar uma informação |
| Foco | Contorno de 2 px `brand`, a 2 px do controle |
| Pressionado | Fundo `hover` e texto `fg`, sem encolher |
| Selecionado | Fundo `hover`, peso 500 e um sinal de forma (linha inferior, contorno ou visto) |
| Desabilitado | Texto `fg-subtle`, borda `line`, cursor padrão. O motivo aparece em texto próximo |
| Carregando | Mantém largura e rótulo no gerúndio ("Salvando"), `aria-busy`, ignora novo clique |
| Erro | Borda `danger`, mensagem abaixo, `aria-invalid` e `aria-describedby` |

Prefira `aria-disabled` a `disabled` quando o aluno precisa descobrir por que a ação não está
disponível; o clique então não faz nada e a explicação está em `aria-describedby`.

### Inventário

| Componente | Base | Regras |
|---|---|---|
| Botão | Button | Variantes: primário, contorno, fantasma, destrutivo. Altura 36, ou 44 em toque |
| Campo | Input, Textarea | Rótulo sempre visível acima. Placeholder é exemplo, não rótulo. Exceção: busca, com `aria-label` |
| Seleção | Select, Checkbox, RadioGroup | Linha inteira clicável, 44 px de altura em quiz |
| Segmentado | ToggleGroup | Troca de visualização. Até 4 opções |
| Abas | Tabs | Uma linha, com marca inferior. Rola na horizontal se faltar espaço |
| Diálogo | Dialog, AlertDialog | Só para decisão. Ação destrutiva nomeia o alvo ("Excluir conta") |
| Painel | `aside`; Sheet abaixo de 1100 | Ver SKILL_TREE.md |
| Menu | DropdownMenu | Fundo `raised`, sombra |
| Paleta de comandos | Command | Ctrl+K ou ⌘K. Vai a telas, módulos e aulas |
| Aviso passageiro | Sonner | Só confirma ação já visível. Nunca carrega erro que exija ação |
| Aviso fixo | Alert | Fundo `-soft`, título em texto, ação embutida |
| Tabela | Table | Linhas com `line`, sem zebra e sem caixa externa |
| Progresso | Progress | 4 px, com valor em texto ao lado |
| Etiqueta de estado | próprio | `<StateLabel state>`: glifo e palavra. Componente único no app |
| Etiqueta de categoria | próprio | `<CategoryLabel category compact>`: quadrado e nome, ou sigla |
| Evidência | próprio | `<EvidenceLabel type>` |
| Esqueleto | Skeleton | Fundo `hover`, sem brilho animado, com a geometria do conteúdo final |

### Moldura de laboratório

Contrato visual para `src/labs/`, dentro da aula ou em tela própria:

1. Título e a frase "Simulação educacional, calculada no seu navegador."
2. Visualização com `role="img"`, nome e descrição ligada à leitura textual.
3. Controles nativos com rótulo e valor visível. Arrastar sempre tem alternativa por campo ou botão.
4. Leitura textual em `role="status"`: valores e o que significam. Durante arraste contínuo,
   atualizar a região viva só ao soltar.
5. Reiniciar. Mudar parâmetro não inicia animação sozinho.

Cores de série: `chart-1` a `chart-5`, sempre com tracejado, marcador ou rótulo direto. Eixos
com `line-strong`, textos com `fg-muted`.

### Gamificação

XP aparece como texto no lugar onde foi ganho ("20 XP somados") e no histórico do perfil.
No painel, nível, sequência e conquistas ficam abaixo da próxima ação, em
texto; o histórico completo fica no perfil. Conquista usa título, descrição e data. Nada de
animação comemorativa, som, ranking ou aviso de perda de sequência.

## 6. Movimento

| Token | Duração | Uso |
|---|---|---|
| `dur-fast` | 100 ms | Cor de hover |
| `dur-base` | 160 ms | Menu, aba, diálogo |
| `dur-slow` | 240 ms | Painel, expansão de nó, câmera do roadmap |

Entrada com `ease-out`, saída com `ease-in` e duração um nível menor. Animar só `transform` e
`opacity`. Movimento explica de onde algo veio ou para onde foi; não há animação de entrada de
página, de rolagem nem em repetição.

**Movimento reduzido.** Vale quando o sistema pede (`prefers-reduced-motion`) ou quando a
preferência do perfil força (`<html data-motion="reduced">`). As durações vão a 0 ms e:

- Motion: `<MotionConfig reducedMotion="always">` nesse caso; `"user"` no padrão.
- React Flow: passar `duration: 0` em `fitView` e `setCenter`. O CSS não alcança essas chamadas.
- Laboratórios: a animação automática vira avanço passo a passo por botão.
- Rolagem suave desligada.

Conteúdo que se move sozinho por mais de 5 s precisa de pausa, mesmo sem movimento reduzido.

## 7. Foco e teclado

- Foco sempre visível com `:focus-visible`. Nunca remover o contorno sem substituto equivalente.
- Primeiro elemento da página: "Ir para o conteúdo".
- Ordem do foco igual à ordem visual. Sem `tabindex` positivo.
- Na troca de rota, o foco vai para o `main` ou o `h1`, e o título do documento muda.
- Diálogo prende o foco e o devolve a quem o abriu. Esc fecha. Painel lateral de desktop não prende.
- Itens removidos: o foco vai para o próximo item ou para o título da lista.
- Cabeçalho fixo não cobre o foco (`scroll-padding-top`).
- Alvo mínimo de 24 × 24 px; 44 × 44 px em ponteiro grosso.

| Tecla | Onde | Ação |
|---|---|---|
| Ctrl+K ou ⌘K | App | Paleta de comandos |
| Esc | Diálogo, painel, busca | Fecha ou limpa |
| Setas | Abas, menu, rádio, roadmap | Move dentro do grupo |
| Ctrl+Enter ou ⌘Enter | Editor de desafio | Executa os testes |
| Esc, depois Tab | Editor de desafio | Sai do editor |
| 0 a 5 | Revisão, com o cartão focado | Dá a nota |

Atalho de uma tecla só funciona com o componente focado, como pede a WCAG 2.1.4. O Monaco
captura Tab por padrão: mostre "Esc e depois Tab para sair do editor" junto dele e implemente essa saída.

## 8. Texto da interface

- Português do Brasil, "você", voz ativa, frase curta.
- Botão diz o que acontece: "Entregar projeto", não "Enviar".
- O nome se mantém do botão à confirmação: "Concluir aula" vira "Aula concluída".
- Erro diz o que houve e o que fazer, sem culpar e sem código técnico.
- Termos fixos: Painel, Roadmap, Módulo, Aula, Laboratório, Desafio, Projeto, Revisão,
  Biblioteca, Portfólio, Perfil.

## 9. Integração

```css
@import "tailwindcss";
@import "../../docs/design/tokens.css"; /* ajustar o caminho, ou copiar no build */
```

O tema escuro é o padrão mesmo sem atributo. O tema claro é `data-theme="light"` no `<html>`,
aplicado antes da primeira pintura. A opção "Sistema" é resolvida em JavaScript para um dos dois
valores. Exemplos: `bg-background`, `text-muted-foreground`, `text-state-mastered`,
`text-cat-data`, `text-reading`. Não escreva cor literal em componente.

KaTeX herda `color`. Monaco, Recharts e React Flow em SVG devem receber as variáveis `syn-*`,
`chart-*` e `edge`. O Monaco não aceita `var()`: leia o valor computado e recrie o tema quando
`data-theme` mudar.
