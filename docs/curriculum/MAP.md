# Mapa do currículo

Visão dos 16 módulos. Os dados valem no seed (`curriculum/`); este arquivo explica as escolhas.

## Estado

| # | Módulo | Slug | Depende diretamente de | Horas | Conteúdo |
|---|---|---|---|---|---|
| 1 | Fundamentos de Programação | `fundamentos-programacao` | nenhum | 50 | complete, 16 aulas |
| 2 | Matemática para IA | `matematica-para-ia` | 1 | 45 | partial, 6 aulas |
| 3 | Engenharia de Dados | `engenharia-de-dados` | 1 | 40 | outline |
| 4 | Machine Learning | `machine-learning` | 2, 3 | 55 | outline |
| 5 | Deep Learning | `deep-learning` | 4 | 55 | outline |
| 6 | Visão Computacional e Multimodalidade | `visao-computacional-multimodal` | 5 | 40 | outline |
| 7 | NLP e Embeddings | `nlp-embeddings` | 5 | 35 | outline |
| 8 | Transformers e Modelos de Linguagem | `transformers-modelos-linguagem` | 7 | 50 | outline |
| 9 | Engenharia de LLMs | `engenharia-llm` | 8 | 40 | outline |
| 10 | RAG Avançado | `rag-avancado` | 9 | 40 | outline |
| 11 | Agentes de IA | `agentes-ia` | 9 | 40 | outline |
| 12 | Sistemas Multiagente | `sistemas-multiagente` | 11 | 35 | outline |
| 13 | Fine-Tuning e Alinhamento | `fine-tuning-alinhamento` | 9 | 45 | outline |
| 14 | Avaliação, Confiabilidade e Segurança | `avaliacao-confiabilidade-seguranca` | 10, 11 | 35 | outline |
| 15 | MLOps e Infraestrutura | `mlops-infraestrutura` | 9 | 45 | outline |
| 16 | Capstone: Nexus AI | `capstone-nexus-ai` | 12, 13, 14, 15 | 80 | outline |

As horas são estimativas de planejamento para o módulo inteiro, incluindo os tópicos em outline.

```mermaid
graph LR
  1 --> 2 & 3
  2 & 3 --> 4 --> 5
  5 --> 6 & 7
  7 --> 8 --> 9
  9 --> 10 & 11 & 13 & 15
  11 --> 12
  10 & 11 --> 14
  12 & 13 & 14 & 15 --> 16
```

## Por que esta ordem

- Só se declaram dependências **diretas**. O módulo 10 precisa do 3, mas isso já decorre do caminho.
- Os módulos 2 e 3 são paralelos: quem cansa de matemática pode alternar com dados.
- O módulo 6 é uma ramificação: não bloqueia o capstone, que é centrado em linguagem.
- O módulo 14 vem depois de RAG e agentes porque avalia esses sistemas. Métricas básicas entram já nos
  módulos 4 e 10.
- O módulo 15 depende do 9 e não do 14, para que se possa implantar cedo e avaliar em paralelo.
- O escopo do Nexus AI (plataforma de conhecimento com RAG, agentes, avaliação e operação) é proposta
  do currículo e será detalhado com o módulo 16.

Trilhas em `curriculum.yaml`: `zero-a-producao` (os 16), `base-de-machine-learning` (1 a 5) e
`aplicacoes-com-llms` (sem 6, 12, 13 e 16). Cada uma contém todos os pré-requisitos dos seus módulos.

## Aulas prontas

