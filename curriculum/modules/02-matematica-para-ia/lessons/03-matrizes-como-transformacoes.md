---
slug: matrizes-como-transformacoes
title: "Matrizes: máquinas que movem o espaço"
order: 3
objective: Ler as colunas de uma matriz como o destino dos eixos, aplicar e compor transformações lineares e reconhecer perda de informação.
estimated_minutes: 60
required: true
skills: [transformacoes-lineares]
labs: [transformacao-matrizes]
challenges: [transformar-pontos, compor-transformacoes]
resources:
  - slug: 3b1b-transformacoes-lineares
    sections: "What makes a transformation \"linear\"?, Matrices, Examples e Linearly Dependent Columns"
    why: "Ver a grade se deformar fixa a ideia de que as colunas são o destino dos eixos."
  - slug: 3b1b-multiplicacao-matrizes
    sections: "Composition of Transformations, Computing the New Matrix e Noncommutativity"
    why: "Explica visualmente por que a ordem do produto importa."
  - slug: d2l-algebra-linear
    sections: "Matrix–Vector Products e Matrix–Matrix Products"
    why: "Liga a geometria às operações que aparecem em uma camada de rede neural."
---

## Intuição

Desenhe uma grade quadriculada em uma folha de borracha e prenda um alfinete na origem. Agora mexa na
folha: gire, estique para um lado, incline como um baralho empurrado pela lateral. Dois cuidados: o
alfinete não sai do lugar, e as linhas da grade continuam retas, paralelas e igualmente espaçadas. Tudo
que respeita essas regras é uma **transformação linear**.

A descoberta bonita é que você não precisa descrever o que acontece com cada ponto da folha. Basta
acompanhar **duas setas**: a que anda um passo para a direita e a que anda um passo para cima. Se a
grade continua regular, o resto vem junto. O ponto que estava em "3 para a direita e 2 para cima"
continua sendo alcançado com 3 da nova seta da direita e 2 da nova seta de cima.

Uma matriz é só o bilhete em que se anota para onde essas duas setas foram.

::lab{slug="transformacao-matrizes"}

Antes de ler a notação, tente produzir no laboratório, nesta ordem: uma folha duas vezes mais larga;
uma folha girada um quarto de volta; uma folha espelhada; e, por fim, uma folha **achatada** em uma
linha. Para cada uma, anote onde caíram as duas setas. Na última, pense: olhando só para o resultado,
daria para saber onde cada ponto estava antes?

Uma camada de rede neural começa com uma transformação dessas. Ela gira, estica e inclina os dados até
que fique fácil separar o que antes estava misturado.

## Explicação técnica

### As colunas são os destinos

Chame de $\hat{\imath} = (1, 0)$ a seta da direita e de $\hat{\jmath} = (0, 1)$ a de cima. Se a
transformação leva $\hat{\imath}$ para $(a, c)$ e $\hat{\jmath}$ para $(b, d)$, a matriz é

$$A = \begin{bmatrix} a & b \\ c & d \end{bmatrix}$$

A primeira **coluna** é o destino de $\hat{\imath}$ e a segunda é o destino de $\hat{\jmath}$. Com isso,
qualquer matriz $2 \times 2$ pode ser desenhada em segundos.

### Matriz vezes vetor

Um vetor $(x, y)$ é "$x$ passos de $\hat{\imath}$ mais $y$ passos de $\hat{\jmath}$". Depois da
transformação, a receita é a mesma com as setas novas:

$$A\begin{bmatrix} x \\ y \end{bmatrix}
= x\begin{bmatrix} a \\ c \end{bmatrix} + y\begin{bmatrix} b \\ d \end{bmatrix}
= \begin{bmatrix} ax + by \\ cx + dy \end{bmatrix}$$

Há duas leituras da mesma conta. Pelas **colunas**, é uma mistura de setas. Pelas **linhas**, cada
coordenada do resultado é um produto escalar entre uma linha de $A$ e o vetor. A primeira explica a
geometria; a segunda é a visão de um conjunto de neurônios, um por linha.

### Formatos

Uma matriz $m \times n$ recebe vetores de dimensão $n$ e produz vetores de dimensão $m$. Ela pode mudar
a dimensão do espaço: uma camada com matriz $128 \times 784$ leva uma imagem de 784 pontos a 128 números.

### Composição

