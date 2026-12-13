---
slug: produto-escalar-e-semelhanca
title: "Produto escalar: quanto duas setas concordam"
order: 2
objective: Interpretar o produto escalar como concordância de direções, calcular similaridade de cosseno e usá-la em uma busca.
estimated_minutes: 50
required: true
skills: [algebra-vetorial]
labs: [vetores]
challenges: [similaridade-cosseno, busca-por-cosseno]
resources:
  - slug: 3b1b-produto-escalar
    sections: "Numerical Method, Geometric Interpretation e Order Doesn't Matter"
    why: "Mostra a sombra de um vetor sobre o outro em movimento. A parte de dualidade pode esperar a próxima aula."
  - slug: d2l-algebra-linear
    sections: "Dot Products e Euclidean Length and Angle"
    why: "Apresenta as mesmas fórmulas com a notação e o código de um livro de deep learning."
---

## Intuição

Você empurra um carrinho de supermercado. Se empurra para a frente, todo o esforço ajuda. Se empurra
de lado, o carrinho não avança. Se puxa para trás, atrapalha. O que conta é a parte da sua força que
está **na direção do movimento**.

Imagine agora o sol a pino sobre o chão. Uma vareta inclinada projeta uma sombra. Deitada, a sombra é
do tamanho da vareta. De pé, a sombra some. A sombra mede quanto da vareta está na direção do chão.

O produto escalar junta as duas ideias em um número. Pegue duas setas, projete uma sobre a outra e
multiplique o comprimento da sombra pelo comprimento da seta que serviu de chão:

- apontam para lados parecidos: número **positivo**;
- estão em ângulo reto: **zero**, não há sombra;
- apontam para lados opostos: número **negativo**.

É um medidor de concordância.

::lab{slug="vetores"}

No laboratório, deixe uma seta parada e gire a outra em torno da origem. Procure os dois momentos em
que o produto escalar passa por zero. Depois, pergunte-se: com os comprimentos fixos, em que posição
ele é o maior possível?

Essa medida está em toda parte na IA. Um neurônio faz um produto escalar entre a entrada e seus pesos,
perguntando "quanto isto se parece com o padrão que eu procuro?". A busca semântica faz o mesmo entre
a pergunta e cada documento. A atenção dos Transformers, entre palavras.

## Explicação técnica

### A conta

Multiplique coordenada com coordenada e some tudo:

$$\mathbf{u} \cdot \mathbf{v} = u_1 v_1 + u_2 v_2 + \cdots + u_n v_n = \sum_{i=1}^{n} u_i v_i$$

Entram dois vetores de mesma dimensão e sai **um número**. Cada parcela é um voto: quando $u_i$ e
$v_i$ têm o mesmo sinal, o voto é de concordância; com sinais opostos, é de discordância. Valores
grandes votam com mais força.

### A geometria

A mesma quantidade, vista com setas, é

$$\mathbf{u} \cdot \mathbf{v} = \lVert \mathbf{u} \rVert \, \lVert \mathbf{v} \rVert \cos\theta$$

em que $\theta$ é o ângulo entre elas. O termo $\lVert \mathbf{u} \rVert \cos\theta$ é exatamente a
sombra de $\mathbf{u}$ sobre $\mathbf{v}$. O cosseno vale 1 em 0°, 0 em 90° e −1 em 180°, o que
reproduz os três casos da intuição.

Por que as duas fórmulas coincidem? Gire o papel até $\mathbf{v}$ ficar sobre o eixo horizontal.
Comprimentos e ângulos não mudam com o giro. Agora $\mathbf{v} = (\lVert \mathbf{v} \rVert, 0)$, e a
conta se reduz a $u_1 \lVert \mathbf{v} \rVert$. Nesse desenho, $u_1$ é a sombra de $\mathbf{u}$.

### Consequências

- $\mathbf{v} \cdot \mathbf{v} = \lVert \mathbf{v} \rVert^2$: um vetor concorda totalmente consigo.
- $\mathbf{u} \cdot \mathbf{v} = \mathbf{v} \cdot \mathbf{u}$: a ordem não importa.
- Se o resultado é zero, os vetores são **ortogonais**: um não diz nada sobre a direção do outro.

### Similaridade de cosseno

O produto escalar mistura direção e tamanho. Para comparar só a direção, divida pelos comprimentos:

