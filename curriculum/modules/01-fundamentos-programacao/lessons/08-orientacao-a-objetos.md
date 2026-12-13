---
slug: orientacao-a-objetos
title: "Classes: dados e regras que andam juntos"
order: 8
objective: Criar classes que protegem suas próprias regras, usar dataclasses para registros e preferir composição e interfaces pequenas a heranças profundas.
estimated_minutes: 65
required: true
skills: [modelagem-com-classes]
labs: []
challenges: [orcamento-de-tokens, estatistica-incremental]
resources:
  - slug: python-tutorial-classes
    sections: "Uma primeira olhada nas classes, Variáveis de classe e instância, Herança e Variáveis privadas"
    why: "Explica com calma a relação entre classe, instância e método."
  - slug: python-dataclasses
    sections: "Conteúdo do módulo, Frozen instances e Funções padrão de fábrica"
    why: "Referência das opções de @dataclass, inclusive a do padrão mutável."
---

## Intuição

Uma máquina de café tem botões do lado de fora e caldeira do lado de dentro. Você aperta "expresso" e não
regula a pressão. Mais importante: a máquina **não deixa** você abrir a caldeira quente. Ela guarda um
estado, oferece ações e protege as próprias regras.

Uma classe é o projeto da máquina. Um objeto é uma máquina construída a partir dele. Duas máquinas do
mesmo modelo têm os mesmos botões, mas cada uma tem a sua água.

Quando isso vale a pena? Imagine um treino em que você carrega `passo`, `melhor_perda` e
`passos_sem_melhora` em três variáveis, por cinco funções. Em algum lugar alguém atualiza duas e esquece
a terceira, e o treino para na hora errada. Os três valores só fazem sentido **juntos**, e há uma regra
que os liga. É para isso que servem as classes: manter junto o que muda junto e deixar uma porta só para
mudar.

Quando não vale? Se não há estado a proteger, uma função resolve melhor. Uma classe com um único método
além do `__init__` quase sempre é uma função fantasiada.

## Explicação técnica

### Classe, instância, método

```python
class ParadaAntecipada:
    """Avisa quando a perda deixou de melhorar por `paciencia` passos seguidos."""

    def __init__(self, paciencia):
        if paciencia < 1:
            raise ValueError("paciencia deve ser ao menos 1")
        self.paciencia = paciencia
        self._melhor = float("inf")
        self._sem_melhora = 0

    def registrar(self, perda):
        """Registra a perda e devolve True se for hora de parar."""
        if perda < self._melhor:
            self._melhor = perda
            self._sem_melhora = 0
        else:
            self._sem_melhora += 1
        return self._sem_melhora >= self.paciencia

parada = ParadaAntecipada(paciencia=2)
print([parada.registrar(p) for p in [0.9, 0.7, 0.8, 0.75, 0.6]])
```

```text
[False, False, False, True, False]
```

`__init__` prepara o objeto recém-criado. `self` é o próprio objeto: em `parada.registrar(0.9)`, Python
chama `ParadaAntecipada.registrar(parada, 0.9)`. Atributos como `self.paciencia` pertencem a cada
instância.

A regra "quando a melhor perda muda, a contagem zera" é uma **invariante**: vale antes e depois de cada
método. O `_` no início do nome é um aviso, "isto é da caldeira". Python não impede o acesso; o acordo é
social.

### Atributo de classe e de instância

O que se escreve direto no corpo da classe é **compartilhado** por todas as instâncias. Serve para
constantes. Uma lista ali se torna um estado global disfarçado.

### Dataclasses

Para registros, escrever `__init__` à mão é repetitivo. O decorador `@dataclass` o gera, além da
comparação por valor e de uma representação legível. Com `frozen=True`, os campos não podem ser
reatribuídos, o que é ótimo para configurações:

```python
from dataclasses import dataclass, field, replace

@dataclass(frozen=True)
class ConfigTreino:
    taxa: float
    epocas: int = 10
    etiquetas: list[str] = field(default_factory=list)

    def __post_init__(self):
        if self.taxa <= 0:
            raise ValueError(f"taxa deve ser positiva, recebi {self.taxa}")

base = ConfigTreino(taxa=0.1)
maior = replace(base, taxa=0.3)
print(maior)
print(base == ConfigTreino(0.1), base is ConfigTreino(0.1))
```

