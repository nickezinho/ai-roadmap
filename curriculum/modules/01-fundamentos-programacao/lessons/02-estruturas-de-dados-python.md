---
slug: estruturas-de-dados-python
title: "Listas, tuplas, conjuntos e dicionários"
order: 2
objective: Escolher entre lista, tupla, conjunto e dicionário pela pergunta que o programa precisa responder, e justificar a escolha pelo custo.
estimated_minutes: 65
required: true
skills: [estruturas-de-dados]
labs: []
challenges: [contar-frequencias, indice-invertido]
resources:
  - slug: python-tutorial-estruturas-dados
    sections: "Mais sobre listas (com compreensões de lista), Tuplas e Sequências, Conjuntos, Dicionários e Técnicas de iteração"
    why: "Lista os métodos de cada estrutura, em português e com exemplos curtos."
  - slug: python-collections
    sections: "Objetos Counter e Objetos defaultdict"
    why: "Depois de contar e agrupar à mão, vale conhecer as versões prontas."
---

## Intuição

Pense em quatro jeitos de guardar papéis em um escritório:

- uma **pilha numerada**: cada folha tem uma posição, e você pode pôr outra no fim. É a lista;
- um **documento plastificado**: campos fixos, ninguém altera. É a tupla;
- uma **urna sem repetição**: só importa se o nome está lá dentro ou não. É o conjunto;
- um **fichário com abas**: você procura pela aba, não pela posição. É o dicionário.

Nenhum é "melhor". O que muda é a pergunta que cada um responde rápido. Para saber "qual é a
terceira folha?", a pilha é imediata. Para saber "a ficha da Ana existe?", a pilha obriga a olhar
folha por folha, enquanto o fichário vai direto na aba.

Essa diferença parece pequena com dez fichas. Com dez milhões, ela separa um programa que responde
em instantes de um que leva horas. Em IA isso é rotina: um vocabulário é um dicionário de palavra
para número, documentos já vistos formam um conjunto, uma sequência de tokens é uma lista.

A pergunta que guia a aula inteira é: **como eu vou procurar isto depois?**

## Explicação técnica

### Lista

Coleção ordenada e mutável. O primeiro índice é `0` e os negativos contam do fim: `x[-1]` é o
último item. A fatia `x[a:b]` vai de `a` até antes de `b` e cria uma lista nova. Acessar por índice
e usar `append` são operações rápidas; procurar com `in` percorre os itens um a um.

### Tupla

Ordenada e **imutável**: `ponto = (3, 4)`. Serve para registros de tamanho fixo e para devolver
mais de um valor. Se os itens dela também forem imutáveis, ela pode ser chave de dicionário, o que
uma lista nunca pode. O desempacotamento `x, y = ponto` torna a leitura clara.

### Conjunto

Itens únicos, sem ordem garantida. Oferece união `|`, interseção `&` e diferença `-`. O vazio se
escreve `set()`, porque `{}` é um dicionário vazio.

### Dicionário

Associa chaves únicas a valores e preserva a ordem de inserção. `d[chave]` levanta `KeyError` se a
chave não existe; `d.get(chave, padrao)` devolve o padrão. Para percorrer, use `d.items()`.

### Por que a busca é tão diferente

Conjuntos e dicionários usam uma **tabela de dispersão**. Uma função chamada `hash` transforma a
chave em um número, que indica em que gaveta procurar. Vai-se direto à gaveta, sem percorrer o
resto. Por isso o custo médio da busca não cresce com a quantidade de itens.

| Operação | Lista | Conjunto ou dicionário |
|---|---|---|
| Acesso por posição | constante | não se aplica |
| Pertence? (`in`) | cresce com $n$ | constante, em média |
| Acrescentar no fim | constante, em média | constante, em média |
| Inserir no começo | cresce com $n$ | não se aplica |

A gaveta depende do `hash`, e ele não pode mudar enquanto a chave está guardada. Essa é a razão
prática de as chaves precisarem ser imutáveis.

::check{question="estruturas-chave-valida"}

### Mutação e apelidos

