---
slug: pandas-basico
title: "pandas: perguntas feitas a uma tabela"
order: 16
objective: Carregar uma tabela, selecionar, limpar, criar colunas e resumir por grupo com pandas, conferindo o que se perde em cada passo.
estimated_minutes: 70
required: true
skills: [analise-com-pandas]
labs: []
challenges: [resumo-por-grupo, limpar-tabela]
resources:
  - slug: pandas-10-minutos
    sections: "Viewing data, Selection, Missing data, Grouping e Merge"
    why: "Passeio oficial pelas operações principais, bom para consulta."
  - slug: pandas-agrupamento
    sections: "Splitting an object into groups, Aggregation, Named aggregation e Transformation"
    why: "Aprofunda a ideia de dividir, aplicar e combinar."
  - slug: pandas-dados-ausentes
    sections: "Values considered missing, Calculations with missing data, Dropping missing data e Filling missing data"
    why: "Explica como os ausentes se comportam em cada conta."
---

## Intuição

Uma planilha é ótima para olhar e perigosa para trabalhar. Você filtra, arrasta uma fórmula, apaga uma linha, e no
fim ninguém sabe repetir o caminho. O pandas mantém a ideia da tabela e troca os cliques por **frases** que ficam
escritas: "das avaliações válidas, agrupe por modelo e me dê a média".

Três imagens resolvem a maior parte do trabalho:

- uma tabela é um **conjunto de colunas alinhadas**. Cada coluna é um array com um tipo, e todas dividem as mesmas
  etiquetas de linha;
- filtrar é passar uma **peneira**: uma coluna de verdadeiro e falso decide quais linhas ficam;
- resumir por grupo é **separar em montes, fazer a mesma conta em cada monte e juntar os resultados**. Moedas sobre a
  mesa: separe por valor, conte cada pilha, anote em um papel.

Você já fez tudo isso à mão neste módulo, com dicionários e laços. O pandas não traz ideias novas aqui, traz a
mesma ideia com uma linha de código e com a velocidade do NumPy.

Um alerta acompanha a aula inteira: tabelas reais têm buracos. A cada passo, pergunte **quantas linhas havia antes e
quantas há agora**. É a pergunta que mais evita conclusões erradas.

## Explicação técnica

### Series e DataFrame

Um `DataFrame` é a tabela. Uma coluna isolada é uma `Series`. Ambos têm um **índice**, as etiquetas das linhas:

```python
import pandas as pd

df = pd.DataFrame({
    "modelo": ["A", "A", "B", "B", "B"],
    "tarefa": ["resumo", "busca", "resumo", "busca", "busca"],
    "nota": [7.0, 9.0, 6.0, None, 8.0],
})
print(df.shape)
print(df["nota"].isna().sum(), "ausente")
print(df["nota"].mean())
```

```text
(5, 3)
1 ausente
7.5
```

Os dados são inventados. Note que a média ignorou o ausente: $30/4 = 7{,}5$, e não $30/5$. Isso é prático, e é também
uma decisão tomada por você em silêncio.

### Selecionar

| Quero | Escrevo |
|---|---|
| uma coluna, como Series | `df["nota"]` |
| várias colunas, como tabela | `df[["modelo", "nota"]]` |
| linhas por condição | `df[df["nota"] > 7]` |
| linhas e colunas por **etiqueta** | `df.loc[linhas, colunas]` |
| linhas e colunas por **posição** | `df.iloc[0:2, 0]` |

As condições se combinam com `&`, `|` e `~`, com parênteses, como nas máscaras do NumPy. Em `loc`, o fim da fatia
**entra**; em `iloc`, fica de fora.

### Alinhamento

Ao somar duas Series, o pandas casa as **etiquetas**, não as posições. Etiqueta sem par vira ausente. Protege contra
desencontros e surpreende quem esperava a conta do NumPy:

```python
a = pd.Series([1, 2], index=["x", "y"])
b = pd.Series([10, 20], index=["y", "z"])
print((a + b).to_dict())
```

```text
{'x': nan, 'y': 12.0, 'z': nan}
```

### Dividir, aplicar, combinar

`groupby` separa os montes, e `agg` diz as contas. Com nomes explícitos, o resultado se explica sozinho:

```python
resumo = df.groupby("modelo").agg(
    media=("nota", "mean"),
    avaliadas=("nota", "count"),
    linhas=("nota", "size"),
)
print(resumo)
```

```text
        media  avaliadas  linhas
modelo                          
A         8.0          2       2
B         7.0          2       3
```

`count` conta os valores presentes e `size` conta as linhas. Mostrar os dois revela que uma nota de B sumiu.

### Juntar tabelas

`a.merge(b, on="chave", how="left")` mantém todas as linhas de `a` e traz as colunas de `b`. Se a chave se repete em
`b`, as linhas de `a` **se multiplicam**. O parâmetro `validate="many_to_one"` faz o pandas reclamar quando isso
acontece.