Aplicar $A$ e depois $B$ é também uma transformação, com matriz $BA$. Lê-se **da direita para a
esquerda**, porque em $BA\mathbf{x}$ quem está junto do vetor age primeiro. Cada coluna de $BA$ é $B$
aplicada à coluna correspondente de $A$. O formato exige que o "de dentro" combine:
$(m \times k)(k \times n) = m \times n$.

Em geral, $BA \neq AB$. Vestir a meia e depois o sapato não é o mesmo que o contrário.

### Achatamento

O **determinante** $ad - bc$ diz por quanto a área é multiplicada; sinal negativo indica que a folha foi
virada do avesso. Se ele é zero, as duas colunas estão sobre a mesma reta e o plano foi achatado. Pontos
diferentes caíram no mesmo lugar, e nenhuma matriz desfaz isso.

::check{question="matrizes-leitura-colunas"}

## Exemplos práticos

Escreva matrizes a partir dos destinos. Um quarto de volta anti-horário leva $(1, 0)$ para $(0, 1)$ e
$(0, 1)$ para $(-1, 0)$:

```python
import numpy as np

giro = np.array([[0, -1],
                 [1,  0]])
estica_x = np.array([[2, 0],
                     [0, 1]])
p = np.array([3, 2])
print("girado:", giro @ p)
print("esticado:", estica_x @ p)
```

```text
girado: [-2  3]
esticado: [6 2]
```

A ordem importa. Siga o mesmo ponto pelos dois caminhos:

```python
print("gira e depois estica:", estica_x @ giro @ p)
print("estica e depois gira:", giro @ estica_x @ p)
print("matriz da primeira composição:")
print(estica_x @ giro)
```

```text
gira e depois estica: [-4  3]
estica e depois gira: [-2  6]
matriz da primeira composição:
[[ 0 -2]
 [ 1  0]]
```

Agora o achatamento. A segunda coluna é o dobro da primeira, então as duas setas caem na mesma reta:

```python
achata = np.array([[1, 2],
                   [2, 4]])
print("determinante:", round(float(np.linalg.det(achata)), 6))
print(achata @ np.array([2, 0]), achata @ np.array([0, 1]))
```

```text
determinante: 0.0
[2 4] [2 4]
```

Dois pontos distintos chegaram ao mesmo lugar. Em dados, esse é o efeito de dois atributos que dizem a
mesma coisa, como a altura em metros e em centímetros: há duas colunas, mas uma informação só.

Por fim, o lote. Bibliotecas guardam **um exemplo por linha**. Para aplicar $A$ a todos de uma vez,
transpõe-se a matriz:

```python
X = np.array([[3, 2], [1, 0], [0, 1]])
print(X @ giro.T)
```

```text
[[-2  3]
 [ 0  1]
 [-1  0]]
```

A primeira linha repete o resultado do ponto `p`, e as outras duas mostram as colunas do giro. Uma
camada de rede neural é essa multiplicação, somada a um vetor de deslocamento e seguida de uma função
não linear.

## Erros comuns

- **Ler a composição da esquerda para a direita.** Em $BA\mathbf{x}$, $A$ age primeiro.
- **Usar `*` no lugar de `@`.** Entre matrizes, `*` multiplica posição a posição. Com matrizes
  quadradas não há erro, só um resultado sem sentido.
- **Trocar linhas por colunas ao montar a matriz.** Teste com $(1, 0)$: o resultado deve ser a primeira
  coluna. É a verificação mais barata que existe.
- **Chamar translação de linear.** Deslocar tudo move a origem e quebra a regra do alfinete. Por isso
  as camadas têm um termo separado de viés, $A\mathbf{x} + \mathbf{b}$.
- **Esperar ganho ao empilhar camadas lineares.** A composição de lineares é linear: dez matrizes
  seguidas equivalem a uma só. É a não linearidade entre elas que dá poder à rede.
- **Esquecer a transposta em lotes.** Com exemplos nas linhas, `X @ A` aplica $A^\top$, não $A$.

## Resumo

Uma transformação linear mantém a origem e deixa a grade regular, então fica definida pelo destino dos
eixos, que são as colunas da matriz. Multiplicar por um vetor é misturar essas colunas, ou fazer um
produto escalar por linha. Multiplicar matrizes é encadear transformações da direita para a esquerda, e
a ordem importa. Determinante zero indica achatamento e perda de informação. Camadas de rede são
transformações lineares, com viés, intercaladas por funções não lineares.

Falta saber como escolher os números dessas matrizes. Para isso, é preciso medir como o erro muda
quando cada número muda, e entra a derivada.
