---
slug: terminal-linux
title: "Terminal Linux: conversar com a máquina por texto"
order: 13
objective: Navegar, inspecionar e combinar comandos no shell, entender caminhos, permissões e códigos de saída, e agir com segurança em um servidor remoto.
estimated_minutes: 65
required: true
skills: [ferramentas-de-desenvolvimento]
labs: []
challenges: [resolver-caminho, contar-como-no-shell]
resources:
  - slug: ubuntu-linha-de-comando
    sections: "Opening a terminal, Creating folders and files, Moving and manipulating files, A bit of plumbing e Hidden files"
    why: "Tutorial guiado para repetir no seu terminal, do primeiro comando aos pipes."
  - slug: missing-semester-shell
    sections: "Using the shell, Navigating in the shell, Connecting programs e Exercises"
    why: "Aula aberta do MIT com exercícios que vão além do básico."
---

## Intuição

Uma interface gráfica é um restaurante com cardápio de fotos: você aponta e recebe. É ótimo, até querer algo
que não está no cardápio. O terminal é falar direto com a cozinha. Você precisa aprender algumas palavras,
mas pode combiná-las como quiser.

E por que isso importa para IA? Porque a placa de vídeo que treina o seu modelo provavelmente está em outro
prédio, em uma máquina sem monitor. A porta de entrada é uma janela de texto.

A grande ideia do shell cabe em uma imagem: **peças de encanamento**. Cada programa faz uma coisa só e bem.
Um lista, outro filtra, outro ordena, outro conta. Uma barra vertical encaixa a saída de um na entrada do
outro. Com meia dúzia de peças você responde perguntas que nenhum botão previu, como "quais os três erros mais
frequentes neste registro de dois gigabytes?".

Você já conhece essa ideia. É o pipeline de funções da aula 3, com o fluxo sob demanda dos geradores da aula
10.

Um aviso honesto: a cozinha não pergunta "tem certeza?". O que se apaga pelo terminal, em geral, não vai para
a lixeira.

## Explicação técnica

### Um comando por dentro

`ls -l dados` tem três partes: o **programa** (`ls`), uma **opção** que muda o comportamento (`-l`) e um
**argumento** sobre o qual agir (`dados`). Os espaços separam as partes, portanto um nome com espaço precisa de
aspas. `man ls` ou `ls --help` mostram o manual.

### Caminhos

O sistema de arquivos é uma árvore com raiz em `/`. Um caminho **absoluto** começa por `/` e vale em qualquer
lugar. Um caminho **relativo** parte da pasta atual, mostrada por `pwd`.

| Símbolo | Significado |
|---|---|
| `.` | a pasta atual |
| `..` | a pasta acima |
| `~` | a sua pasta pessoal |
| `*` | qualquer sequência de caracteres em nomes |

Quem expande o `*` é o shell, **antes** de o programa rodar. Nomes que começam com ponto são ocultos e aparecem
com `ls -a`.

### Os comandos do dia a dia

| Para | Use |
|---|---|
| navegar e olhar | `pwd`, `ls -lh`, `cd` |
| criar, copiar, mover, apagar | `mkdir -p`, `cp -r`, `mv`, `rm` |
| ler | `cat`, `less`, `head -n 5`, `tail -f` |
| procurar | `grep -rn texto pasta`, `find . -name "*.csv"` |
| resumir | `wc -l`, `sort`, `uniq -c`, `cut -d, -f2` |
| espaço, memória e processos | `du -sh`, `df -h`, `free -h`, `top`, `kill` |

### Canais e redirecionamento

Todo programa tem uma entrada e duas saídas: a normal e a de erros. `>` grava a saída normal em um arquivo,
**apagando** o anterior. `>>` acrescenta. `2>` redireciona os erros. `|` liga a saída de um à entrada do
próximo.

### Código de saída

Ao terminar, cada programa deixa um número: zero é sucesso, qualquer outro é falha. A variável `$?` guarda o
último. `a && b` executa `b` só se `a` deu certo, e `a || b` só se falhou. É assim que a automação decide se
continua, e foi por isso que o projeto pede um código diferente de zero em caso de erro.

### Permissões

