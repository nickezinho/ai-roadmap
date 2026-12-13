---
slug: depuracao-sistematica
title: "Depuração: investigar em vez de adivinhar"
order: 7
objective: Ler um rastro de erro, reproduzir um defeito em um caso mínimo e localizá-lo dividindo o problema ao meio, com breakpoint e logs.
estimated_minutes: 60
required: true
skills: [tratamento-de-erros]
labs: []
challenges: [corrigir-media-movel, primeira-versao-ruim]
resources:
  - slug: python-pdb
    sections: "Comandos de depuração (next, step, where, p, continue, break)"
    why: "Lista os comandos que você usará depois de um breakpoint()."
  - slug: python-logging
    sections: "Quando usar logging, Um exemplo simples e Níveis de Logging"
    why: "Ajuda a escolher entre print, log e exceção."
---

## Intuição

Uma luz da casa não acende. Há quem troque a lâmpada, o interruptor e a fiação ao mesmo tempo. Se
acender, essa pessoa não sabe o que consertou; se não acender, sabe menos ainda do que no começo.

Há outro jeito. A lâmpada funciona em outro bocal? Então ela está boa. Chega energia ao interruptor?
Então o problema está entre ele e a lâmpada. Cada pergunta **descarta metade da casa**. Em poucas
perguntas, sobra um fio.

Depurar é isso. O defeito não é azar nem mágica: em algum ponto, o estado do programa estava certo, e,
no passo seguinte, estava errado. O trabalho é encontrar esse passo. A intuição sugere por onde
começar, mas quem decide é a evidência.

Uma mudança de atitude ajuda: pare de perguntar "por que não funciona?" e pergunte **"o que eu acredito
que é verdade aqui, e como confiro?"** Todo defeito vive em uma crença errada. Você jura que a lista
está ordenada, que a função recebeu graus, que o arquivo é o da versão nova. Uma dessas juras é falsa.

## Explicação técnica

### O rastro se lê de baixo para cima

Um *traceback* não é ruído. A **última linha** diz o tipo e a mensagem. Logo acima está a linha que
falhou. Subindo, vê-se quem chamou quem. A falha aparece embaixo, mas a **causa** pode estar mais acima,
em quem passou o valor errado.

```python
import traceback

def media(valores):
    return sum(valores) / len(valores)

def relatorio(grupos):
    return {nome: media(v) for nome, v in grupos.items()}

try:
    relatorio({"treino": [1, 2], "teste": []})
except ZeroDivisionError as erro:
    print(type(erro).__name__, "-", erro)
    print([quadro.name for quadro in traceback.extract_tb(erro.__traceback__)][-1])
```

```text
ZeroDivisionError - division by zero
media
```

A exceção nasceu em `media`, e a função está correta. A pergunta útil é: por que `relatorio` recebeu um
grupo vazio?

### O método

1. **Reproduza.** Sem reproduzir, você não saberá se consertou. Anote entrada, versão e semente.
2. **Reduza.** Corte a entrada pela metade enquanto o erro persistir. Um caso de três linhas quase
   sempre explica o de três milhões.
3. **Formule uma hipótese** que possa ser desmentida: "a lista chega vazia em `media`".
4. **Teste uma coisa por vez**, escolhendo a observação que divide o problema ao meio.
5. **Corrija a causa, não o sintoma**, e transforme o caso mínimo em teste.

### Dividir ao meio

Em um pipeline de oito etapas, não confira da primeira à oitava. Olhe o estado depois da quarta. Se está
certo, o defeito está na segunda metade. São três perguntas em vez de até oito. Com mil versões de um
programa, dez testes bastam, porque $2^{10} = 1024$.

### Ferramentas

- `print(f"{x=}")` mostra o nome e o valor. É legítimo para uma pergunta rápida.
- `breakpoint()` pausa o programa naquele ponto e abre o depurador. Os comandos essenciais: `p expr`
  mostra um valor, `n` avança uma linha, `s` entra na função, `w` mostra onde você está, `c` continua e
  `q` encerra.
- `assert condicao, mensagem` transforma uma crença em verificação permanente. Não o use para validar
  entrada externa, pois `python -O` desliga os asserts.
- `logging` registra eventos com nível (`DEBUG`, `INFO`, `WARNING`, `ERROR`). Diferente do `print`, pode
  ficar no código e ser ligado quando preciso.

