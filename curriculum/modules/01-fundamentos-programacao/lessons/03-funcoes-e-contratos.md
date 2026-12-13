---
slug: funcoes-e-contratos
title: "Funções: dar nome, isolar e combinar"
order: 3
objective: Dividir um problema em funções pequenas, com entradas, saídas e erros bem definidos, e combiná-las em um pipeline.
estimated_minutes: 65
required: true
skills: [funcoes-e-modularidade]
labs: []
challenges: [normalizar-minmax, compor-pipeline]
resources:
  - slug: python-tutorial-controle-fluxo
    sections: "Definindo funções e Mais sobre definição de funções (valores padrão, argumentos nomeados, lambda, strings de documentação e anotações)"
    why: "Cobre todas as formas de declarar parâmetros, com a armadilha do padrão mutável."
  - slug: python-tutorial-erros
    sections: "Tratamento de exceções e Levantando exceções"
    why: "Aprofunda o que fazer quando a entrada viola o contrato da função."
  - slug: python-argparse
    sections: "Objetos ArgumentParser, O método add_argument() e Subcomandos"
    why: "Leitura de apoio para o projeto do módulo, em que suas funções ganham uma linha de comando."
---

## Intuição

Uma receita de bolo não explica, a cada vez, como se quebra um ovo. Ela diz "quebre três ovos" e
confia que você sabe. Esse é o poder de um nome: ele permite pensar no bolo sem pensar no ovo.

Uma função é uma receita com nome. Você entrega ingredientes, ela devolve um prato, e quem usa não
precisa entrar na cozinha. O acordo entre as duas partes tem três cláusulas:

1. **o que entra**: quais ingredientes, em que formato;
2. **o que sai**: o que é devolvido, sempre;
3. **o que pode dar errado**: em que situações ela se recusa a trabalhar.

Esse acordo é o **contrato**. Quando ele é claro, você pode trocar a cozinha inteira por outra mais
rápida sem que ninguém do lado de fora perceba.

Há também a limpeza. Uma boa função não deixa louça suja: não altera os ingredientes que recebeu
nem muda coisas em outros cômodos. Com a mesma entrada, devolve a mesma saída. Funções assim são
fáceis de testar, de reutilizar e de executar em paralelo, e é por isso que tanto código de dados é
escrito como uma fila delas.

## Explicação técnica

### Definir e chamar

```python
def media(valores):
    """Média aritmética de uma coleção não vazia de números."""
    return sum(valores) / len(valores)

print(media([2, 4, 9]))
```

```text
5.0
```

`valores` é o **parâmetro**; `[2, 4, 9]` é o **argumento**. `return` encerra a função e entrega o
resultado. Sem `return`, a função devolve `None`. Imprimir não é devolver: o que aparece na tela
não pode ser usado pela próxima conta.

### Argumentos

Argumentos podem ir por posição ou por nome, e parâmetros podem ter valor padrão. Um `*` sozinho
obriga os seguintes a serem nomeados, o que evita chamadas enigmáticas como `treinar(x, 3, True)`:

```python
def dividir(texto, *, tamanho=4, sobreposicao=0):
    passo = tamanho - sobreposicao
    return [texto[i:i + tamanho] for i in range(0, len(texto), passo)]

print(dividir("abcdefgh"))
print(dividir("abcdefgh", sobreposicao=2))
```

```text
['abcd', 'efgh']
['abcd', 'cdef', 'efgh', 'gh']
```

### Escopo

Nomes criados dentro da função são **locais**: existem durante a chamada e somem depois. A função
enxerga nomes de fora, mas depender deles esconde uma entrada. Se a função precisa de um limite,
receba o limite como parâmetro.

### Passagem de argumentos

Python entrega ao parâmetro o **mesmo objeto**, não uma cópia. Reatribuir o parâmetro dentro da
função não afeta quem chamou. Já alterar o objeto, com `append` por exemplo, afeta. Essa alteração
é um **efeito colateral**. Quando ela for desejada, anuncie no nome e na documentação; quando não
for, crie um objeto novo.

### Recusar entrada inválida

Se o contrato foi violado, levante uma exceção com uma mensagem útil. Devolver um número qualquer
empurra o defeito para longe da causa:

