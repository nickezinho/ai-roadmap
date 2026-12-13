---
slug: numpy-basico
title: "NumPy: pensar em blocos, não em itens"
order: 5
objective: Criar e transformar arrays, prever o formato de cada resultado e substituir laços por operações vetorizadas.
estimated_minutes: 70
required: true
skills: [computacao-com-numpy]
labs: []
challenges: [padronizar-colunas, distancias-vetorizadas]
resources:
  - slug: numpy-iniciantes
    sections: "Why use NumPy?, Array attributes, Indexing and slicing, Basic array operations, Broadcasting e More useful array operations"
    why: "Guia oficial de entrada, com diagramas de cada operação."
  - slug: numpy-broadcasting
    sections: "General broadcasting rules, Broadcastable arrays e A practical example: vector quantization"
    why: "O exemplo final calcula distâncias a vários pontos, a mesma ideia do desafio desta aula."
---

## Intuição

Você precisa carimbar dez mil folhas. Um jeito é pegar uma, carimbar, guardar e pegar a próxima. O
outro é uma prensa que desce sobre a pilha inteira. O trabalho por folha é o mesmo; o que some é o
vaivém entre uma e outra.

Um laço em Python é o primeiro jeito. A cada volta, o interpretador pergunta de que tipo é o item,
procura a operação certa e cria um objeto para o resultado. NumPy é a prensa: você diz "some esta
pilha com aquela" e o laço acontece em código compilado, sobre números todos do mesmo tipo.

A mudança é mental antes de ser técnica. Em vez de "para cada pessoa, para cada exame, subtraia a
média", você passa a dizer "da tabela, subtraia a linha de médias". Pensar em blocos rende código
mais curto, mais rápido e mais parecido com a matemática dos modelos.

Para isso, uma pergunta precisa virar reflexo: **qual é o formato disto?** Quase todo erro com
arrays, e mais tarde com tensores em redes neurais, é um erro de formato.

## Explicação técnica

### O array

Um `ndarray` é um bloco de valores do mesmo tipo com um **formato**. Três atributos o descrevem:

```python
import numpy as np

X = np.array([[1.0, 2.0, 3.0],
              [4.0, 5.0, 6.0]])
print(X.shape, X.ndim, X.dtype)
```

```text
(2, 3) 2 float64
```

Formato `(2, 3)` quer dizer duas linhas e três colunas. A convenção em aprendizado de máquina é uma
linha por exemplo e uma coluna por atributo.

### Operações elemento a elemento

`+`, `-`, `*`, `/` e funções como `np.exp` agem posição a posição. `X * 2` dobra tudo. `X * Y`
**não** é o produto de matrizes, que se escreve `X @ Y` e será estudado no módulo 2.

### Eixos

Reduções como `sum`, `mean` e `max` aceitam `axis`. A regra que evita confusão: **o eixo indicado é
o que desaparece**. Em um array `(2, 3)`, `axis=0` elimina as linhas e sobra um resultado por
coluna, com formato `(3,)`. `axis=1` elimina as colunas e sobra um por linha, com formato `(2,)`.

```python
print(X.mean(axis=0))
print(X.mean(axis=1))
print(X.mean(axis=1, keepdims=True).shape)
```

```text
[2.5 3.5 4.5]
[2. 5.]
(2, 1)
```

`keepdims=True` mantém o eixo reduzido com tamanho 1, o que facilita o próximo passo.

### Broadcasting

Arrays de formatos diferentes podem operar juntos se forem compatíveis. NumPy alinha os formatos
**pela direita**. Em cada eixo, os tamanhos precisam ser iguais ou um deles precisa ser 1 ou estar
ausente. O eixo de tamanho 1 é repetido, sem copiar dados na memória.

| A | B | Resultado |
|---|---|---|
| `(2, 3)` | `(3,)` | `(2, 3)` |
| `(2, 3)` | `(2, 1)` | `(2, 3)` |
| `(2, 3)` | `(2,)` | erro: 3 e 2 não combinam |
| `(5, 1, 3)` | `(4, 3)` | `(5, 4, 3)` |

A última linha é um truque poderoso: ela combina cada um de cinco itens com cada um de quatro, sem
laço nenhum.

::check{question="numpy-formato-broadcast"}

### Seleção

Fatias funcionam por eixo: `X[0]` é a primeira linha, `X[:, 1]` é a segunda coluna. Uma comparação
produz uma **máscara** booleana, e `X[X > 2]` seleciona onde ela é verdadeira. Para combinar
máscaras, use `&`, `|` e `~`, com parênteses em volta de cada comparação.

