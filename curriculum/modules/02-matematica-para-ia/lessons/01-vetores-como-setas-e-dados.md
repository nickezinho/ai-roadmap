---
slug: vetores-como-setas-e-dados
title: "Vetores: setas, listas e significados"
order: 1
objective: Ler um vetor como seta e como lista de atributos, somar, escalar e medir vetores, e explicar por que distância entre vetores representa diferença entre coisas.
estimated_minutes: 50
required: true
skills: [algebra-vetorial]
labs: [vetores]
challenges: [vetor-unitario, analogia-vetorial]
resources:
  - slug: 3b1b-vetores
    sections: "Interpretations of Vectors e Vector Operations"
    why: "As animações mostram a soma e a escala acontecendo sobre o plano."
  - slug: d2l-algebra-linear
    sections: "Vectors e Norms"
    why: "Conecta a ideia à notação usada em livros de deep learning, com código."
---

## Intuição

Você está em uma praça e alguém pede informação. Você responde: "ande três quadras para leste e
quatro para norte". Essa resposta é um vetor. Ela não diz onde a pessoa está, diz **como se
deslocar**. Serve para quem está na praça e para quem está na padaria.

Desenhe a instrução como uma seta: três passos para a direita, quatro para cima. A seta tem um
comprimento, o quanto se anda em linha reta, e uma direção, para onde se aponta.

Duas coisas naturais se fazem com setas:

- **emendar**: siga a primeira e, de onde parou, siga a segunda. O atalho do começo ao fim é a soma;
- **esticar**: dobre a seta e você anda o dobro na mesma direção. Multiplique por um número negativo
  e ela aponta para o lado oposto.

::lab{slug="vetores"}

Antes de seguir, brinque com duas setas no laboratório e responda: em que posição uma em relação à
outra a soma fica mais comprida? E mais curta? Consegue fazer a soma desaparecer?

Agora, o salto que sustenta a IA. Troque "leste" e "norte" por "duração do filme" e "quantidade de
ação". Cada filme vira um ponto nesse mapa, ou a seta que leva da origem até ele. Filmes parecidos
ficam próximos. **Semelhança virou distância**, e distância o computador sabe calcular. Com
centenas de atributos já não dá para desenhar, mas as regras são as mesmas do plano.

## Explicação técnica

### Três leituras do mesmo objeto

Um vetor de dimensão $n$ é uma lista ordenada de $n$ números. A mesma lista pode ser vista como uma
seta, como um ponto ou como a ficha de um item. Escrevemos em negrito ou com uma seta em cima:

$$\mathbf{v} = \begin{bmatrix} 3 \\ 4 \end{bmatrix}, \qquad \mathbf{v} \in \mathbb{R}^2$$

O símbolo $\mathbb{R}^2$ diz apenas "duas coordenadas reais". O componente $v_1$ é o primeiro número;
atenção, porque em Python ele é `v[0]`.

### Soma e escala

Emendar setas equivale a somar coordenada por coordenada. Esticar equivale a multiplicar todas pelo
mesmo número, chamado **escalar**:

$$\mathbf{u} + \mathbf{v} = \begin{bmatrix} u_1 + v_1 \\ u_2 + v_2 \end{bmatrix}, \qquad
c\,\mathbf{v} = \begin{bmatrix} c\,v_1 \\ c\,v_2 \end{bmatrix}$$

Faz sentido: o total andado para leste é o leste da primeira seta mais o leste da segunda, e o
norte não interfere.

### Diferença

$\mathbf{u} - \mathbf{v}$ é a seta que vai **de $\mathbf{v}$ até $\mathbf{u}$**, quando as duas saem
da origem. Para conferir o sentido, pense em números: $5 - 3 = 2$ é quanto falta para ir de 3 a 5.

### Comprimento

As duas coordenadas de uma seta no plano são os catetos de um triângulo retângulo, e a seta é a
hipotenusa. Pitágoras dá o comprimento, ou **norma**. Com mais dimensões, somam-se mais quadrados:

$$\lVert \mathbf{v} \rVert = \sqrt{v_1^2 + v_2^2 + \cdots + v_n^2}$$

A distância entre dois pontos é o comprimento da diferença: $\lVert \mathbf{u} - \mathbf{v} \rVert$.

### Direção pura

Dividir um vetor pela própria norma produz um **vetor unitário**: mesma direção, comprimento 1.