`ls -l` mostra algo como `-rwxr-x---`. Depois do primeiro caractere vêm três grupos, para **dono**, **grupo** e
**outros**, com leitura (`r`), escrita (`w`) e execução (`x`). `chmod u+x script.sh` permite ao dono executar.
`chmod 600 segredo` deixa o arquivo só para o dono. `sudo` executa como administrador: use apenas quando souber
o que o comando faz.

::check{question="linux-redirecionamento"}

## Exemplos práticos

Repita no seu terminal. Comece criando uma área de testes:

```bash
mkdir -p oficina/dados
cd oficina
printf 'INFO inicio\nERRO memoria\nINFO lote\nERRO rede\nERRO memoria\n' > dados/treino.log
ls dados
wc -l < dados/treino.log
```

```text
treino.log
5
```

Antes de cada comando, diga em voz baixa o que espera ver e compare com o que apareceu. É o hábito mais valioso no
terminal, porque um comando que fez outra coisa raramente avisa.

Agora o encanamento. Quais são os erros mais frequentes?

```bash
grep ERRO dados/treino.log | sort | uniq -c | sort -rn | sed 's/^ *//'
```

```text
2 ERRO memoria
1 ERRO rede
```

Leia da esquerda para a direita: filtra as linhas com ERRO, ordena, conta as repetidas **vizinhas**, ordena pela
contagem do maior para o menor e tira os espaços do começo. O primeiro `sort` é necessário porque `uniq` só
compara uma linha com a anterior.

Código de saída e encadeamento:

```bash
grep -q ERRO dados/treino.log && echo "há erros"
grep -q PANICO dados/treino.log || echo "nenhum pânico"
ls inexistente 2> erros.txt
echo "código diferente de zero: $(( $? != 0 ))"
```

```text
há erros
nenhum pânico
código diferente de zero: 1
```

Um script com permissão de execução e com proteção contra falhas silenciosas:

```bash
cat > resumo.sh <<'FIM'
#!/usr/bin/env bash
set -euo pipefail
arquivo="$1"
echo "linhas: $(wc -l < "$arquivo")"
echo "erros: $(grep -c ERRO "$arquivo")"
FIM
chmod u+x resumo.sh
./resumo.sh dados/treino.log
```

```text
linhas: 5
erros: 3
```

A linha `set -euo pipefail` interrompe o script no primeiro erro, no uso de variável não definida e em falhas no
meio de um pipe. As aspas em `"$arquivo"` protegem nomes com espaço.

**Em um servidor remoto**, `ssh usuario@servidor` abre um terminal lá. Um treino iniciado nessa janela pode ser
encerrado se a conexão cair. Use `tmux`: `tmux new -s treino` cria uma sessão, `Ctrl+b` seguido de `d` sai sem
encerrá-la, e `tmux attach -t treino` volta. Para copiar resultados, use `scp` ou `rsync`.

## Erros comuns

- **Confundir `>` com `>>`.** Um caractere a menos apaga o registro de ontem. E `sort a > a` esvazia o arquivo,
  porque o shell o abre para escrita antes de o `sort` ler.
- **`rm -r` com caminho montado por variável.** Se `$PASTA` estiver vazia, `rm -r "$PASTA"/*` aponta para a raiz.
  Antes de apagar, troque `rm` por `ls` e veja a lista.
- **Espaço no nome sem aspas.** `rm meu arquivo` tenta apagar dois arquivos.
- **`uniq` sem `sort`.** Repetições que não são vizinhas são contadas separadas.
- **`sudo` para calar um "permission denied".** A permissão negada é uma informação. Entenda de quem é o arquivo.
- **`chmod 777`.** Qualquer usuário pode alterar ou trocar o conteúdo. Dê a menor permissão que resolve.
- **Colar da internet um comando que você não leu.** Vale em dobro para os que começam com `sudo` ou terminam em
  `| bash`.

## Resumo

O shell combina programas pequenos por meio de texto. Caminhos absolutos partem da raiz e relativos partem da
pasta atual. `|` liga programas, `>` grava por cima, `>>` acrescenta. O código de saída diz se deu certo, e a
automação depende dele. Permissões separam dono, grupo e outros. Confira a saída contra a expectativa, liste
antes de apagar e use uma sessão persistente no servidor.

O terminal apaga sem lixeira. Para o código, existe uma ferramenta que guarda cada versão e permite voltar no
tempo.
