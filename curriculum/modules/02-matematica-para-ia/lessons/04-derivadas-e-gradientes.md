---
slug: derivadas-e-gradientes
title: "Derivadas e gradientes: sentir a inclinação"
order: 4
objective: Interpretar a derivada como sensibilidade, o gradiente como direção de maior subida, e conferir numericamente um gradiente calculado à mão.
estimated_minutes: 60
required: true
skills: [calculo-diferencial]
labs: [gradiente-descendente]
challenges: [derivada-de-polinomio, gradiente-do-erro-quadratico]
resources:
  - slug: 3b1b-derivada
    sections: "Position and Velocity, The Paradox e Tangent Lines"
    why: "Discute com cuidado o que significa uma taxa em um único instante."
  - slug: d2l-calculo
    sections: "Derivatives, Partial Derivatives and Gradients, Numerical Precision Limits of Finite Differences e The Gradient and Steepest Descent"
    why: "Mostra as regras de derivação e por que um passo pequeno demais estraga a conta."
---

## Intuição

Você está no chuveiro e a água está fria. Gira o registro um tiquinho e espera. Esquentou muito? O
registro é sensível. Mal mudou? É preciso girar mais. Você não conhece a fórmula do encanamento, mas
tem a informação que importa: **se eu mexer um pouco aqui, quanto muda ali?** Essa pergunta é a
derivada.

Outra imagem: você anda de olhos vendados em um terreno ondulado. Arrasta o pé um pouco para a frente e
sente se o chão sobe ou desce, e com que força. A derivada é a inclinação sob os seus pés. Ela é
**local**: diz o que acontece aqui, não do outro lado do morro.

Em um terreno de verdade, você pode ir em qualquer direção. Tateie para leste: sobe pouco. Tateie para
norte: sobe muito. Junte as duas medidas em uma seta, que aponta mais para o norte do que para o leste.
Essa seta é o **gradiente**. Ela mostra para onde o chão sobe mais depressa, e o comprimento dela diz o
quanto é íngreme. Para descer, vá para o lado contrário.

::lab{slug="gradiente-descendente"}

Por ora, use o laboratório só para observar a inclinação, sem se preocupar em chegar ao fundo. Compare um
ponto no alto da encosta com outro perto do vale: onde a inclinação é maior? E exatamente no fundo, quanto
ela vale? Guarde as respostas.

Treinar um modelo é isso. O terreno é o erro, as coordenadas são os parâmetros, e o gradiente diz como
cada parâmetro influencia o erro.

## Explicação técnica

### Da razão à derivada

A inclinação média entre $x$ e $x + h$ é "quanto subiu dividido por quanto andou":

$$\frac{f(x + h) - f(x)}{h}$$

Encolha o passo $h$. Em uma curva suave, a razão se aproxima de um valor, a derivada:

$$f'(x) = \lim_{h \to 0} \frac{f(x + h) - f(x)}{h}$$

Veja com $f(x) = x^2$:

$$\frac{(x+h)^2 - x^2}{h} = \frac{2xh + h^2}{h} = 2x + h \;\longrightarrow\; 2x$$

No ponto $x = 3$, a derivada é 6: um empurrão pequeno $\Delta x$ em $x$ muda $f$ em cerca de
$6\,\Delta x$. Essa leitura, $\Delta f \approx f'(x)\,\Delta x$, é a mais útil em IA.

### Regras suficientes para começar

| Função | Derivada | Ideia |
|---|---|---|
| $c$ | $0$ | constante não muda |
| $x^n$ | $n\,x^{n-1}$ | potência |
| $c\,f(x)$ | $c\,f'(x)$ | escala passa direto |
| $f(x) + g(x)$ | $f'(x) + g'(x)$ | variações se somam |
| $f(g(x))$ | $f'(g(x))\,g'(x)$ | sensibilidades em cadeia se multiplicam |

A última é a **regra da cadeia**. Se girar o registro em 1 grau muda a vazão em 2 unidades, e cada
unidade de vazão muda a temperatura em 3 graus, o registro muda a temperatura em 6. Uma aula própria
tratará dela, porque é o motor da retropropagação.

### Várias variáveis

A **derivada parcial** $\frac{\partial f}{\partial x}$ mede a sensibilidade a $x$ com as outras variáveis
paradas. O gradiente reúne todas:

$$\nabla f(x, y) = \begin{bmatrix} \partial f / \partial x \\ \partial f / \partial y \end{bmatrix}$$

Por que ele aponta para a maior subida? Dê um passo pequeno $\mathbf{d}$. A mudança em $f$ é
aproximadamente $\nabla f \cdot \mathbf{d}$, um produto escalar. Entre passos de mesmo comprimento, o
produto escalar é máximo quando $\mathbf{d}$ está alinhado com $\nabla f$. É a aula 2 trabalhando aqui.

### Onde a inclinação é zero