$$\hat{\mathbf{v}} = \frac{\mathbf{v}}{\lVert \mathbf{v} \rVert}$$

Isso separa "para onde" de "quanto". O vetor nulo não aponta para lugar nenhum e não pode ser
normalizado.

::check{question="vetores-diferenca-sentido"}

## Exemplos práticos

Confira as contas da praça:

```python
import numpy as np

casa_praca = np.array([3.0, 4.0])
praca_mercado = np.array([2.0, -4.0])
print("caminho total:", casa_praca + praca_mercado)
print("comprimentos:", np.linalg.norm(casa_praca), np.linalg.norm(casa_praca + praca_mercado))
print("direção:", casa_praca / np.linalg.norm(casa_praca))
```

```text
caminho total: [5. 0.]
comprimentos: 5.0 5.0
direção: [0.6 0.8]
```

Os deslocamentos para norte se cancelaram. Andou-se 5 no primeiro trecho e cerca de 4,5 no segundo,
mas em linha reta o mercado está a apenas 5 de casa. O comprimento da soma nunca passa da soma dos
comprimentos, e é por isso que atalhos existem.

Agora, vetores como fichas. Cada filme tem três notas de 0 a 10, inventadas para este exemplo: ação,
romance e humor.

```python
filmes = {
    "Explosão Final": np.array([9.0, 1.0, 3.0]),
    "Amor em Maio":   np.array([1.0, 9.0, 5.0]),
    "Missão Dupla":   np.array([8.0, 2.0, 5.0]),
}
gostei = filmes["Explosão Final"]
for nome, v in filmes.items():
    print(f"{nome:15s} distância {np.linalg.norm(v - gostei):.2f}")
```

```text
Explosão Final  distância 0.00
Amor em Maio    distância 11.49
Missão Dupla    distância 2.45
```

O recomendador mais simples do mundo sugere "Missão Dupla". Ninguém programou a regra "filmes de ação
combinam entre si"; ela saiu da geometria.

A escala dos atributos muda tudo. Acrescente a duração em minutos e veja quem manda na distância:

```python
a = np.array([9.0, 1.0, 95.0])     # ação, romance, minutos
b = np.array([1.0, 9.0, 96.0])     # oposto no gosto, duração parecida
c = np.array([9.0, 1.0, 140.0])    # idêntico no gosto, mais longo
print(round(float(np.linalg.norm(a - b)), 1), round(float(np.linalg.norm(a - c)), 1))
```

```text
11.4 45.0
```

A duração esmagou o gosto só porque é medida em números maiores. Por isso se padronizam atributos
antes de comparar, exatamente como você fez no desafio de NumPy.

## Erros comuns

- **Confundir o ponto com o deslocamento.** "Estou em (3, 4)" e "ande (3, 4)" usam a mesma lista, mas
  respondem a perguntas diferentes. Somar deslocamentos faz sentido; somar dois endereços, em geral,
  não.
- **Inverter a diferença.** $\mathbf{u} - \mathbf{v}$ aponta para $\mathbf{u}$. Trocar a ordem mantém
  o comprimento e inverte a seta, um erro que faz um otimizador caminhar para o lado errado.
- **Somar comprimentos.** Andar 3 e depois 4 só dá 7 se for na mesma direção. Some os vetores primeiro
  e meça depois.
- **Comparar atributos em escalas diferentes.** Sem padronização, o atributo de números maiores decide
  sozinho.
- **Normalizar o vetor nulo.** A divisão por zero gera `nan`. Trate esse caso antes.
- **Somar listas de Python.** `[3, 4] + [2, -4]` concatena e devolve quatro itens. Para somar
  coordenadas, use arrays.

## Resumo

Um vetor é uma lista ordenada de números que pode ser lida como seta, ponto ou ficha de atributos.
Somar é emendar setas, escalar é esticá-las, e a diferença $\mathbf{u} - \mathbf{v}$ leva de
$\mathbf{v}$ a $\mathbf{u}$. A norma mede o comprimento por Pitágoras em qualquer dimensão, e dividir
por ela deixa só a direção. Quando dados viram vetores, semelhança vira proximidade, desde que os
atributos estejam em escalas comparáveis.

Distância é um modo de comparar. O próximo, ainda mais usado em IA, pergunta se duas setas apontam
para o mesmo lado: o produto escalar.