```text
ConfigTreino(taxa=0.3, epocas=10, etiquetas=[])
True False
```

O `default_factory` cria uma lista nova para cada objeto. O `frozen` impede reatribuir `etiquetas`, mas
não impede um `append` na lista que está ali dentro.

### Interfaces e composição

Uma função que faz `modelo.prever(x)` aceita qualquer objeto que tenha `prever`. Não é preciso herdar de
nada; o que importa é o comportamento. É o chamado *duck typing*.

**Herança** diz "é um": a subclasse promete servir em todo lugar em que a classe mãe serve. **Composição**
diz "tem um": o objeto guarda outro e usa seus métodos. Prefira composição. Trocar uma peça é mais fácil
do que mudar de família.

::check{question="classes-atributo-compartilhado"}

## Exemplos práticos

Componha um classificador com peças trocáveis. O `Classificador` não sabe como o texto é pontuado:

```python
class ContaPalavras:
    def __init__(self, positivas):
        self.positivas = set(positivas)

    def pontuar(self, texto):
        return sum(p in self.positivas for p in texto.lower().split())

class SempreZero:
    def pontuar(self, texto):
        return 0

class Classificador:
    def __init__(self, pontuador, limite):
        self.pontuador = pontuador
        self.limite = limite

    def prever(self, texto):
        return "positivo" if self.pontuador.pontuar(texto) >= self.limite else "neutro"

frase = "Modelo bom e muito útil"
print(Classificador(ContaPalavras(["bom", "útil"]), 2).prever(frase))
print(Classificador(SempreZero(), 2).prever(frase))
```

```text
positivo
neutro
```

`SempreZero` parece inútil, mas é uma linha de base para comparação e um dublê perfeito em testes. Nenhuma
das peças herda de nada.

Métodos especiais ligam o objeto à linguagem. Com `__len__` e `__getitem__`, ele passa a aceitar `len()`,
índices e até `for`:

```python
class ConjuntoDeTextos:
    def __init__(self, textos, transformar=str.lower):
        self._textos = list(textos)
        self._transformar = transformar

    def __len__(self):
        return len(self._textos)

    def __getitem__(self, i):
        return self._transformar(self._textos[i])

dados = ConjuntoDeTextos(["Rede NEURAL", "Vetor"])
print(len(dados), dados[0], [t for t in dados])
```

```text
2 rede neural ['rede neural', 'vetor']
```

Essa é, quase literalmente, a interface de um conjunto de dados em PyTorch, que você usará no módulo 5. A
transformação ocorre na hora do acesso, e não para todos os itens na criação.

## Erros comuns

- **Lista como atributo de classe.** `class Turma: alunos = []` faz todas as turmas dividirem os alunos.
  Crie a lista no `__init__`.
- **Esquecer o `self`.** `passo = 1` dentro de um método cria uma variável local que some no fim. O certo
  é `self.passo = 1`.
- **Objeto que nasce inválido.** Se é preciso chamar `configurar()` depois de criar, alguém vai esquecer.
  Valide no `__init__` ou no `__post_init__`.
- **Herdar só para reaproveitar código.** Uma `PilhaDeTarefas(list)` ganha `insert` e `sort`, que quebram a
  ideia de pilha. Guarde uma lista dentro dela.
- **Getters e setters para tudo.** Em Python, acesse o atributo. Se um dia for preciso validar, `@property`
  acrescenta a regra sem mudar quem usa.
- **Classe que faz tudo.** Se a descrição precisa de "e" três vezes, há três classes ali.

## Resumo

Uma classe une dados que mudam juntos às regras que os protegem. O construtor entrega um objeto válido, e
os métodos mantêm a invariante. Dataclasses são a forma curta de escrever registros, e as congeladas servem
para configuração. O que importa para quem usa é o comportamento, por isso interfaces pequenas e composição
envelhecem melhor do que heranças profundas. E, se não há estado a proteger, escreva uma função.

Quem usa uma classe precisa saber o que cada método espera. A próxima aula escreve isso no próprio código,
de um modo que uma ferramenta consegue conferir.