`b = a` não copia a lista: cria um segundo nome para a **mesma** lista. Alterar por um nome aparece
no outro. Para uma cópia independente da lista externa, use `a.copy()`. Se houver listas dentro
dela, as internas continuam compartilhadas; nesse caso, `copy.deepcopy` copia tudo.

### Compreensões

`[f(x) for x in dados if condicao(x)]` monta uma lista a partir de outra. A mesma forma vale para
conjuntos e dicionários. Use quando couber em uma leitura; se houver duas condições e um aninhamento,
um laço comum é mais claro.

## Exemplos práticos

Contar é o uso mais comum de um dicionário. Repare no `get` com padrão zero:

```python
tokens = "o modelo leu o texto e o modelo respondeu".split()
contagem = {}
for t in tokens:
    contagem[t] = contagem.get(t, 0) + 1
print(contagem)
```

```text
{'o': 3, 'modelo': 2, 'leu': 1, 'texto': 1, 'e': 1, 'respondeu': 1}
```

Um modelo não lê palavras, lê números. O vocabulário é um dicionário, e a tradução de volta é outro:

```python
vocabulario = {}
for t in tokens:
    if t not in vocabulario:
        vocabulario[t] = len(vocabulario)
ids = [vocabulario[t] for t in tokens]
inverso = {i: t for t, i in vocabulario.items()}
print(ids)
print(" ".join(inverso[i] for i in ids[:3]))
```

```text
[0, 1, 2, 0, 3, 4, 0, 1, 5]
o modelo leu
```

Conjuntos respondem perguntas de sobreposição. Aqui, uma verificação que evita um erro grave: o
mesmo documento no treino e no teste.

```python
treino = {"doc1", "doc2", "doc3"}
teste = {"doc3", "doc4"}
print("vazamento:", treino & teste)
print("só no teste:", teste - treino)
```

```text
vazamento: {'doc3'}
só no teste: {'doc4'}
```

Agora o apelido e a cópia, lado a lado:

```python
original = [1, 2, 3]
apelido = original
copia = original.copy()
apelido.append(4)
print(original, copia)
```

```text
[1, 2, 3, 4] [1, 2, 3]
```

Por fim, ordenar por um critério. `sorted` devolve uma lista nova e `key` diz o que comparar. Uma
tupla como chave define o desempate: maior contagem primeiro e, no empate, ordem alfabética.

```python
ranking = sorted(contagem.items(), key=lambda par: (-par[1], par[0]))
print(ranking[:3])
```

```text
[('o', 3), ('modelo', 2), ('e', 1)]
```

## Erros comuns

- **Usar lista para testar pertencimento em laço.** Com `if x in lista` dentro de um `for`, o tempo
  cresce com o produto dos dois tamanhos. Converta a lista para `set` uma vez, antes do laço.
- **Criar uma matriz com `[[0] * 3] * 2`.** As duas linhas são a mesma lista, e alterar uma altera
  a outra. O correto é `[[0] * 3 for _ in range(2)]`.
- **Atribuir o resultado de `sort`.** `x = x.sort()` deixa `x` valendo `None`, porque `sort` altera
  a lista e não devolve nada. Use `x.sort()` ou `x = sorted(x)`.
- **Contar com a ordem de um conjunto.** Ela não é garantida. Se a saída precisa ser estável,
  ordene antes de mostrar.
- **Usar `d[chave]` em dado externo.** Uma chave ausente derruba o programa. Decida de propósito:
  `get` quando há um padrão sensato, erro claro quando a ausência é um defeito.
- **Alterar o tamanho de um dicionário durante a iteração.** Python levanta `RuntimeError`.
  Percorra `list(d)` ou monte um dicionário novo.

## Resumo

A estrutura certa é a que responde depressa à pergunta que você fará depois. Posição pede lista,
registro fixo pede tupla, pertencimento e unicidade pedem conjunto, busca por nome pede dicionário.
Conjuntos e dicionários calculam a gaveta em vez de percorrer os itens, por isso a busca não
encarece com o tamanho, e por isso as chaves são imutáveis. Atribuir não copia. Contar, indexar e
agrupar são variações de um mesmo laço sobre um dicionário, e elas reaparecem em tokenização, busca
e preparação de dados.

O próximo passo é dar nome a esses trechos e reutilizá-los: funções.