::check{question="pandas-media-ausentes"}

## Exemplos práticos

Um arquivo com defeitos típicos: espaços, caixa misturada, número escrito como texto, linha repetida, ausentes.

```python
from io import StringIO

bruto = """modelo,tarefa,nota,ms
A,resumo,7,120
 a ,busca,9,95
B,resumo,seis,300
B,resumo,6,310
B,resumo,6,310
C,busca,,80
"""
t = pd.read_csv(StringIO(bruto))
print(t.shape, t["nota"].tolist())
```

```text
(6, 4) ['7', '9', 'seis', '6', '6', nan]
```

Um único "seis" transformou a coluna inteira em texto. Limpe em passos visíveis, contando a cada um:

```python
passos = [("lidas", len(t))]
t["modelo"] = t["modelo"].str.strip().str.upper()
t = t.drop_duplicates()
passos.append(("sem repetidas", len(t)))
t["nota"] = pd.to_numeric(t["nota"], errors="coerce")
invalidas = t["nota"].isna().sum()
t = t.dropna(subset=["nota"])
passos.append(("com nota", len(t)))
print(passos, "descartadas por nota:", invalidas)
print(t.to_dict("records"))
```

```text
[('lidas', 6), ('sem repetidas', 5), ('com nota', 3)] descartadas por nota: 2
[{'modelo': 'A', 'tarefa': 'resumo', 'nota': 7.0, 'ms': 120}, {'modelo': 'A', 'tarefa': 'busca', 'nota': 9.0, 'ms': 95}, {'modelo': 'B', 'tarefa': 'resumo', 'nota': 6.0, 'ms': 310}]
```

O `errors="coerce"` troca o que não é número por ausente. Sem contar logo depois, essa perda passaria despercebida. E o
modelo C **desapareceu** do resultado: quem ler só o resumo final não saberá que ele existiu.

Uma coluna nova se calcula em bloco, sem laço:

```python
t["por_segundo"] = (1000 / t["ms"]).round(1)
print(t.sort_values("por_segundo", ascending=False)[["modelo", "por_segundo"]].values.tolist())
```

```text
[['A', 10.5], ['A', 8.3], ['B', 3.2]]
```

Por fim, a junção que multiplica linhas:

```python
vendas = pd.DataFrame({"cliente": [1, 2], "valor": [100, 50]})
enderecos = pd.DataFrame({"cliente": [1, 1, 2], "cidade": ["Recife", "Natal", "Belém"]})
junto = vendas.merge(enderecos, on="cliente", how="left")
print(vendas["valor"].sum(), junto["valor"].sum())
try:
    vendas.merge(enderecos, on="cliente", how="left", validate="many_to_one")
except pd.errors.MergeError:
    print("chave repetida à direita")
```

```text
150 250
chave repetida à direita
```

A receita cresceu de 150 para 250 sem nenhuma venda nova. Um cliente com dois endereços bastou.

## Erros comuns

- **Atribuir em duas etapas.** `df[df["nota"] > 7]["ok"] = True` altera uma cópia temporária e não a tabela. Use
  `df.loc[df["nota"] > 7, "ok"] = True`.
- **Percorrer com `for` ou `iterrows`.** É lento e mais difícil de ler. Procure a operação por coluna.
- **Preencher ausentes com zero por reflexo.** Uma nota não dada não é nota zero, e a média despenca.
- **Agrupar com chave ausente.** `groupby` descarta por padrão as linhas em que a chave é ausente. Use
  `dropna=False` para vê-las.
- **Juntar sem conferir.** Compare o número de linhas antes e depois e use `validate`.
- **Esquecer que o índice sobrevive ao filtro.** Depois de filtrar, as etiquetas são as antigas, e `df.loc[0]` pode não
  existir. Use `reset_index(drop=True)` quando quiser recomeçar.
- **Confiar no tipo adivinhado.** Confira `df.dtypes` logo após a leitura. CEP e código com zero à esquerda viram
  número se você não disser `dtype=str`.

## Resumo

Um DataFrame é um conjunto de colunas alinhadas por etiquetas. Selecione por nome, condição, etiqueta ou posição.
Filtrar é aplicar uma máscara, e resumir é dividir, aplicar e combinar. Ausentes são ignorados em médias e contagens,
portanto mostre também quantos eram. Junções podem multiplicar linhas sem avisar. Em cada passo, registre quantas
linhas entraram e quantas saíram: é a diferença entre uma análise e um palpite.

Você percorreu o módulo inteiro: do primeiro laço a uma tabela limpa, com testes, versões e contratos. O projeto junta
tudo em uma biblioteca sua. Depois dele, o módulo 2 transforma esses arrays em setas, transformações e encostas.
