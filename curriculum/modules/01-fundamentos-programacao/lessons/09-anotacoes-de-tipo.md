---
slug: anotacoes-de-tipo
title: "Tipos: escrever o contrato no código"
order: 9
objective: Anotar funções e classes, tratar valores opcionais com segurança e distinguir o que é verificado antes da execução do que precisa ser validado durante ela.
estimated_minutes: 55
required: true
skills: [modelagem-com-classes]
labs: []
challenges: [normalizar-entrada, conferir-esquema]
resources:
  - slug: mypy-primeiros-passos
    sections: "Installing and running mypy, Dynamic vs static typing e More complex types"
    why: "Guia oficial para rodar um verificador de tipos no seu projeto."
  - slug: python-typing
    sections: "Apelidos de tipo, Anotações de objetos chamáveis, Subtipagem nominal vs estrutural e Protocolos"
    why: "Referência em português para as formas usadas nesta aula."
---

## Intuição

Tomadas têm formatos diferentes de propósito. Você não precisa ligar o secador para descobrir que ele não
cabe em uma saída de internet: o encaixe avisa antes. Um conector universal, em que tudo entra, seria mais
flexível e queimaria aparelhos.

Python é o conector universal. `somar(a, b)` aceita números, textos e listas, e só reclama quando a conta
falha, às vezes três funções adiante. **Anotações de tipo** desenham o formato do encaixe: "aqui entra uma
lista de números, daqui sai um número". O programa continua rodando igual, mas agora uma ferramenta lê as
anotações e aponta os encaixes errados **sem executar nada**.

Há um segundo ganho, para pessoas. Compare `def treinar(dados, cfg, cb)` com uma assinatura que diz o que é
cada coisa. A segunda responde, antes da pergunta, aquilo que você teria de caçar no código.

Um limite desde já: o encaixe confere o formato, não a qualidade da energia. Saber que a taxa é um `float`
não garante que ela seja positiva. Tipos eliminam uma classe de defeitos. Os testes e a validação cuidam das
outras.

## Explicação técnica

### A sintaxe

```python
def media(valores: list[float]) -> float:
    return sum(valores) / len(valores)

limites: dict[str, int] = {"entrada": 4096, "saida": 512}
ponto: tuple[float, float] = (0.0, 1.5)
print(media([1.0, 2.0]), media.__annotations__["return"])
```

```text
1.5 <class 'float'>
```

Depois de `:` vem o tipo do parâmetro, e depois de `->`, o do retorno. Variáveis locais raramente precisam
de anotação, porque a ferramenta deduz. Anote as **fronteiras**: parâmetros, retornos e atributos.

### Python não confere na execução

Este ponto surpreende muita gente:

```python
def dobrar(n: int) -> int:
    return n * 2

print(dobrar("ha"))
```

```text
haha
```

Nenhum erro. As anotações são informação para ferramentas como o **mypy**, que analisa o código parado e
acusaria que `str` não serve onde se espera `int`. Editores usam os mesmos dados para sublinhar o problema
enquanto você digita.

### União e ausência

`int | str` significa "um ou outro". O caso mais importante é `float | None`: pode não haver valor. Antes de
usar, você precisa descartar o `None`, e o verificador acompanha essa dedução, chamada **estreitamento**:

```python
def melhor(perdas: list[float]) -> float | None:
    return min(perdas) if perdas else None

def descrever(perdas: list[float]) -> str:
    m = melhor(perdas)
    if m is None:
        return "sem dados"
    return f"melhor perda: {m:.2f}"

print(descrever([0.5, 0.31]), "|", descrever([]))
```

```text
melhor perda: 0.31 | sem dados
```

Depois do `return` dentro do `if`, só resta a possibilidade `float`. Remova o `if` e o mypy acusa a
formatação de um possível `None`, um dos defeitos mais frequentes em Python.

### Aceite o geral, devolva o específico

Se a função só percorre os valores, peça `Iterable[float]`, e ela aceitará lista, tupla ou gerador. Se
precisa de `len` e índices, peça `Sequence[float]`. No retorno, seja exato: `list[float]`.