::check{question="depuracao-ler-rastro"}

## Exemplos práticos

Um defeito sem mensagem de erro é o pior tipo. Esta função deveria dar a média dos últimos `k` valores
da perda:

```python
def media_final(perdas, k):
    ultimos = perdas[-k:-1]
    return sum(ultimos) / k

print(media_final([9, 9, 2, 4], 2))
```

```text
1.0
```

O esperado é 3. Não há exceção, só um número plausível. Reduza e olhe o estado no meio da função:

```python
perdas, k = [9, 9, 2, 4], 2
ultimos = perdas[-k:-1]
print(f"{ultimos=} {len(ultimos)=}")
assert perdas[-k:] == [2, 4]
```

```text
ultimos=[2] len(ultimos)=1
```

A crença "`ultimos` tem `k` itens" era falsa: a fatia exclui o fim. Agora a correção, com o caso mínimo
virando teste. Um `assert` guarda a crença que falhou:

```python
def media_final(perdas, k):
    if not 1 <= k <= len(perdas):
        raise ValueError(f"k={k} fora de 1..{len(perdas)}")
    ultimos = perdas[-k:]
    assert len(ultimos) == k
    return sum(ultimos) / k

assert media_final([9, 9, 2, 4], 2) == 3
print("corrigido")
```

```text
corrigido
```

Agora, a busca pela metade em um pipeline. Cada etapa recebe a saída da anterior, e alguma introduz um
valor negativo, que não deveria existir:

```python
etapas = [lambda v: v + 3, lambda v: v * 2, lambda v: v - 20, lambda v: v + 1, lambda v: v * 3]

def estado_apos(n, v=2):
    for etapa in etapas[:n]:
        v = etapa(v)
    return v

bom, ruim, perguntas = 0, len(etapas), 0
while ruim - bom > 1:
    meio = (bom + ruim) // 2
    perguntas += 1
    if estado_apos(meio) >= 0:
        bom = meio
    else:
        ruim = meio
print(f"a etapa {ruim} introduziu o defeito, com {perguntas} perguntas")
```

```text
a etapa 3 introduziu o defeito, com 2 perguntas
```

O raciocínio exige que, uma vez estragado, o estado continue estragado. É o mesmo princípio do comando
`git bisect`, que procura a versão em que um defeito entrou.

Por fim, um registro que se liga quando necessário:

```python
import logging, sys

logging.basicConfig(stream=sys.stdout, level=logging.INFO, format="%(levelname)s %(message)s", force=True)
log = logging.getLogger("treino")
log.debug("gradiente=%s", 0.3)
log.info("época %d, perda %.2f", 1, 0.5)
log.warning("perda subiu por %d épocas", 3)
```

```text
INFO época 1, perda 0.50
WARNING perda subiu por 3 épocas
```

A mensagem de `debug` foi omitida pelo nível. Trocar `INFO` por `DEBUG` a revela, sem tocar no resto.

## Erros comuns

- **Mudar várias coisas de uma vez.** Se funcionar, você não saberá por quê, e pode ter criado outro
  defeito.
- **Consertar o sintoma.** Um `if len(v) == 0: return 0` faz a exceção sumir e o relatório mentir.
- **Ler só a primeira linha do rastro.** A informação principal está na última.
- **Depurar com o conjunto inteiro.** Cada tentativa leva minutos, e você desiste de conferir. Reduza.
- **Confiar que o código editado é o que está rodando.** Em cadernos interativos, células antigas
  deixam estado na memória. Reinicie e rode do começo.
- **Deixar segredos em logs.** Senhas, chaves e dados pessoais não pertencem a um registro.

## Resumo

Depurar é encontrar a crença falsa. Leia o rastro de baixo para cima, reproduza, reduza, formule uma
hipótese que possa ser desmentida e teste uma coisa por vez. Divida o problema ao meio: cada observação
bem escolhida elimina metade dos suspeitos. Use `breakpoint()` para explorar, `assert` para fixar crenças
e `logging` para o que deve ficar. Corrigido o defeito, o caso mínimo vira teste e ele não volta calado.

Parte dos defeitos nasce de dados soltos que deveriam andar juntos. Classes cuidam disso.