$$\cos\theta = \frac{\mathbf{u} \cdot \mathbf{v}}{\lVert \mathbf{u} \rVert \, \lVert \mathbf{v} \rVert}$$

O resultado fica entre −1 e 1. Em vetores unitários, o cosseno **é** o produto escalar. É por isso que
sistemas de busca normalizam os vetores uma vez e depois só fazem produtos.

::check{question="escalar-ortogonal"}

## Exemplos práticos

Compare a conta com a geometria:

```python
import numpy as np

u = np.array([3.0, 4.0])
v = np.array([5.0, 0.0])
print("conta:", u @ v)
sombra = u @ v / np.linalg.norm(v)
print("sombra de u sobre v:", sombra)
cosseno = u @ v / (np.linalg.norm(u) * np.linalg.norm(v))
print("cosseno:", cosseno, "ângulo:", round(float(np.degrees(np.arccos(cosseno))), 1))
```

```text
conta: 15.0
sombra de u sobre v: 3.0
cosseno: 0.6 ângulo: 53.1
```

Como $\mathbf{v}$ está deitado no eixo horizontal, a sombra de $\mathbf{u}$ é a própria coordenada
horizontal, 3. O operador `@` entre dois arrays de uma dimensão é o produto escalar.

Agora, uma busca em miniatura. Cada texto é representado pela contagem das palavras "rede", "gato" e
"treino". Os números são inventados para o exemplo.

```python
documentos = {
    "artigo curto sobre redes": np.array([2.0, 0.0, 1.0]),
    "livro longo sobre redes":  np.array([40.0, 1.0, 22.0]),
    "manual do gato":           np.array([1.0, 12.0, 4.0]),
}
consulta = np.array([1.0, 0.0, 1.0])      # "treino de rede"

def cos(a, b):
    return float(a @ b / (np.linalg.norm(a) * np.linalg.norm(b)))

for nome, d in documentos.items():
    print(f"{nome:26s} produto {consulta @ d:5.1f}  cosseno {cos(consulta, d):.3f}")
```

```text
artigo curto sobre redes   produto   3.0  cosseno 0.949
livro longo sobre redes    produto  62.0  cosseno 0.960
manual do gato             produto   5.0  cosseno 0.279
```

Pelo produto, o manual do gato supera o artigo curto sobre redes, só porque é mais longo. Pelo
cosseno, os dois textos sobre redes ficam quase empatados no topo. A escolha da medida é uma decisão:
se o tamanho carrega informação útil, o produto a preserva; se é ruído, o cosseno o descarta.

Muitos documentos de uma vez viram uma matriz com um vetor por linha. Uma multiplicação faz todos os
produtos:

```python
D = np.stack(list(documentos.values()))
D_unit = D / np.linalg.norm(D, axis=1, keepdims=True)
q_unit = consulta / np.linalg.norm(consulta)
print((D_unit @ q_unit).round(3))
```

```text
[0.949 0.96  0.279]
```

## Erros comuns

- **Confundir `@` com `*`.** `u * v` devolve um vetor com os votos separados; `u @ v` soma os votos.
- **Ler o produto escalar como semelhança pura.** Ele cresce com os comprimentos. Um vetor enorme e
  pouco alinhado pode vencer um pequeno e bem alinhado.
- **Achar que cosseno zero significa "opostos".** Zero é ausência de relação na direção. Opostos têm
  cosseno −1.
- **Interpretar 0,8 como "80% de semelhança".** O cosseno ordena itens no mesmo modelo, mas não é
  porcentagem, e valores típicos variam de um modelo para outro.
- **Dividir por norma zero.** Um documento vazio gera o vetor nulo e, com ele, `nan`. Decida antes o
  que devolver.
- **Tirar o arco cosseno de 1,0000000002.** O arredondamento pode passar de 1 e gerar `nan`. Limite o
  valor com `np.clip(x, -1, 1)`.

## Resumo

O produto escalar mede quanto duas setas concordam: multiplica coordenada com coordenada e soma, o
que equivale à sombra de uma sobre a outra vezes o comprimento da outra. Positivo indica lados
parecidos, zero indica ângulo reto, negativo indica oposição. Dividindo pelos comprimentos, sobra o
cosseno, que compara só a direção. Neurônios, busca semântica e atenção são variações dessa conta.

Ao fazer vários produtos escalares de uma vez, apareceu uma matriz. Na próxima aula ela deixa de ser
tabela e passa a ser movimento.
