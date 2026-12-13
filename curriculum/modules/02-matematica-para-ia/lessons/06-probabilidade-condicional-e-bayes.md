---
slug: probabilidade-condicional-e-bayes
title: "Probabilidade condicional e Bayes: mudar de ideia na medida certa"
order: 6
objective: Calcular probabilidades condicionais por contagem, aplicar o teorema de Bayes e explicar o efeito da taxa base em classificadores.
estimated_minutes: 60
required: true
skills: [probabilidade-condicional]
labs: [teorema-bayes]
challenges: [posterior-de-um-teste, atualizar-com-evidencias]
resources:
  - slug: 3b1b-bayes
    sections: "Thinking about a sample, Building a formula e Thinking with area"
    why: "Constrói a fórmula a partir de uma amostra de pessoas e de um quadrado de área 1."
  - slug: statquest-bayes
    sections: "Vídeo completo, 14 minutos"
    why: "Segunda explicação, curta, para firmar a relação entre as duas condicionais."
  - slug: d2l-probabilidade
    sections: "Conditional Probability (Conditioning, Bayes' Theorem, and Conditional Independence e Example: Diagnostic Testing)"
    why: "Trabalha o exemplo de diagnóstico, inclusive com um segundo teste."
---

## Intuição

Um alarme de incêndio dispara na sua cozinha. Há fogo? Depende. Se ele toca toda vez que alguém faz
torrada e incêndios são raros, o mais provável é que seja torrada. O alarme é uma boa evidência, mas a
resposta depende também do quanto o fogo era provável **antes** de ele tocar.

Agora com gente de verdade em uma praça. Imagine 10.000 pessoas. Uma doença atinge 1 em cada 100, então
100 estão doentes e 9.900 não. Um teste acerta 90% dos doentes e dá alarme falso em 5% dos saudáveis.
Peça a todos que façam o teste e chame à frente só quem deu positivo:

- dos 100 doentes, 90 vêm à frente;
- dos 9.900 saudáveis, 495 vêm à frente.

Olhe para o grupo: são 585 pessoas, e só 90 estão doentes. Menos de uma em cada seis. O teste não é ruim.
Os saudáveis é que são tantos que 5% deles superam em muito os 90% dos doentes.

Esse gesto de "chamar à frente" é toda a probabilidade condicional. Receber uma informação é **trocar de
grupo**: esquecer quem não se encaixa e recontar a proporção entre os que ficaram.

::lab{slug="teorema-bayes"}

No laboratório, reproduza os números da praça. Depois, mantenha o mesmo teste e torne a doença mais
comum. O que acontece com a resposta? Por fim, compare: para confiar mais em um positivo, ajuda mais
pegar mais doentes ou reduzir os alarmes falsos?

## Explicação técnica

### Condicionar é dividir pelo novo total

$P(A)$ é a fração dos casos em que $A$ ocorre. $P(A \mid B)$, lido "probabilidade de $A$ dado $B$", é a
fração **dentro do grupo em que $B$ ocorre**:

$$P(A \mid B) = \frac{P(A \cap B)}{P(B)}, \qquad P(B) > 0$$

O numerador conta quem tem as duas características. O denominador é o tamanho do novo grupo.

### As duas condicionais são diferentes

$P(\text{positivo} \mid \text{doente}) = 0{,}90$ responde "dos doentes, quantos dão positivo?".
$P(\text{doente} \mid \text{positivo}) \approx 0{,}15$ responde "dos positivos, quantos estão doentes?".
O grupo de referência muda, e o número também. Quase todo cachorro tem quatro patas, mas nem todo animal
de quatro patas é cachorro.

### Teorema de Bayes

As duas leituras partem do mesmo cruzamento:
$P(A \cap B) = P(A \mid B)\,P(B) = P(B \mid A)\,P(A)$. Isolando uma delas:

$$P(H \mid E) = \frac{P(E \mid H)\,P(H)}{P(E)}$$

Cada peça tem nome, com $H$ para hipótese e $E$ para evidência:

| Termo | Nome | Pergunta |
|---|---|---|
| $P(H)$ | priori | quanto eu acreditava antes? |
| $P(E \mid H)$ | verossimilhança | se for verdade, a evidência é esperada? |
| $P(E)$ | evidência | quão comum é ver isto, por qualquer motivo? |
| $P(H \mid E)$ | posteriori | quanto devo acreditar agora? |

O denominador soma os dois caminhos que levam à evidência, com e sem a hipótese verdadeira:

$$P(E) = P(E \mid H)\,P(H) + P(E \mid \neg H)\,P(\neg H)$$

São os 90 mais os 495 da praça, divididos por 10.000.

### A forma de chances

Em vez de probabilidade, use **chances**: quantos a favor para cada um contra. A atualização vira uma
multiplicação:

