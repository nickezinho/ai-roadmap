---
slug: arquivos-e-excecoes
title: "Arquivos e exceções: lidar com o mundo de fora"
order: 6
objective: Ler e escrever arquivos de texto, CSV e JSON, validar a entrada na fronteira do programa e tratar só os erros que se sabe resolver.
estimated_minutes: 65
required: true
skills: [tratamento-de-erros]
labs: []
challenges: [ler-csv-com-erros, validar-configuracao]
resources:
  - slug: python-tutorial-entrada-saida
    sections: "Lendo e escrevendo arquivos, Métodos de objetos arquivo e Gravando dados estruturados com json"
    why: "Referência em português para os modos de abertura e o módulo json."
  - slug: python-tutorial-erros
    sections: "Tratamento de exceções, Levantando exceções, Encadeamento de exceções e Ações de limpeza predefinidas"
    why: "Detalha else, finally e from, que aparecem nesta aula."
  - slug: python-pathlib
    sections: "Uso básico, Operadores e Lendo e escrevendo arquivos"
    why: "Consulta rápida para montar caminhos sem juntar texto à mão."
---

## Intuição

Dentro do seu programa, tudo obedece. Você criou a lista, sabe o que há nela. Do lado de fora é
diferente: o arquivo pode não existir, o disco pode encher, uma linha pode ter vindo pela metade, uma
idade pode ser "trinta e dois".

Pense em um restaurante. Os ingredientes chegam pela porta dos fundos, e é ali que alguém confere a
nota, cheira o peixe e recusa a caixa amassada. Dali para dentro, os cozinheiros confiam no que
recebem. Ninguém cheira o peixe de novo a cada prato.

Um bom programa tem essa porta. Na **fronteira**, ele desconfia de tudo: verifica, converte, recusa.
No miolo, trabalha com dados limpos. Quando a conferência fica espalhada, ninguém sabe o que já foi
verificado.

E quando algo dá errado? Há duas situações distintas. Um ovo quebrado na caixa é esperado: separe,
anote, siga. A cozinha pegando fogo não é: pare tudo e avise alguém. As **exceções** existem para
marcar essa diferença, e a pergunta que guia esta aula é: **quem, neste código, sabe o que fazer com
este problema?**

## Explicação técnica

### Abrir, usar, fechar

Um arquivo aberto é um recurso emprestado do sistema. O bloco `with` garante a devolução, mesmo que
algo falhe no meio:

```python
from pathlib import Path

caminho = Path("notas.txt")
with open(caminho, "w", encoding="utf-8") as arquivo:
    arquivo.write("atenção\n")
    arquivo.write("gradiente\n")

with open(caminho, encoding="utf-8") as arquivo:
    for linha in arquivo:
        print(repr(linha.rstrip("\n")))
```

```text
'atenção'
'gradiente'
```

O modo `"r"` lê, `"w"` **apaga o conteúdo** e escreve, `"a"` acrescenta no fim e `"x"` cria, mas falha
se o arquivo já existir. Percorrer o arquivo com `for` traz uma linha por vez, sem carregar tudo na
memória.

O disco guarda bytes, e a **codificação** diz como virar texto. Sempre informe `encoding="utf-8"`. Sem
isso, o padrão pode depender da versão do Python e do sistema, e o "ç" chega estragado do outro lado.

### CSV e JSON

Não separe CSV com `split(",")`: um campo entre aspas pode conter vírgula. O módulo `csv` conhece as
regras. Ele entrega **tudo como texto**, e a conversão é sua. Já o JSON preserva números, textos,
booleanos, listas, dicionários e nulo, que vira `None`.

### O caminho de uma exceção

Quando algo dá errado, a função atual é interrompida e a exceção sobe para quem a chamou, e para quem
chamou esse, até encontrar um `except` compatível. Se não encontrar, o programa termina e mostra o
rastro. As quatro partes da instrução têm papéis diferentes:

- `try`: o trecho que pode falhar, o menor possível;
- `except Tipo`: o que fazer com **aquele** problema;
- `else`: roda se não houve exceção;
- `finally`: roda sempre, para limpeza.

Exceções formam uma hierarquia. `FileNotFoundError` é um tipo de `OSError`, e quase todas são tipos de
`Exception`. Capturar um tipo captura também os mais específicos, por isso os específicos vêm antes.

### Traduzir sem perder a origem

Quem usa `carregar_config` quer saber que a configuração é inválida, não que o caractere 12 do JSON é
inesperado. Crie um erro com o vocabulário do problema e preserve a causa com `from`:

