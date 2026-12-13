---
slug: gradiente-descendente-na-pratica
title: "Gradiente descendente: descer com passos medidos"
order: 5
objective: Implementar o gradiente descendente, ajustar a taxa de aprendizado lendo a curva de perda e treinar uma regressão linear do zero.
estimated_minutes: 65
required: true
skills: [otimizacao-numerica, calculo-diferencial]
labs: [gradiente-descendente]
challenges: [descida-passo-a-passo, regressao-por-gradiente]
resources:
  - slug: 3b1b-gradiente-descendente
    sections: "The Cost Function, Minimizing the Cost Function e Another Way to Think About The Gradient"
    why: "Mostra o mesmo algoritmo treinando uma rede que reconhece dígitos."
  - slug: statquest-gradiente-descendente
    sections: "Vídeo completo, 24 minutos"
    why: "Refaz as contas devagar, passo a passo, com um exemplo pequeno."
  - slug: d2l-descida-gradiente
    sections: "Optimization Landscapes and the Condition Number e The Descent Guarantee and Stability of Minima"
    why: "Aprofundamento opcional: explica com rigor por que vales alongados são difíceis."
---

## Intuição

Você está em uma montanha sob neblina fechada e quer chegar ao vale. Não vê nada além dos próprios pés,
mas sente a inclinação do chão. A estratégia sensata é simples: sinta para que lado desce, dê um passo,
pare e sinta de novo. Repita até o chão ficar plano.

A única decisão sua é o **tamanho do passo**:

- passos de formiga chegam, mas você pode passar a noite na montanha;
- passos de gigante pulam o vale e param na encosta oposta, talvez mais alto do que antes;
- um bom passo avança rápido na encosta e se acalma perto do fundo.

Repare que o algoritmo já se acalma sozinho. O passo é proporcional à inclinação, então encosta íngreme
dá passo longo e chão quase plano dá passo curto.

::lab{slug="gradiente-descendente"}

Faça três experiências com o mesmo ponto de partida: uma taxa pequena, uma média e uma grande demais.
Antes de cada uma, **preveja** o desenho do caminho. Depois, observe a perda a cada passo. Você consegue
reconhecer, só pela curva, qual das três aconteceu?

Agora troque a montanha pelo erro de um modelo. Cada lugar do mapa é uma escolha de parâmetros, a
altitude é o erro médio nos dados, e descer é aprender. A neblina também é real: com milhões de
parâmetros, ninguém enxerga o terreno inteiro. Só se conhece a inclinação local.

## Explicação técnica

### A regra

Com parâmetros $\boldsymbol{\theta}$ e perda $L$, repita:

$$\boldsymbol{\theta} \leftarrow \boldsymbol{\theta} - \eta \, \nabla L(\boldsymbol{\theta})$$

O sinal de menos inverte a seta da maior subida. O número $\eta$ (eta) é a **taxa de aprendizado**.

### Por que a taxa decide tudo

Tome $L(x) = (x - 3)^2$, com mínimo em 3 e derivada $2(x - 3)$. Um passo faz

$$x_{\text{novo}} - 3 = (x - 3) - 2\eta(x - 3) = (1 - 2\eta)(x - 3)$$

Ou seja, a distância até o mínimo é multiplicada por $(1 - 2\eta)$ a cada passo. Todo o comportamento
sai dessa linha:

| $\eta$ | Fator | Comportamento |
|---|---|---|
| $0{,}1$ | $0{,}8$ | aproxima-se suavemente |
| $0{,}5$ | $0$ | chega em um passo |
| $0{,}9$ | $-0{,}8$ | salta de um lado ao outro, cada vez mais perto |
| $1$ | $-1$ | oscila para sempre |
| $1{,}1$ | $-1{,}2$ | diverge: cada salto é maior que o anterior |

O limite depende da **curvatura**. Se o vale fosse mais fechado, como em $10(x-3)^2$, o fator seria
$(1 - 20\eta)$, e até $\eta = 0{,}11$ divergiria. Não existe taxa boa em geral, existe taxa boa para um
terreno.

### Vales alongados

Com duas variáveis de curvaturas muito diferentes, uma taxa segura para a direção fechada é lenta
demais para a direção aberta. O caminho ziguezagueia. Padronizar os atributos arredonda o vale, e esse é
um dos motivos práticos do pré-processamento.

### Mínimo local e global

Em um terreno com vários vales, o ponto de chegada depende do ponto de partida. Na regressão linear com
erro quadrático existe um vale só, em forma de tigela, e descer sempre leva ao mínimo, se a taxa for
adequada. Em redes neurais, o terreno é mais complicado.

### Lotes

Calcular o gradiente com todos os dados a cada passo é caro. O gradiente descendente **estocástico**
usa uma amostra pequena, o minilote. A seta fica tremida, mas em média aponta para o lado certo, e
cabem muito mais passos no mesmo tempo.