```python
def taxa_de_acerto(acertos, total):
    """Fração de acertos, entre 0 e 1."""
    if total <= 0:
        raise ValueError(f"total deve ser positivo, recebi {total}")
    return acertos / total

try:
    taxa_de_acerto(3, 0)
except ValueError as erro:
    print("recusado:", erro)
```

```text
recusado: total deve ser positivo, recebi 0
```

### Funções são valores

Uma função pode ser guardada em lista, recebida como argumento e devolvida por outra. É isso que
permite escrever `sorted(dados, key=len)` e montar pipelines. Para funções minúsculas usadas uma
vez, existe `lambda x: x * 2`.

::check{question="funcoes-padrao-mutavel"}

## Exemplos práticos

Considere a tarefa: dado um lote de textos, devolver os termos mais frequentes. Em um bloco único,
ninguém consegue testar a limpeza separada da contagem. Em funções, cada etapa tem um contrato:

```python
def limpar(texto):
    """Minúsculas, sem pontuação nas pontas das palavras."""
    return [p.strip(".,;:!?") for p in texto.lower().split()]

def contar(palavras):
    """Dicionário palavra -> número de ocorrências."""
    total = {}
    for p in palavras:
        if p:
            total[p] = total.get(p, 0) + 1
    return total

def mais_comuns(contagem, n):
    """As n palavras mais frequentes; empates em ordem alfabética."""
    return sorted(contagem, key=lambda p: (-contagem[p], p))[:n]

textos = ["O modelo errou.", "O modelo aprendeu, o modelo acertou!"]
palavras = [p for t in textos for p in limpar(t)]
print(mais_comuns(contar(palavras), 2))
```

```text
['modelo', 'o']
```

As duas palavras aparecem três vezes, e o desempate alfabético decide a ordem. Se amanhã a limpeza
precisar tratar acentos, só `limpar` muda.

O próximo passo é receber as etapas como dados:

```python
def aplicar(valor, etapas):
    for etapa in etapas:
        valor = etapa(valor)
    return valor

print(aplicar("  Redes Neurais  ", [str.strip, str.lower, str.split]))
```

```text
['redes', 'neurais']
```

A função `aplicar` não sabe o que cada etapa faz. Ela só exige que a saída de uma sirva de entrada
para a próxima. Bibliotecas de aprendizado de máquina usam essa mesma ideia para encadear
pré-processamento e modelo, e você vai usá-la no projeto do módulo.

Como decidir onde cortar? Três sinais ajudam: você sente vontade de escrever um comentário
explicando um bloco, o mesmo trecho aparece pela terceira vez, ou você não consegue descrever o que
a função faz sem usar a palavra "e".

## Erros comuns

- **Padrão mutável.** Em `def registrar(x, historico=[])`, a lista é criada uma única vez, na
  definição, e compartilhada por todas as chamadas. Use `historico=None` e crie a lista dentro da
  função.
- **Imprimir em vez de devolver.** A função parece funcionar, mas quem chama recebe `None`. Calcule
  em uma função e mostre em outra.
- **Alterar o argumento em silêncio.** Uma função chamada `normalizar` que modifica a lista recebida
  surpreende quem ainda precisava do original.
- **Esquecer um caminho de retorno.** Se só o `if` tem `return`, os demais casos devolvem `None`, e
  o erro aparece muito depois.
- **Engolir exceções.** `except Exception: pass` transforma um defeito visível em um resultado
  errado. Capture só o erro que você sabe tratar.
- **Parâmetros booleanos que mudam tudo.** Se `f(x, True)` e `f(x, False)` fazem coisas diferentes,
  são duas funções.

## Resumo

Uma função dá nome a uma ideia e isola os detalhes. Seu contrato diz o que entra, o que sai e o que
é recusado. Prefira funções sem efeitos colaterais, que devolvem valores novos e recebem como
parâmetro tudo de que dependem. Padrões devem ser imutáveis, e entrada inválida merece uma exceção
clara, perto da causa. Como funções também são valores, etapas podem ser colocadas em uma lista e
aplicadas em sequência.

Um contrato só vale se alguém verificar. É o papel dos testes, na próxima aula.
