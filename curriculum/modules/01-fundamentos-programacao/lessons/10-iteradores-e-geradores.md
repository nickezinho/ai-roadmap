---
slug: iteradores-e-geradores
title: "Geradores: processar sem carregar tudo"
order: 10
objective: Explicar o protocolo de iteração, escrever geradores e montar pipelines que processam dados maiores que a memória.
estimated_minutes: 55
required: true
skills: [eficiencia-de-codigo]
labs: []
challenges: [em-lotes, janela-deslizante]
resources:
  - slug: python-tutorial-classes
    sections: "Iteradores, Geradores e Expressões geradoras"
    why: "Três seções curtas que mostram o que o for faz por baixo."
  - slug: python-funcional
    sections: "Iteradores, Geradores e O módulo itertools"
    why: "Apresenta ferramentas prontas para combinar fluxos, como islice, chain e groupby."
---

## Intuição

Você quer um copo d'água. Um jeito é encher uma piscina, carregá-la até a cozinha e servir um copo. O outro
é abrir a torneira. A água vem quando você pede e para quando você fecha.

Uma lista é a piscina: todos os valores existem ao mesmo tempo. Um **gerador** é a torneira: sabe produzir o
próximo valor, mas só o faz quando alguém pede. Para dez números, tanto faz. Para um arquivo de 200
gigabytes em um computador com 16, a piscina simplesmente não cabe.

Há outra consequência bonita. Ligue canos à torneira: um filtro, depois um aquecedor. Ninguém espera a
piscina inteira ser filtrada para começar a aquecer. Cada gota passa por todos os canos e chega ao copo. Se
você só queria um copo, só um copo foi filtrado.

É assim que conjuntos de treino gigantes alimentam um modelo: em lotes, produzidos no momento em que são
necessários. E é assim que um modelo de linguagem responde aos poucos, pedaço por pedaço.

O preço: a água que passou não volta. Quer de novo? Abra a torneira outra vez.

## Explicação técnica

### O que o `for` faz

Um **iterável** é algo que se pode percorrer. Ao começar, o `for` pede a ele um **iterador** com `iter()`, e
depois pede valores com `next()` até receber o sinal de fim, a exceção `StopIteration`:

```python
it = iter(["a", "b"])
print(next(it), next(it))
try:
    next(it)
except StopIteration:
    print("fim")
```

```text
a b
fim
```

A lista é iterável e cria um iterador novo a cada pedido, por isso pode ser percorrida várias vezes. Um
iterador guarda a posição atual e **se esgota**.

### `yield`

Uma função com `yield` é um gerador. Chamá-la **não executa o corpo**: devolve um iterador pausado. Cada
`next()` roda até o próximo `yield`, entrega o valor e congela ali, com todas as variáveis intactas:

```python
def contar(n):
    print("começou")
    for i in range(n):
        yield i
    print("acabou")

g = contar(2)
print("criado")
print(next(g))
print(list(g))
```

```text
criado
começou
0
acabou
[1]
```

Acompanhe com atenção: "criado" aparece antes de "começou", porque nada rodou na criação. O `list(g)` recebeu
só o que restava.

### Expressão geradora

Troque os colchetes de uma compreensão por parênteses e ela vira um gerador. Como argumento único, os
parênteses extras são dispensáveis: `sum(x * x for x in dados)`. Use quando o resultado será percorrido uma
vez e descartado.

### Encadear

Um gerador pode consumir outro. Nada acontece até alguém, na ponta, pedir. `yield from outro` repassa todos
os valores de outro iterável. O módulo `itertools` traz peças prontas: `islice` corta, `chain` emenda,
`batched`, a partir do Python 3.12, agrupa.

### Quando a lista é melhor

Use lista quando precisar do tamanho, de índices, de ordenar ou de percorrer mais de uma vez. Um gerador não
tem `len`. Para dados pequenos, a lista também é mais simples de depurar.

::check{question="geradores-segunda-volta"}

## Exemplos práticos

Um pipeline que conta o que de fato foi processado. O contador prova que só o necessário passou pelos canos:

```python
from itertools import islice

lidas = 0

def ler_linhas(total):
    global lidas
    for i in range(total):
        lidas += 1
        yield f"{i},{'ok' if i % 3 else 'erro'}"

def separar(linhas):
    for linha in linhas:
        numero, estado = linha.split(",")
        yield int(numero), estado

def so_validas(pares):
    return (numero for numero, estado in pares if estado == "ok")

fluxo = so_validas(separar(ler_linhas(1_000_000)))
print(list(islice(fluxo, 3)), "linhas lidas:", lidas)
```

```text
[1, 2, 4] linhas lidas: 5
```

Havia um milhão de linhas disponíveis, e cinco foram lidas. Na versão com listas, o milhão inteiro seria
lido, separado e filtrado antes de se pegar três. O `global` está aqui só para a demonstração.

A operação mais comum em treino, agrupar em lotes:

```python
def em_lotes(itens, tamanho):
    lote = []
    for item in itens:
        lote.append(item)
        if len(lote) == tamanho:
            yield lote
            lote = []
    if lote:
        yield lote

for lote in em_lotes(range(7), 3):
    print(lote)
```

```text
[0, 1, 2]
[3, 4, 5]
[6]
```

Dois detalhes valem atenção. O `if lote` final evita perder o resto. E `lote = []` cria uma lista nova: com
`lote.clear()`, quem guardou o lote anterior o veria esvaziar.

Compare a memória dos dois jeitos. O número exato muda entre versões, mas a ordem de grandeza não:

```python
import sys

lista = [i for i in range(1_000_000)]
gerador = (i for i in range(1_000_000))
print(sys.getsizeof(lista) > 1_000_000, sys.getsizeof(gerador) < 1_000)
```

```text
True True
```

Por fim, estatística sem guardar os dados. Soma e contagem bastam para a média:

```python
def media(valores):
    total = n = 0
    for v in valores:
        total += v
        n += 1
    if n == 0:
        raise ValueError("sem valores")
    return total / n

print(media(x / 10 for x in range(11)))
```

```text
0.5
```

Esta versão aceita lista, arquivo ou gerador, porque não chama `len`.

## Erros comuns

- **Percorrer o gerador duas vezes.** A segunda volta não produz nada e não dá erro. `max(g)` depois de
  `sum(g)` falha, e um segundo `for` simplesmente não roda. Crie outro gerador ou guarde em lista.
- **Espiar com `list(g)` durante a depuração.** Você esgotou o fluxo, e o resto do programa recebe vazio.
- **Esperar que a chamada execute.** `processar(arquivos)`, se `processar` tem `yield`, não faz nada até ser
  percorrido. A validação no início do corpo também só roda no primeiro `next`.
- **Fechar o arquivo cedo demais.** Devolver um gerador de dentro de um `with` fecha o arquivo antes da
  leitura. Faça o `yield` dentro do `with`.
- **Esquecer o último lote.** Com 10 itens e lotes de 4, os 2 finais somem em silêncio.
- **Materializar no meio.** Um `sorted` ou `list` entre as etapas traz tudo para a memória.

## Resumo

Um iterável fornece iteradores, e um iterador entrega um valor por vez até se esgotar. Uma função com `yield`
pausa e retoma, produzindo sob demanda. Encadeados, geradores formam pipelines em que cada item passa por
todas as etapas e só se processa o que for pedido. Eles economizam memória ao custo de uma única passagem, sem
tamanho e sem índice. Lotes de treino e leitura de arquivos grandes são os usos que você mais verá.

Economizamos memória. E o tempo? Para falar dele com precisão, é preciso saber como o trabalho cresce com os
dados.