Para receber funções, use `Callable[[str], int]`: recebe um texto e devolve um inteiro. Para textos de um
conjunto fechado, use `Literal["treino", "teste"]`, e um erro de digitação passa a ser detectado.

### Protocolos

Na aula anterior, o classificador aceitava qualquer objeto com `pontuar`. Um `Protocol` escreve esse acordo
sem exigir herança:

```python
from typing import Protocol

class Pontuador(Protocol):
    def pontuar(self, texto: str) -> int: ...

class PorTamanho:
    def pontuar(self, texto: str) -> int:
        return len(texto)

def mais_relevante(textos: list[str], pontuador: Pontuador) -> str:
    return max(textos, key=pontuador.pontuar)

print(mais_relevante(["rede", "gradiente", "viés"], PorTamanho()))
```

```text
gradiente
```

`PorTamanho` não menciona `Pontuador`. Ela serve porque tem o método certo com os tipos certos.

::check{question="tipos-execucao"}

## Exemplos práticos

Dados externos são o limite dos tipos estáticos. O verificador não sabe o que há dentro de um arquivo, então
a fronteira precisa **conferir na execução** e só então entregar um objeto tipado:

```python
from dataclasses import dataclass
from typing import Any

@dataclass(frozen=True)
class Exemplo:
    texto: str
    rotulo: int

def para_exemplo(bruto: dict[str, Any]) -> Exemplo:
    texto, rotulo = bruto.get("texto"), bruto.get("rotulo")
    if not isinstance(texto, str):
        raise ValueError(f"texto inválido: {texto!r}")
    if not isinstance(rotulo, int) or isinstance(rotulo, bool):
        raise ValueError(f"rótulo inválido: {rotulo!r}")
    return Exemplo(texto, rotulo)

print(para_exemplo({"texto": "ótimo", "rotulo": 1}))
for ruim in [{"texto": None, "rotulo": 1}, {"texto": "ok", "rotulo": True}]:
    try:
        para_exemplo(ruim)
    except ValueError as erro:
        print("recusado:", erro)
```

```text
Exemplo(texto='ótimo', rotulo=1)
recusado: texto inválido: None
recusado: rótulo inválido: True
```

Dentro do programa circula `Exemplo`, e ninguém mais pergunta se o texto existe. A segunda verificação tem
um detalhe: em Python, `bool` é um tipo de `int`, e `isinstance(True, int)` é verdadeiro.

Bibliotecas de validação geram essas conferências a partir das anotações. Vale entendê-las à mão antes.

Na sua máquina, com o mypy instalado no ambiente do projeto, rode `python -m mypy minha_lib/`. Comece pelas
funções mais usadas e avance aos poucos: código sem anotação é aceito por padrão, e a exigência pode crescer
com o projeto.

## Erros comuns

- **Achar que anotar valida.** `idade: int` não impede um texto de chegar ali. Dado externo pede verificação
  de verdade.
- **Anotar `list` quando pode vir `None`.** A anotação mente, e o verificador confia nela. Escreva
  `list[str] | None`.
- **Calar a ferramenta com `Any`.** `Any` desliga a conferência em tudo que toca. Use na borda e converta
  logo.
- **Testar `if valor:` para descartar `None`.** Isso também descarta `0` e `""`. Escreva `is not None`.
- **Anotar o óbvio.** `x: int = 3` só adiciona ruído.
- **Pedir `list` sem precisar.** Quem tem uma tupla será acusado à toa. Peça o mínimo que a função usa.

## Resumo

Anotações escrevem o contrato no código: pessoas leem, editores completam e ferramentas apontam encaixes
errados antes da execução. Python, por si, não as confere. Anote as fronteiras, use `X | None` para ausência e
descarte o `None` antes de usar. Aceite tipos gerais e devolva específicos, e use protocolos para descrever
comportamento sem herança. Na entrada de dados externos, verifique de verdade e converta para um objeto
tipado.

Entre os tipos, um apareceu de passagem: `Iterable`, algo que se pode percorrer. Ele esconde uma ideia
poderosa, a de produzir valores só quando alguém pede.
