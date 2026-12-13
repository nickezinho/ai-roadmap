---
slug: complexidade-e-desempenho
title: "Desempenho: prever o crescimento e medir o tempo"
order: 11
objective: Estimar como o tempo de um programa cresce com a entrada, medir com repetição e otimizar apenas o trecho que domina o tempo total.
estimated_minutes: 60
required: true
skills: [eficiencia-de-codigo]
labs: []
challenges: [par-com-soma, busca-binaria]
resources:
  - slug: python-timeit
    sections: "Basic examples, Python interface e Exemplos"
    why: "Explica por que repetir a medição e por que olhar o menor tempo."
  - slug: python-profiling
    sections: "Introduction to profiling, Choosing a profiler, Understanding profile output e Legacy compatibility"
    why: "Mostra como achar o trecho lento. A última seção explica a relação com o nome cProfile."
---

## Intuição

Você procura um nome em uma lista telefônica de papel. Folhear página por página funciona, mas o dobro de
páginas dá o dobro de trabalho. Agora abra no meio: o nome vem antes ou depois? Jogue fora a metade errada e
repita. Com o dobro de páginas, você abre o livro **uma vez a mais**. Só isso.

Agora imagine uma festa em que cada pessoa cumprimenta todas as outras. Com 10 pessoas, são 45 apertos de mão.
Com 100, são 4.950. Dez vezes mais gente, cerca de cem vezes mais apertos.

Esses são três **jeitos de crescer**. E o jeito de crescer importa mais que a velocidade da máquina. Um
computador dez vezes mais rápido ajuda pouco em uma festa que cresce ao quadrado: com pouco mais do triplo de
convidados, a vantagem acabou.

Por isso há duas perguntas diferentes. "Como o trabalho cresce?" se responde com lápis e papel, antes de
rodar. "Quanto tempo leva?" se responde com relógio, nunca com palpite. Quem confunde as duas passa a tarde
acelerando um trecho que ocupa 2% do tempo.

## Explicação técnica

### A notação

Conte os passos em função do tamanho $n$ e guarde só o termo que domina, sem constantes. Se são
$3n^2 + 10n + 5$ passos, diz-se $O(n^2)$: para $n$ grande, o resto vira detalhe.

| Ordem | Dobrar $n$ faz o trabalho... | Exemplo |
|---|---|---|
| $O(1)$ | não mudar | buscar chave em dicionário, em média |
| $O(\log n)$ | somar um passo | busca binária |
| $O(n)$ | dobrar | percorrer uma lista |
| $O(n \log n)$ | pouco mais que dobrar | ordenar |
| $O(n^2)$ | quadruplicar | comparar todos com todos |
| $O(2^n)$ | elevar ao quadrado | testar todos os subconjuntos |

### Ler o custo no código

- Trechos em sequência **somam**, e vence o maior.
- Laços aninhados **multiplicam**.
- Chamadas escondem laços: `x in lista`, `lista.insert(0, x)`, `lista[1:]` e `max(lista)` percorrem os itens.

O último ponto é o mais traiçoeiro. Um laço que parece simples, com `if x in vistos` e `vistos` sendo uma
lista, é $O(n^2)$.

### Trocar memória por tempo

O remédio mais comum é guardar o que já foi visto em um conjunto ou dicionário. Gasta-se $O(n)$ de memória e
o custo cai de $O(n^2)$ para $O(n)$. Outro é **ordenar uma vez** para depois buscar muitas vezes pela metade.

### O limite da notação

Ela esconde constantes. `sum(lista)` em Python e `array.sum()` em NumPy são ambos $O(n)$, e você mediu a
diferença. Para $n$ pequeno, um algoritmo "pior" pode ganhar. A notação diz quem vence quando os dados
crescem, e só a medição diz quem vence hoje.

### Medir

`timeit` repete o trecho muitas vezes. Entre repetições, use o **menor** valor: os maiores refletem
interferência de outros programas. Para saber *onde* está o tempo, use um **perfilador**, que mostra quantas
vezes cada função rodou e quanto durou: `python -m cProfile -s cumtime programa.py`. No Python 3.15, a mesma
ferramenta também atende por `profiling.tracing`.

Se um trecho ocupa uma fração $p$ do tempo e fica $s$ vezes mais rápido, o ganho total é

