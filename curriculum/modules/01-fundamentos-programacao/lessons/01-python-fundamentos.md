---
slug: python-fundamentos
title: "Python: valores, decisões e repetições"
order: 1
objective: Escrever pequenos programas que guardam valores, tomam decisões e repetem passos, e prever o que cada linha faz antes de executá-la.
estimated_minutes: 60
required: true
skills: [python-essencial]
labs: []
challenges: [contar-tokens-caros, limpar-leituras]
resources:
  - slug: python-tutorial-introducao
    sections: "Usando Python como uma calculadora (números, texto e listas) e Primeiros passos para a programação"
    why: "Referência oficial em português para conferir detalhes de números e strings."
  - slug: python-tutorial-controle-fluxo
    sections: "Instruções if, Instruções for, A função range() e Instruções break e continue"
    why: "Mostra as variações de laço que esta aula só apresenta."
  - slug: cs50p-funcoes-variaveis
    sections: "Semana 0 inteira"
    why: "Outra explicação do mesmo começo, para quem prefere aula gravada em inglês."
---

## Intuição

Imagine uma pessoa muito rápida, muito obediente e sem nenhum bom senso, sentada diante de uma
mesa com etiquetas adesivas. Você entrega a ela uma lista de instruções. Ela lê a primeira, faz,
risca, lê a segunda, faz, risca. Nunca pula linha, nunca adivinha o que você quis dizer.

Programar é escrever para essa pessoa. Três gestos bastam para quase tudo:

- **guardar**: colar uma etiqueta em um valor, para encontrá-lo depois;
- **decidir**: seguir por um caminho ou por outro conforme uma pergunta de sim ou não;
- **repetir**: fazer a mesma coisa para cada item de um monte.

Um exemplo do mundo de IA: você tem o número de tokens de várias mensagens e quer saber quantas
passam do limite. No papel, você percorreria a lista com o dedo, perguntaria "passou?" em cada
item e faria um risquinho a cada sim. O programa é exatamente isso. O dedo é o laço, a pergunta é
a condição, os risquinhos são uma variável.

Por isso a habilidade central desta aula não é decorar sintaxe. É **simular o programa na
cabeça**: em cada linha, saber qual etiqueta está em qual valor. Quem consegue fazer isso encontra
os próprios erros.

## Explicação técnica

### Nomes e valores

`tokens = 120` cria o valor `120` e faz o nome `tokens` apontar para ele. O sinal `=` não é uma
afirmação matemática, é uma ordem: *avalie o lado direito, depois cole o nome do lado esquerdo*.
Por isso `tokens = tokens + 30` faz sentido. Primeiro se calcula `120 + 30`; depois a etiqueta
muda para `150`.

Todo valor tem um **tipo**, que define o que se pode fazer com ele:

| Tipo | Exemplo | Serve para |
|---|---|---|
| `int` | `42` | contagens; não tem limite de tamanho |
| `float` | `0.15` | medidas; tem precisão finita |
| `str` | `"olá"` | texto |
| `bool` | `True` | respostas de sim ou não |
| `None` | `None` | ausência de valor |

O nome não tem tipo, quem tem é o valor. `type(x)` mostra qual é.

### Operadores que surpreendem

A divisão `/` sempre devolve `float`. Para a parte inteira, use `//`; para o resto, `%`. Os dois
andam juntos: `17 // 5` é `3`, `17 % 5` é `2`, e `3 * 5 + 2` reconstrói `17`. O resto responde
perguntas como "é par?" e "já se passaram 100 passos de treino?".

Comparações (`==`, `!=`, `<`, `<=`) produzem `bool` e se combinam com `and`, `or` e `not`. O `and`
para no primeiro falso e o `or` para no primeiro verdadeiro. Esse **curto-circuito** é útil: em
`n > 0 and soma / n > 10`, a divisão nem acontece quando `n` é zero.

### Decisões

Um bloco `if / elif / else` executa **no máximo um** dos caminhos: o primeiro cuja condição for
verdadeira. A ordem das perguntas faz parte da lógica. Os blocos são marcados pela indentação, com
quatro espaços por convenção.

Em uma condição, Python aceita qualquer valor. Zero, texto vazio, lista vazia e `None` contam como
falsos; quase todo o resto conta como verdadeiro.

### Repetições

`for item in colecao:` executa o bloco uma vez por item. `range(n)` produz os inteiros de `0` até
`n - 1`: o fim fica de fora, e assim `range(n)` dá exatamente `n` voltas.

