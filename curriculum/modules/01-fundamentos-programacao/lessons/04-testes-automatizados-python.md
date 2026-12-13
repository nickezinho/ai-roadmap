---
slug: testes-automatizados-python
title: "Testes: provar que funciona e que continua funcionando"
order: 4
objective: Escrever testes com pytest que verifiquem comportamento, cubram casos de borda e falhem quando o código está errado.
estimated_minutes: 65
required: true
skills: [testes-automatizados]
labs: []
challenges: [casos-que-detectam-defeitos, quase-iguais]
resources:
  - slug: pytest-primeiros-passos
    sections: "Create your first test, Assert that a certain exception is raised e Compare floating-point values with pytest.approx"
    why: "É o roteiro oficial para rodar seu primeiro teste na sua máquina."
  - slug: pytest-parametrizacao
    sections: "@pytest.mark.parametrize: parametrizing test functions"
    why: "Mostra como cobrir muitos casos sem copiar o mesmo teste."
  - slug: cs50p-testes-unitarios
    sections: "Semana 5 inteira"
    why: "Aula aberta sobre testes unitários, para ver o raciocínio em outro contexto."
---

## Intuição

Você conserta um vazamento na pia e abre a torneira para conferir. Isso é um teste manual. Agora
imagine um prédio com mil torneiras: toda vez que alguém mexe em um cano, qualquer uma pode voltar a
pingar. Ninguém abre mil torneiras por dia. O que se faz é instalar sensores.

Testes automatizados são os sensores. Cada um vigia um comportamento e apita quando ele muda. O
valor não está em provar hoje que o código funciona, coisa que você já conferiu a olho. Está em
avisar daqui a três meses, quando outra pessoa mexer em algo que parecia não ter relação.

Mas um sensor que nunca apita pode estar só desligado. Um teste que passa com qualquer código não
protege nada. Daí vem a pergunta mais importante da aula: **que defeito este teste pegaria?** Se
você não sabe responder, o teste é enfeite.

Em IA isso pesa ainda mais. Um erro comum de programação derruba o programa e chama atenção. Um
erro de normalização não derruba nada: o modelo treina, só que pior, e ninguém sabe o motivo.

## Explicação técnica

### Anatomia

Um teste tem três partes: **preparar** os dados, **agir** chamando o código e **verificar** o
resultado. A verificação usa `assert condicao`, que não faz nada quando a condição é verdadeira e
levanta `AssertionError` quando é falsa.

```python
def normalizar(valores):
    """Leva os valores para o intervalo de 0 a 1."""
    menor, maior = min(valores), max(valores)
    if menor == maior:
        return [0.0 for _ in valores]
    return [(v - menor) / (maior - menor) for v in valores]

def test_extremos_viram_zero_e_um():
    entrada = [10, 20, 30]            # preparar
    saida = normalizar(entrada)       # agir
    assert saida[0] == 0.0            # verificar
    assert saida[-1] == 1.0

test_extremos_viram_zero_e_um()
print("passou")
```

```text
passou
```

Com o **pytest**, não é preciso chamar a função à mão. Ele encontra arquivos `test_*.py`, executa as
funções `test_*` e, na falha, mostra os valores envolvidos. O comando é `python -m pytest`.

### O que testar

Pense em **classes de entrada**. Testar `[10, 20, 30]` e `[11, 21, 31]` quase não acrescenta nada,
porque os dois exercitam o mesmo raciocínio. Procure onde o comportamento muda:

- o caso típico;
- as bordas: coleção vazia, um único item, valores iguais, zero, negativos, o limite exato;
- o que deve ser recusado, com a exceção esperada;
- as **propriedades**, que valem para qualquer entrada: a saída tem o mesmo tamanho da entrada,
  todos os valores ficam entre 0 e 1, a ordem relativa se mantém.

Propriedades são valiosas quando você não sabe o resultado exato, situação comum em aprendizado de
máquina.

### Números reais

Nunca compare `float` com `==` depois de uma conta. Com o pytest, use `pytest.approx`. Sem ele, use
`math.isclose`, que combina duas tolerâncias:

$$|a - b| \le \max(\text{rel} \cdot \max(|a|, |b|),\ \text{abs})$$