```python
import json

class ConfiguracaoInvalida(ValueError):
    """A configuração não pode ser usada."""

def interpretar(texto):
    try:
        dados = json.loads(texto)
    except json.JSONDecodeError as erro:
        raise ConfiguracaoInvalida(f"JSON malformado na linha {erro.lineno}") from erro
    if "taxa" not in dados:
        raise ConfiguracaoInvalida("falta o campo 'taxa'")
    return dados

for texto in ['{"taxa": 0.1}', '{"taxa": ', '{"passos": 3}']:
    try:
        print("ok:", interpretar(texto))
    except ConfiguracaoInvalida as erro:
        print("recusada:", erro)
```

```text
ok: {'taxa': 0.1}
recusada: JSON malformado na linha 1
recusada: falta o campo 'taxa'
```

::check{question="arquivos-try-minimo"}

## Exemplos práticos

Um carregador de CSV que separa o peixe bom do ruim. Ele não para na primeira linha defeituosa nem a
esconde: guarda o motivo e o número da linha.

```python
import csv

Path("leituras.csv").write_text(
    'sensor,valor\nA,10.5\nB,quebrado\n"C, reserva",7\n', encoding="utf-8")

def carregar(caminho):
    bons, ruins = [], []
    with open(caminho, newline="", encoding="utf-8") as arquivo:
        leitor = csv.DictReader(arquivo)
        for registro in leitor:
            try:
                valor = float(registro["valor"])
            except ValueError:
                ruins.append((leitor.line_num, registro["valor"]))
            else:
                bons.append({"sensor": registro["sensor"], "valor": valor})
    return bons, ruins

bons, ruins = carregar("leituras.csv")
print(bons)
print(ruins)
```

```text
[{'sensor': 'A', 'valor': 10.5}, {'sensor': 'C, reserva', 'valor': 7.0}]
[(3, 'quebrado')]
```

Repare no tamanho do `try`: uma linha. Se `registro["sensor"]` estivesse dentro dele, um erro de
programação ali poderia ser confundido com dado ruim.

Escrever também merece cuidado. Se o programa morre no meio de um `"w"`, o arquivo antigo já foi
apagado e o novo está pela metade. Escreva em um vizinho e troque no fim:

```python
def salvar_json(caminho, dados):
    destino = Path(caminho)
    provisorio = destino.with_suffix(".tmp")
    provisorio.write_text(json.dumps(dados, ensure_ascii=False, indent=2), encoding="utf-8")
    provisorio.replace(destino)

salvar_json("resumo.json", {"descrição": "treino", "linhas": 2})
print(Path("resumo.json").read_text(encoding="utf-8"))
print("sobrou provisório:", Path("resumo.tmp").exists())
```

```text
{
  "descrição": "treino",
  "linhas": 2
}
sobrou provisório: False
```

A troca ocorre de uma vez no mesmo sistema de arquivos: quem lê encontra a versão antiga ou a nova, e
não uma mistura. Pontos de controle de treino são salvos assim.

## Erros comuns

- **`except:` sem tipo.** Captura até o Ctrl+C e os seus erros de digitação. Nomeie a exceção que você
  sabe tratar.
- **`except Exception: pass`.** O programa segue com dados faltando e ninguém fica sabendo. Se a
  decisão é ignorar, ao menos conte e registre.
- **Abrir com `"w"` para "dar uma olhada".** O conteúdo some na abertura, antes de qualquer escrita.
- **Confiar que o arquivo existe porque você verificou antes.** Entre `exists()` e `open()`, ele pode
  sumir. Tente abrir e trate `FileNotFoundError`.
- **Descartar linhas em silêncio.** Se 40% foram recusadas, o modelo treinará em outra população.
  Informe sempre quantas ficaram de fora e por quê.
- **Comparar valores do CSV como números.** Eles são texto: `"9" > "10"` é verdadeiro.

## Resumo

O mundo externo falha, então concentre a desconfiança na fronteira: abra com `with` e codificação
explícita, use os módulos `csv` e `json`, converta e valide antes de passar adiante. Uma exceção sobe
até quem sabe resolvê-la. Mantenha o `try` pequeno, capture tipos específicos e traduza erros para o
vocabulário do problema, com `from` para não perder a causa. Dado ruim e esperado se registra; situação
inesperada interrompe. Para gravar, escreva em um arquivo provisório e troque no fim.

Tratar erros previstos é metade do trabalho. A outra metade é investigar os que ninguém previu.