`while condicao:` repete enquanto a condição for verdadeira. Use quando não se sabe de antemão
quantas voltas serão necessárias. Algo dentro do bloco precisa aproximar a condição do fim; do
contrário, o laço é infinito.

Um padrão aparece o tempo todo, o **acumulador**: uma variável que nasce antes do laço, é
atualizada dentro dele e é lida depois. Somas, contagens e máximos são acumuladores.

::check{question="fundamentos-range-final"}

## Exemplos práticos

O acumulador, do jeito do papel:

```python
mensagens = [120, 80, 310, 95, 240]
limite = 200
longas = 0

for tokens in mensagens:
    if tokens > limite:
        longas = longas + 1

print(f"{longas} de {len(mensagens)} passam de {limite} tokens")
```

```text
2 de 5 passam de 200 tokens
```

O texto com `f` antes das aspas é uma *f-string*: o que está entre chaves é avaliado e inserido.

Simule com uma tabela antes de confiar no resultado. Uma linha por volta, uma coluna por nome:

| Volta | `tokens` | `tokens > 200` | `longas` depois |
|---|---|---|---|
| 1 | 120 | `False` | 0 |
| 2 | 80 | `False` | 0 |
| 3 | 310 | `True` | 1 |
| 4 | 95 | `False` | 1 |
| 5 | 240 | `True` | 2 |

Agora decisões em cadeia. Compare a ordem das perguntas com o resultado:

```python
for perda in [0.02, 0.4, 3.0]:
    if perda < 0.1:
        estado = "ótima"
    elif perda < 1.0:
        estado = "aceitável"
    else:
        estado = "alta"
    print(perda, estado)
```

```text
0.02 ótima
0.4 aceitável
3.0 alta
```

A segunda pergunta não precisa dizer "maior ou igual a 0.1": se chegamos até ela, isso já é
verdade. Inverta as duas primeiras perguntas e nenhuma perda será classificada como ótima.

Um `while` para quando o número de voltas é desconhecido. Quantas vezes é preciso dividir uma taxa
de aprendizado por dois até ficar abaixo de um milésimo?

```python
taxa = 0.1
divisoes = 0
while taxa >= 0.001:
    taxa = taxa / 2
    divisoes += 1
print(divisoes, taxa)
```

```text
7 0.00078125
```

Por fim, a precisão finita dos números decimais:

```python
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
print(abs((0.1 + 0.2) - 0.3) < 1e-9)
```

```text
0.30000000000000004
False
True
```

O computador guarda frações em base 2, e `0.1` não tem representação exata nessa base, assim como
um terço não tem em base 10. A saída é comparar com **tolerância**, e você fará isso em todo código
numérico desta trilha.

## Erros comuns

- **Confundir `=` com `==`.** O primeiro cola uma etiqueta, o segundo pergunta se dois valores são
  iguais. Em um `if`, Python acusa erro de sintaxe; em outros lugares, o engano passa.
- **Esquecer que texto não é número.** Dados lidos de arquivo ou teclado chegam como `str`.
  `"3" + "4"` é `"34"`, e `"10" < "9"` é `True`, porque a comparação é alfabética. Converta com
  `int()` ou `float()` na entrada do programa.
- **Zerar o acumulador dentro do laço.** Se `longas = 0` ficar dentro do `for`, a contagem recomeça
  a cada volta e só a última importa. Pergunte sempre: esta linha roda uma vez ou em toda volta?
- **Remover itens da lista que está sendo percorrida.** Os itens seguintes mudam de posição e
  alguns são pulados. Monte uma lista nova com o que deve ficar.
- **Usar "valor falso" quando se queria "ausente".** `if not nota:` trata a nota `0` como se não
  existisse. Para ausência, escreva `if nota is None:`.
- **Comparar `float` com `==`.** Funciona nos testes fáceis e falha nos dados reais.

## Resumo

Um programa é uma sequência de instruções que guarda valores, decide e repete. O sinal `=` associa
um nome a um valor, e é o valor que tem tipo. Em uma cadeia `if / elif / else` vale o primeiro
caminho verdadeiro, portanto a ordem importa. Use `for` quando há uma coleção a percorrer e `while`
quando só se conhece a condição de parada. O acumulador nasce antes do laço, cresce dentro dele e é
lido depois. Frações em ponto flutuante são aproximadas: compare com tolerância. E, diante de um
resultado estranho, faça a tabela de voltas antes de mexer no código.

Na próxima aula, as listas ganham companhia: dicionários, conjuntos e tuplas, e o critério para
escolher entre eles.