::check{question="descida-fator-de-contracao"}

## Exemplos práticos

Confira a tabela no código:

```python
def descer(eta, x=0.0, passos=8):
    caminho = [x]
    for _ in range(passos):
        x = x - eta * 2 * (x - 3)
        caminho.append(x)
    return caminho

for eta in [0.1, 0.9, 1.1]:
    print(eta, [round(v, 2) for v in descer(eta)[:6]])
```

```text
0.1 [0.0, 0.6, 1.08, 1.46, 1.77, 2.02]
0.9 [0.0, 5.4, 1.08, 4.54, 1.77, 3.98]
1.1 [0.0, 6.6, -1.32, 8.18, -3.22, 10.46]
```

O primeiro chega de um lado só, o segundo salta sobre o 3 e se aproxima, o terceiro se afasta.

Agora, aprender de dados. Os pontos abaixo seguem $y = 2x + 1$ com um pouco de ruído, gerado com semente
fixa. O modelo é $\hat{y} = wx + b$ e a perda é o erro quadrático médio:

$$L(w, b) = \frac{1}{n}\sum_{i}(w x_i + b - y_i)^2$$

Chamando o erro de $e_i = w x_i + b - y_i$, a regra da cadeia dá

$$\frac{\partial L}{\partial w} = \frac{2}{n}\sum_i e_i\,x_i, \qquad
\frac{\partial L}{\partial b} = \frac{2}{n}\sum_i e_i$$

```python
import numpy as np

rng = np.random.default_rng(0)
x = np.linspace(-1, 1, 50)
y = 2 * x + 1 + rng.normal(0, 0.1, size=50)

w, b, eta = 0.0, 0.0, 0.3
perdas = []
for passo in range(100):
    erro = w * x + b - y
    perdas.append(float((erro ** 2).mean()))
    grad_w = 2 * (erro * x).mean()
    grad_b = 2 * erro.mean()
    w, b = w - eta * grad_w, b - eta * grad_b

print("perda caiu em todos os passos:", all(d <= a + 1e-12 for a, d in zip(perdas, perdas[1:])))
print("perto de 2 e de 1:", abs(w - 2) < 0.1, abs(b - 1) < 0.1)
```

```text
perda caiu em todos os passos: True
perto de 2 e de 1: True True
```

Ninguém informou a inclinação nem o deslocamento: eles foram encontrados descendo. Compare com a solução
exata por mínimos quadrados, que existe para este problema:

```python
A = np.column_stack([x, np.ones_like(x)])
exato, *_ = np.linalg.lstsq(A, y, rcond=None)
print("diferença para a solução exata:", bool(np.abs(exato - [w, b]).max() < 1e-6))
```

```text
diferença para a solução exata: True
```

Se há solução exata, por que descer? Porque ela é exceção. Para redes neurais não existe fórmula, e o
gradiente continua disponível.

Por fim, um vale alongado, $L = x^2 + 25y^2$. A taxa que serve para $y$ deixa $x$ para trás:

```python
p = np.array([5.0, 1.0])
for _ in range(20):
    p = p - 0.03 * np.array([2 * p[0], 50 * p[1]])
print(p.round(4))
```

```text
[1.4505 0.    ]
```

## Erros comuns

- **Somar o gradiente em vez de subtrair.** A perda sobe desde o primeiro passo. Se isso acontecer com
  qualquer taxa, confira o sinal antes de tudo.
- **Atualizar `w` e usar o novo valor no gradiente de `b`.** Calcule todos os gradientes no mesmo ponto e
  só depois atualize.
- **Insistir no treino com perda crescente ou `nan`.** Mais passos não salvam uma divergência. Divida a
  taxa por 3 ou por 10 e recomece.
- **Concluir que "convergiu" porque a perda parou de cair.** A taxa pode ser pequena demais, ou o ponto
  pode ser um platô. Aumente a taxa por alguns passos e observe.
- **Pular a padronização.** Atributos em escalas distintas criam o vale alongado.
- **Comparar taxas com pontos de partida diferentes.** Mude uma coisa por vez e fixe a semente.

## Resumo

Gradiente descendente é medir a inclinação, dar um passo contra ela e repetir. A taxa de aprendizado
define se o caminho rasteja, converge, oscila ou explode, e o limite depende da curvatura do terreno. Em
uma parábola, cada passo multiplica a distância até o mínimo por um fator, e isso explica os quatro
comportamentos. A curva de perda é o painel de controle: aprenda a lê-la. Padronizar atributos arredonda
o vale, e minilotes trocam precisão por velocidade.

Até aqui, tudo era determinado. Falta a linguagem para lidar com o que não se sabe ao certo:
probabilidade.