A **relativa** acompanha a escala: um erro de 1 é enorme perto de 2 e irrelevante perto de um
bilhão. A **absoluta** é necessária perto do zero, onde qualquer erro relativo parece gigante.

::check{question="testes-tolerancia-zero"}

### Independência

Cada teste deve passar sozinho e em qualquer ordem. Isso exclui depender de arquivo deixado por
outro teste, da hora atual, da rede ou de números aleatórios sem semente fixa.

## Exemplos práticos

Um arquivo de testes completo, para rodar na sua máquina com o pytest instalado:

```python
import pytest
from minha_lib import normalizar

@pytest.mark.parametrize("entrada, esperado", [
    ([0, 5, 10], [0.0, 0.5, 1.0]),
    ([-2, 0, 2], [0.0, 0.5, 1.0]),
    ([7, 7, 7], [0.0, 0.0, 0.0]),
    ([3], [0.0]),
])
def test_valores_conhecidos(entrada, esperado):
    assert normalizar(entrada) == pytest.approx(esperado)

def test_lista_vazia_e_recusada():
    with pytest.raises(ValueError):
        normalizar([])
```

Cada linha de `parametrize` vira um teste com resultado próprio. O último caso documenta uma
decisão: `min([])` levanta `ValueError`, e o teste transforma esse acidente em contrato.

Agora, o teste do teste. Pegue a função e estrague-a de propósito. Se nenhum teste reclamar, falta
um caso. A técnica se chama **teste de mutação** e cabe em poucas linhas:

```python
def mutante(valores):
    menor, maior = min(valores), max(valores)
    if menor == maior:
        return [0.0 for _ in valores]
    return [v / maior for v in valores]      # defeito: esqueceu o mínimo

def detecta(funcao, casos):
    return any(funcao(entrada) != esperado for entrada, esperado in casos)

fracos = [([0, 5, 10], [0.0, 0.5, 1.0])]
fortes = fracos + [([10, 20, 30], [0.0, 0.5, 1.0])]
print(detecta(mutante, fracos), detecta(mutante, fortes))
```

```text
False True
```

Com mínimo zero, o defeito é invisível. O caso fraco parecia razoável e não protegia nada. É assim
que o desafio desta aula avalia os seus casos.

Por fim, uma propriedade verificada em muitas entradas, com semente fixa para ser reproduzível:

```python
import random

sorteio = random.Random(0)
for _ in range(200):
    dados = [sorteio.uniform(-100, 100) for _ in range(sorteio.randint(1, 20))]
    saida = normalizar(dados)
    assert len(saida) == len(dados)
    assert all(0.0 <= v <= 1.0 for v in saida)
print("200 entradas verificadas")
```

```text
200 entradas verificadas
```

## Erros comuns

- **Copiar a fórmula do código para o teste.** Se os dois têm o mesmo engano, o teste passa. O valor
  esperado deve vir de outra fonte: conta à mão, caso conhecido ou propriedade.
- **Testar a implementação, não o comportamento.** Verificar nomes de variáveis internas faz o teste
  quebrar em qualquer reorganização, mesmo correta.
- **Só testar o caminho feliz.** Os defeitos moram nas bordas. Uma lista vazia e um item repetido
  encontram mais problemas do que dez casos típicos.
- **Um teste que verifica dez coisas.** A primeira falha esconde as outras nove. Prefira um
  comportamento por teste, com um nome que o descreva.
- **Perseguir 100% de cobertura.** Cobertura mede linhas executadas, não verificadas. Um teste sem
  `assert` cobre tudo e não prova nada.
- **Afrouxar a tolerância até passar.** Se `1e-6` falha e `0.1` passa, talvez o código esteja errado.

## Resumo

Testes são sensores: valem pelo defeito que detectam. Estruture cada um em preparar, agir e
verificar. Escolha casos por classe de entrada, dando atenção às bordas, e use propriedades quando
não souber o valor exato. Compare números reais com tolerância, relativa em geral e absoluta perto
de zero. Mantenha os testes independentes e reproduzíveis. E, para confiar neles, quebre o código
de propósito e confira se o alarme toca.

Com código organizado e vigiado, falta velocidade para lidar com milhões de números. Esse é o
assunto do NumPy.