No fundo de um vale, a derivada é zero. Mas isso também ocorre no topo de um morro e em pontos de sela,
que sobem em uma direção e descem em outra. Gradiente nulo indica "chão plano aqui", não "cheguei ao
melhor lugar".

::check{question="derivadas-aproximacao-local"}

## Exemplos práticos

Observe a razão se aproximando da derivada de $x^2$ em $x = 3$:

```python
def f(x):
    return x ** 2

for h in [1.0, 0.1, 0.01, 0.001]:
    print(h, round((f(3 + h) - f(3)) / h, 6))
```

```text
1.0 7.0
0.1 6.1
0.01 6.01
0.001 6.001
```

O erro é exatamente $h$, como a conta previu. Medir dos dois lados cancela essa parte e melhora muito a
aproximação. É a **diferença central**:

$$f'(x) \approx \frac{f(x + h) - f(x - h)}{2h}$$

Seria melhor usar $h$ minúsculo? Teste com $x^3$, cuja derivada em 1 é 3:

```python
def g(x):
    return x ** 3

for h in [1e-1, 1e-5, 1e-15]:
    estimativa = (g(1 + h) - g(1 - h)) / (2 * h)
    print(f"h={h:.0e}  erro abaixo de 1e-8: {abs(estimativa - 3) < 1e-8}")
```

```text
h=1e-01  erro abaixo de 1e-8: False
h=1e-05  erro abaixo de 1e-8: True
h=1e-15  erro abaixo de 1e-8: False
```

Com $h$ grande, a curva não parece reta. Com $h$ minúsculo, subtraem-se dois números quase iguais e a
precisão do `float` acaba. Valores perto de `1e-5` costumam ser um bom compromisso.

Agora, o gradiente de $f(x, y) = x^2 + 3y^2$. À mão, $\nabla f = (2x, 6y)$. Confira numericamente:

```python
import numpy as np

def f2(p):
    return p[0] ** 2 + 3 * p[1] ** 2

def gradiente_numerico(funcao, p, h=1e-5):
    g = np.zeros_like(p)
    for i in range(len(p)):
        passo = np.zeros_like(p)
        passo[i] = h
        g[i] = (funcao(p + passo) - funcao(p - passo)) / (2 * h)
    return g

p = np.array([2.0, 1.0])
print("à mão:   ", np.array([2 * p[0], 6 * p[1]]))
print("numérico:", gradiente_numerico(f2, p).round(6))
```

```text
à mão:    [4. 6.]
numérico: [4. 6.]
```

Essa comparação se chama **verificação de gradiente**. Se os dois discordam, há um erro na sua conta ou
no seu código. Por que não usar sempre o numérico? Ele exige duas avaliações da função por parâmetro, o
que é impraticável com milhões deles.

Teste também a promessa da maior subida, comparando passos de mesmo comprimento em direções diferentes:

```python
g = gradiente_numerico(f2, p)
direcoes = {"gradiente": g / np.linalg.norm(g), "só x": np.array([1.0, 0.0]),
            "só y": np.array([0.0, 1.0]), "contra": -g / np.linalg.norm(g)}
for nome, d in direcoes.items():
    print(f"{nome:10s} {f2(p + 0.01 * d) - f2(p):+.4f}")
```

```text
gradiente  +0.0723
só x       +0.0401
só y       +0.0603
contra     -0.0719
```

## Erros comuns

- **Tratar a derivada como previsão de longo alcance.** Ela vale perto do ponto. Com $x = 3$ e um
  empurrão de 1, $x^2$ aumenta 7, não 6.
- **Esquecer a regra da cadeia.** A derivada de $(3x + 1)^2$ é $2(3x + 1) \cdot 3$. O fator 3 some com
  facilidade, e a verificação numérica acusa na hora.
- **Confundir o gradiente com um ponto no gráfico.** Ele mora no espaço dos parâmetros, o mapa visto de
  cima, e não aponta para o céu.
- **Achar que gradiente zero é sempre mínimo.** Pode ser topo ou sela.
- **Escolher $h$ minúsculo "para ser mais preciso".** O arredondamento domina e o resultado piora.
- **Atualizar uma variável antes de medir a outra.** O gradiente é medido com todas no mesmo ponto.
  Alterar $x$ antes de calcular a parcial em $y$ mistura dois lugares.

## Resumo

A derivada responde quanto a saída muda quando se mexe um pouco na entrada. Ela nasce de uma razão com
passo cada vez menor e vale localmente. Com várias variáveis, cada derivada parcial mede uma
sensibilidade, e o gradiente as reúne em uma seta que aponta para a maior subida, com comprimento igual à
inclinação nessa direção. Diferenças centrais conferem gradientes calculados à mão. Gradiente nulo
indica chão plano, não necessariamente o melhor ponto.

Se a seta mostra a subida, o caminho contrário desce. Repetir esse passo é o algoritmo que treina quase
todos os modelos desta trilha.