| Módulo | Aula | Desafio obrigatório | Desafio opcional | Laboratório |
|---|---|---|---|---|
| 1 | Valores, decisões e repetições | `contar-tokens-caros` | `limpar-leituras` | |
| 1 | Estruturas de dados | `contar-frequencias` | `indice-invertido` | |
| 1 | Funções | `normalizar-minmax` | `compor-pipeline` | |
| 1 | Testes | `casos-que-detectam-defeitos` | `quase-iguais` | |
| 1 | NumPy | `padronizar-colunas` | `distancias-vetorizadas` | |
| 1 | Arquivos e exceções | `ler-csv-com-erros` | `validar-configuracao` | |
| 1 | Depuração | `corrigir-media-movel` | `primeira-versao-ruim` | |
| 1 | Classes | `orcamento-de-tokens` | `estatistica-incremental` | |
| 1 | Tipos | `normalizar-entrada` | `conferir-esquema` | |
| 1 | Geradores | `em-lotes` | `janela-deslizante` | |
| 1 | Desempenho | `par-com-soma` | `busca-binaria` | |
| 1 | Módulos e ambientes | `ordem-de-instalacao` | `versao-compativel` | |
| 1 | Terminal Linux | `resolver-caminho` | `contar-como-no-shell` | |
| 1 | Git | `estado-dos-arquivos` | `base-comum` | |
| 1 | APIs HTTP | `plano-de-tentativas` | `cliente-de-servidor-local` (local) | |
| 1 | pandas | `resumo-por-grupo` | `limpar-tabela` | |
| 2 | Vetores | `vetor-unitario` | `analogia-vetorial` | `vetores` |
| 2 | Produto escalar | `similaridade-cosseno` | `busca-por-cosseno` | `vetores` |
| 2 | Matrizes | `transformar-pontos` | `compor-transformacoes` | `transformacao-matrizes` |
| 2 | Derivadas e gradientes | `derivada-de-polinomio` | `gradiente-do-erro-quadratico` | `gradiente-descendente` |
| 2 | Gradiente descendente | `descida-passo-a-passo` | `regressao-por-gradiente` | `gradiente-descendente` |
| 2 | Probabilidade e Bayes | `posterior-de-um-teste` | `atualizar-com-evidencias` | `teorema-bayes` |

## O que as aulas pedem aos laboratórios

| Laboratório | O aluno precisa conseguir |
|---|---|
| `vetores` | Mover duas setas, ver a soma, girar uma em torno da origem e ler o produto escalar |
| `transformacao-matrizes` | Esticar, girar, espelhar e achatar o plano, e ver o destino dos dois eixos |
| `gradiente-descendente` | Ler a inclinação em um ponto; comparar três taxas do mesmo início; ver a perda por passo |
| `teorema-bayes` | Ajustar priori, sensibilidade e alarme falso (exemplo: 1%, 90%, 5%) e ver a contagem de pessoas |

`distribuicoes-probabilidade` está no módulo 2 e espera a aula `distribuicoes-de-probabilidade`.

## Execução dos desafios

A comparação segue a seção 2.9 do contrato, e o validador a aplica. Além disso:

- Um desafio `runtime: local` é sempre opcional, porque o navegador não consegue verificá-lo, e o domínio exige os
  desafios obrigatórios. Essa regra é do validador, não do contrato.
- Em Terminal e Git, os desafios exercitam a ideia (caminhos, filtros, estado, base comum) em Python. A prática
  com os comandos reais está nas aulas, para o computador do aluno. Nenhum desafio simula um terminal.
- O pacote `pandas` é exigido por `resumo-por-grupo` e `limpar-tabela`.

## Validação

```
python3 docs/curriculum/validate.py --python CAMINHO_DE_UM_PYTHON_COM_NUMPY
```

Verifica campos e enums do contrato, chaves YAML duplicadas, slugs e referências, ciclos, trilhas,
seções das aulas, HTML bruto, diretivas (`::check` só aponta para quiz `kind: lesson`), gabaritos e pesos
de rubrica. Executa as soluções contra os testes, confirma que o código inicial não passa e compara a
saída dos exemplos das aulas com o bloco `text` seguinte. O que não pôde rodar sai como `NÃO EXECUTADO`.

Blocos `bash` com saída esperada também rodam, em uma pasta temporária. Blocos `bash` sem saída, como os de Git,
não são executados. Os quizzes de módulo, domínio e nivelamento precisam cobrir todas as skills do módulo.

O script não abre URLs nem julga a qualidade do texto ou a correção de um gabarito.

## Pendências

- Khan Academy Brasil: as páginas devolveram um desafio antirrobô, e não o conteúdo. Como não puderam ser
  conferidas, ficaram fora de `resources.yaml`. Alguém pode abri-las no navegador e incluí-las.
- Só o módulo 1 tem quiz `placement`. O módulo 2 receberá o seu quando for completado.