$$\text{ganho} = \frac{1}{(1 - p) + p/s}$$

Com $p = 0{,}05$, mesmo um trecho infinitamente rápido rende cerca de 5%. É a **lei de Amdahl**, e ela manda
medir antes de otimizar.

::check{question="desempenho-dobrar-entrada"}

## Exemplos práticos

Conte passos em vez de segundos. Assim o resultado é o mesmo em qualquer máquina:

```python
def duplicados_quadratico(itens):
    passos = 0
    for i in range(len(itens)):
        for j in range(i + 1, len(itens)):
            passos += 1
            if itens[i] == itens[j]:
                return True, passos
    return False, passos

def duplicados_linear(itens):
    passos, vistos = 0, set()
    for x in itens:
        passos += 1
        if x in vistos:
            return True, passos
        vistos.add(x)
    return False, passos

for n in [100, 200, 400]:
    print(n, duplicados_quadratico(list(range(n)))[1], duplicados_linear(list(range(n)))[1])
```

```text
100 4950 100
200 19900 200
400 79800 400
```

Ao dobrar $n$, a primeira coluna quadruplica e a segunda dobra. São os apertos de mão da festa:
$n(n-1)/2$.

A lista telefônica, com a mesma ideia da depuração por metades:

```python
def posicao(ordenada, alvo):
    inicio, fim, passos = 0, len(ordenada), 0
    while inicio < fim:
        passos += 1
        meio = (inicio + fim) // 2
        if ordenada[meio] < alvo:
            inicio = meio + 1
        else:
            fim = meio
    achou = inicio < len(ordenada) and ordenada[inicio] == alvo
    return (inicio if achou else None), passos

print(posicao(range(1_000), 777))
print(posicao(range(1_000_000), 777_777)[1], "passos em um milhão")
```

```text
(777, 10)
20 passos em um milhão
```

Mil vezes mais dados custaram só dez passos a mais. Na prática, use o módulo `bisect`.

Agora, medir tempo do jeito certo. Os valores dependem da máquina, portanto não há saída esperada:

```python
import timeit

dados = list(range(5_000))
como_conjunto = set(dados)
for nome, colecao in [("lista", dados), ("conjunto", como_conjunto)]:
    melhor = min(timeit.repeat(lambda: 4_999 in colecao, number=1_000, repeat=5))
    print(f"{nome}: {melhor / 1_000 * 1e6:.3f} microssegundos por busca")
```

E a lei de Amdahl, para decidir onde gastar a tarde:

```python
def ganho(p, s):
    return 1 / ((1 - p) + p / s)

print(f"5% do tempo, 100 vezes mais rápido: {ganho(0.05, 100):.2f}x")
print(f"80% do tempo, 2 vezes mais rápido:  {ganho(0.80, 2):.2f}x")
```

```text
5% do tempo, 100 vezes mais rápido: 1.05x
80% do tempo, 2 vezes mais rápido:  1.67x
```

## Erros comuns

- **Otimizar por palpite.** A intuição sobre o trecho lento costuma errar. Rode o perfilador primeiro.
- **Medir uma vez só.** Você viu isso na aula de NumPy: uma execução isolada pode inverter o resultado.
- **Incluir a preparação na medição.** Se a leitura do arquivo está dentro do cronômetro, você mede o disco.
- **Testar só com dados pequenos.** Um $O(n^2)$ com cem itens parece instantâneo. Teste com dois tamanhos e
  compare a razão entre os tempos.
- **Remontar o conjunto a cada volta.** `if x in set(lista)` dentro do laço volta a ser $O(n^2)$.
- **Sacrificar clareza por um ganho que ninguém percebe.** Código ilegível custa todos os dias.

## Resumo

A notação $O$ descreve como o trabalho cresce e se lê no código: sequência soma, aninhamento multiplica,
chamadas escondem laços. Trocar uma lista por um conjunto é a melhoria mais frequente. A notação prevê o
futuro com dados maiores, e o relógio informa o presente, com repetição e menor tempo. Antes de otimizar, use
um perfilador: só vale a pena acelerar o que ocupa boa parte do total.

Seu código já é correto, legível e rápido o bastante. O próximo desafio é fazê-lo rodar fora da sua máquina.