Uma fatia é uma **vista**: compartilha memória com o original. Já uma máscara produz uma cópia.

## Exemplos práticos

Padronizar atributos é o pré-processamento mais comum. De cada coluna, subtrai-se a média e
divide-se pelo desvio padrão, para que idade e renda fiquem em escalas comparáveis:

```python
dados = np.array([[20.0, 1000.0],
                  [30.0, 3000.0],
                  [40.0, 5000.0]])
media = dados.mean(axis=0)
desvio = dados.std(axis=0)
Z = (dados - media) / desvio
print(Z.round(3))
print(Z.mean(axis=0).round(6), Z.std(axis=0).round(6))
```

```text
[[-1.225 -1.225]
 [ 0.     0.   ]
 [ 1.225  1.225]]
[0. 0.] [1. 1.]
```

Leia os formatos: `(3, 2) - (2,)`. Alinhados pela direita, 2 combina com 2 e a linha de médias é
aplicada às três linhas. Duas linhas de código substituem dois laços aninhados.

Agora, distância de cada ponto a cada centro, operação central em agrupamento e busca vetorial:

```python
pontos = np.array([[0.0, 0.0], [3.0, 4.0], [6.0, 8.0]])
centros = np.array([[0.0, 0.0], [6.0, 8.0]])
diferencas = pontos[:, None, :] - centros[None, :, :]
print(diferencas.shape)
distancias = np.sqrt((diferencas ** 2).sum(axis=2))
print(distancias)
print(distancias.argmin(axis=1))
```

```text
(3, 2, 2)
[[ 0. 10.]
 [ 5.  5.]
 [10.  0.]]
[0 0 1]
```

`None` na indexação insere um eixo de tamanho 1. Os formatos viram `(3, 1, 2)` e `(1, 2, 2)`, e o
broadcasting gera todos os pares. Somar no último eixo elimina as coordenadas. O `argmin` diz o
centro mais próximo; no empate do segundo ponto, vale o primeiro índice.

Para ver a diferença de velocidade, meça na sua máquina em vez de acreditar em um número alheio. Uma
medição isolada engana, porque outros programas disputam o processador. Por isso, repita e fique com o
menor tempo de cada versão:

```python
import timeit

v = np.arange(1_000_000, dtype=float)
lista = v.tolist()
lento = min(timeit.repeat(lambda: sum(x * x for x in lista), number=1, repeat=5))
rapido = min(timeit.repeat(lambda: (v * v).sum(), number=1, repeat=5))
print(f"laço: {lento * 1000:.1f} ms   NumPy: {rapido * 1000:.1f} ms")
```

O resultado varia com o computador e com o que mais estiver aberto, por isso não há saída esperada aqui.
Teste também com `np.arange(10)`: em arrays muito pequenos, o custo de chamar o NumPy pode superar o
ganho.

## Erros comuns

- **Confundir `(n,)` com `(n, 1)`.** Um array `(3,)` menos um `(3, 1)` produz `(3, 3)`, sem erro
  nenhum. Em uma função de perda, o treino roda e aprende errado. Confira os formatos com `assert`.
- **Trocar o eixo.** Padronizar com `axis=1` mistura idade com renda. Lembre: o eixo indicado
  desaparece. Para estatísticas por coluna, as linhas devem sumir.
- **Alterar uma vista sem querer.** `a = X[0]; a[0] = 99` muda `X`. Use `X[0].copy()`.
- **Usar `and` com máscaras.** Python não sabe reduzir um array a um único verdadeiro ou falso e
  levanta `ValueError`. O correto é `(X > 0) & (X < 5)`.
- **Dividir por desvio zero.** Uma coluna constante gera `nan`, que contamina todas as contas
  seguintes. Troque o zero por 1 antes de dividir.
- **Array de inteiros recebendo fração.** `a = np.array([1, 2]); a[0] = 0.9` guarda `0`. Crie com
  `dtype=float`.

## Resumo

NumPy troca laços interpretados por operações em bloco sobre valores do mesmo tipo. Todo array tem
um formato, e prever o formato do resultado é a habilidade central. Nas reduções, o eixo indicado
desaparece. No broadcasting, os formatos se alinham pela direita e eixos de tamanho 1 se esticam.
Fatias são vistas e máscaras são cópias. Antes de otimizar, meça; antes de confiar, verifique os
formatos.

Até aqui, os dados eram bem-comportados e já estavam na memória. A próxima aula abre a porta para o mundo de fora:
arquivos, formatos e tudo o que pode dar errado ao lê-los.