$$\frac{P(H \mid E)}{P(\neg H \mid E)} = \frac{P(H)}{P(\neg H)} \times
\frac{P(E \mid H)}{P(E \mid \neg H)}$$

O último fator é a **razão de verossimilhança**. No exemplo, $0{,}90 / 0{,}05 = 18$: um positivo
multiplica as chances por 18. Parece muito, mas elas partiram de 1 para 99 e chegaram a 18 para 99.

### Independência

$A$ e $B$ são independentes se saber $B$ não muda nada: $P(A \mid B) = P(A)$. Combinar várias evidências
multiplicando as razões exige que elas sejam independentes **dentro de cada hipótese**. Essa suposição
define o classificador Naive Bayes, e o "ingênuo" do nome vem de ela raramente ser exata.

::check{question="bayes-condicional-invertida"}

## Exemplos práticos

Primeiro por contagem, depois pela fórmula:

```python
pessoas = 10_000
doentes = pessoas * 0.01
saudaveis = pessoas - doentes
positivos_doentes = doentes * 0.90
positivos_saudaveis = saudaveis * 0.05
print(positivos_doentes, positivos_saudaveis)
print(round(positivos_doentes / (positivos_doentes + positivos_saudaveis), 4))

def posterior(priori, sensibilidade, alarme_falso):
    com = sensibilidade * priori
    sem = alarme_falso * (1 - priori)
    return com / (com + sem)

print(round(posterior(0.01, 0.90, 0.05), 4))
```

```text
90.0 495.0
0.1538
0.1538
```

Nada obriga a parar em uma evidência. A posteriori de hoje é a priori de amanhã. Um segundo teste
positivo, supondo que seus erros não dependam dos erros do primeiro:

```python
crenca = 0.01
for teste in [1, 2, 3]:
    crenca = posterior(crenca, 0.90, 0.05)
    print(teste, round(crenca, 3))
```

```text
1 0.154
2 0.766
3 0.983
```

Agora em IA. Um detector acha 95% das fraudes e acusa por engano 2% das compras legítimas. Que fração dos
alertas é fraude de verdade? Essa fração é a **precisão**, e ela depende de quão rara é a fraude:

```python
for taxa_base in [0.2, 0.02, 0.001]:
    print(f"fraudes: {taxa_base:6.1%}  precisão dos alertas: {posterior(taxa_base, 0.95, 0.02):.1%}")
```

```text
fraudes:  20.0%  precisão dos alertas: 92.2%
fraudes:   2.0%  precisão dos alertas: 49.2%
fraudes:   0.1%  precisão dos alertas: 4.5%
```

O modelo é o mesmo nas três linhas. Avaliado em dados balanceados, ele parece ótimo; em produção, com
fraudes raras, quase todo alerta é falso. Esse engano custa caro em projetos reais.

Confirme por simulação, um hábito que pega erros de raciocínio:

```python
import random

sorteio = random.Random(42)
positivos = acertos = 0
for _ in range(200_000):
    doente = sorteio.random() < 0.01
    positivo = sorteio.random() < (0.90 if doente else 0.05)
    positivos += positivo
    acertos += positivo and doente
print("simulação perto da fórmula:", abs(acertos / positivos - 0.1538) < 0.01)
```

```text
simulação perto da fórmula: True
```

## Erros comuns

- **Inverter a condicional.** "O teste acerta 90% dos doentes" não significa "90% dos positivos estão
  doentes". Pergunte sempre: **fração de quem?**
- **Ignorar a taxa base.** Uma evidência forte sobre uma hipótese rara ainda pode deixar a hipótese
  improvável.
- **Usar só a acurácia.** Se 99,9% das compras são legítimas, um detector que nunca alerta acerta 99,9%
  das vezes e não serve para nada.
- **Contar a mesma evidência duas vezes.** Repetir um teste que erra sempre pelo mesmo motivo não
  acrescenta informação. A atualização em sequência supõe independência dentro de cada hipótese.
- **Usar priori zero ou um.** Com $P(H) = 0$, nenhuma evidência muda a crença. Reserve os extremos para
  impossibilidades lógicas.
- **Multiplicar centenas de probabilidades pequenas.** O produto vira zero por falta de precisão. Some
  logaritmos, como fazem os classificadores e os modelos de linguagem.

## Resumo

Condicionar é trocar de grupo e recontar. $P(A \mid B)$ e $P(B \mid A)$ partem do mesmo cruzamento, mas
dividem por totais diferentes. O teorema de Bayes liga as duas: a posteriori é a priori ajustada pela
força da evidência. Na forma de chances, cada evidência multiplica pela razão de verossimilhança. A taxa
base pesa tanto quanto o teste, e é por isso que a precisão de um classificador muda quando a frequência
do que ele procura muda.

Você fechou a primeira volta pela matemática do módulo. No projeto, vai construir um laboratório em que
outra pessoa possa mexer nessas ideias.
