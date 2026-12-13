---
slug: git-e-colaboracao
title: "Git: uma máquina do tempo para o código"
order: 14
objective: Explicar commits, área de preparação e ramos como um grafo de fotografias, registrar mudanças com clareza e integrar o trabalho de várias pessoas.
estimated_minutes: 70
required: true
skills: [ferramentas-de-desenvolvimento]
labs: []
challenges: [estado-dos-arquivos, base-comum]
resources:
  - slug: git-livro-gravando
    sections: "Verificando o status dos seus arquivos, Preparando Arquivos Modificados, Ignorando Arquivos e Fazendo o Commit de suas Alterações"
    why: "Capítulo do livro oficial, em português, para acompanhar no terminal."
  - slug: git-livro-ramificacao
    sections: "Ramificação Básica, Mesclagem (Merging) Básica e Conflitos Básicos de Mesclagem"
    why: "Mostra em desenhos como os ramos se separam e se juntam."
  - slug: missing-semester-git
    sections: "Git's data model, Staging area e Exercises"
    why: "Ensina de dentro para fora, a partir do modelo de dados."
---

## Intuição

Você já teve uma pasta com `trabalho.doc`, `trabalho_final.doc`, `trabalho_final_AGORA_VAI.doc`? Aquilo é
controle de versão, feito à mão e sem memória: não diz o que mudou, nem por quê, nem qual veio de qual.

Git troca isso por um **álbum de fotografias**. De tempos em tempos você tira uma foto do projeto inteiro e
escreve uma legenda. Cada foto lembra qual foi a anterior. Pode-se folhear o álbum, comparar duas fotos e
voltar a qualquer uma.

Antes de fotografar, você arruma a cena. Talvez tenha mexido em cinco arquivos, mas só três contam a mesma
história. Coloca esses três no **palco** e fotografa. Os outros dois ficam para a próxima foto. É por isso que
existem dois passos: preparar e registrar.

E se você quiser testar uma ideia maluca sem estragar o álbum? Comece uma **linha alternativa** a partir da foto
atual. Se der certo, junte as histórias. Se não, abandone a linha, e a principal segue intacta. Várias pessoas
podem fazer isso ao mesmo tempo, cada uma na sua linha.

Quem guarda essa imagem, fotos ligadas por setas para o passado, entende quase todo comando. Quem só decora
comandos se perde no primeiro conflito.

## Explicação técnica

### Três lugares

| Lugar | O que é | Comando que leva para o próximo |
|---|---|---|
| pasta de trabalho | os arquivos que você edita | `git add` |
| área de preparação | a próxima foto, em montagem | `git commit` |
| repositório | as fotos já tiradas | `git push` envia a outro computador |

`git status` compara os três. `git diff` mostra a diferença entre a pasta e a área de preparação, e
`git diff --staged`, entre a área de preparação e a última foto.

### O commit

Um **commit** contém uma foto do projeto, a autoria, a mensagem e o endereço do commit **pai**. Seu nome é um
código calculado a partir desse conteúdo. Mude uma vírgula e o código muda, e por isso não se "edita" um commit:
cria-se outro no lugar.

### Ramos são etiquetas

Um ramo não é uma cópia do projeto. É um **nome que aponta para um commit**. Ao registrar, o nome avança para o
novo. `HEAD` indica onde você está. Criar um ramo é instantâneo, porque é só escrever uma etiqueta.

```text
A --- B --- C          main
       \
        D --- E        experimento
```

`B` é a **base comum**: o ponto em que as histórias se separaram.

### Juntar

Se `main` não andou desde a separação, juntar é só avançar a etiqueta. Se os dois lados andaram, Git compara cada
um com a base comum. O que só um lado mudou é aceito. Se os dois mudaram o mesmo trecho de modos diferentes, há um
**conflito**, e a decisão é sua: só uma pessoa sabe qual versão faz sentido.

Um conflito aparece assim no arquivo:

```text
<<<<<<< HEAD
taxa = 0.1
=======
taxa = 0.01
>>>>>>> experimento
```

Edite até ficar como deve ser, remova as marcas, rode os testes, prepare e registre.

### Desfazer sem pânico

| Situação | Comando |
|---|---|
| descartar mudança não preparada em um arquivo | `git restore arquivo` (a mudança se perde) |
| tirar da área de preparação, mantendo a mudança | `git restore --staged arquivo` |
| corrigir o último commit ainda não enviado | `git commit --amend` |
| desfazer um commit já compartilhado | `git revert codigo` (cria um commit inverso) |

A regra de ouro: **não reescreva história que outros já receberam**. Para o que é público, some um commit que
desfaz.

### Colaborar

`git clone` traz um repositório, `git pull` busca e integra novidades, `git push` envia as suas. Em equipe, o fluxo
usual é criar um ramo curto, enviar, abrir um pedido de revisão, receber comentários, ver os testes automáticos
passarem e só então juntar.

::check{question="git-area-preparacao"}

## Exemplos práticos

Esta prática é no seu computador, com o Git instalado. Siga em ordem e, antes de cada `git status`, **preveja** o
que ele vai dizer.

```bash
mkdir oficina-git && cd oficina-git
git init -b main
git config user.name "Seu Nome"
git config user.email "voce@example.com"
printf 'taxa = 0.1\n' > config.txt
git status
git add config.txt
git commit -m "Define a taxa de aprendizado inicial"
```

Agora provoque um conflito, em um lugar seguro, para perder o medo:

```bash
git switch -c experimento
printf 'taxa = 0.01\n' > config.txt
git commit -am "Reduz a taxa para estabilizar o treino"
git switch main
printf 'taxa = 0.2\n' > config.txt
git commit -am "Aumenta a taxa para acelerar o treino"
git merge experimento
git status
```

Abra `config.txt`, encontre as marcas, decida o valor, apague as marcas e termine:

```bash
git add config.txt
git commit -m "Integra o experimento mantendo a taxa de 0.01"
git log --oneline --graph --all
```

**Como saber se deu certo:** `git status` informa que não há nada a registrar, o gráfico mostra uma bifurcação que
se junta, e o commit do topo tem dois pais, visíveis com `git log -1 --format=%p`. Se algo saiu do controle antes
de concluir a junção, `git merge --abort` devolve o estado anterior a ela.

O arquivo `.gitignore` diz o que nunca fotografar. Para um projeto de IA:

```text
.venv/
__pycache__/
.env
dados/
*.ckpt
```

A lógica por trás do `status` é simples o bastante para caber em poucas linhas. Cada lugar é um dicionário de
arquivo para conteúdo:

```python
ultima_foto = {"a.py": "v1", "b.py": "v1"}
preparacao = {"a.py": "v2", "b.py": "v1"}
pasta = {"a.py": "v2", "b.py": "v3", "c.py": "v1"}

print("no próximo commit:", [n for n in preparacao if preparacao[n] != ultima_foto.get(n)])
print("modificados e não preparados:", [n for n in pasta if n in preparacao and pasta[n] != preparacao[n]])
print("não rastreados:", [n for n in pasta if n not in preparacao])
```

```text
no próximo commit: ['a.py']
modificados e não preparados: ['b.py']
não rastreados: ['c.py']
```

O desafio completa essa ideia com arquivos removidos e casos mistos.

Boa mensagem de commit diz **por quê**. "Corrige bug" não ajuda ninguém. "Recusa CSV sem cabeçalho, que gerava
colunas trocadas" explica a mudança anos depois.

## Erros comuns

- **Registrar senhas ou chaves.** Apagar no commit seguinte não resolve, porque a foto antiga continua no álbum.
  Considere a chave vazada: revogue-a primeiro e limpe a história depois.
- **Guardar dados e modelos grandes.** Git foi feito para texto, e cada versão de um arquivo de 2 GB fica para
  sempre. Use armazenamento próprio e versione a referência.
- **Um commit gigante no fim do dia.** Mistura cinco assuntos, e é impossível desfazer só um. Uma ideia por commit.
- **`git add .` sem olhar.** Rode `git status` e `git diff --staged` antes de registrar.
- **`git push --force` em ramo compartilhado.** Pode apagar o trabalho dos colegas no servidor.
- **Ramos que vivem meses.** Quanto mais longe da base, maiores os conflitos. Integre com frequência.
- **Resolver conflito escolhendo um lado às cegas.** Às vezes o correto é uma terceira versão. Leia os dois e rode
  os testes.

## Resumo

Git guarda fotografias do projeto ligadas às anteriores. Você edita na pasta, monta a próxima foto na área de
preparação e registra com uma mensagem que explica o motivo. Ramos são etiquetas móveis sobre esse grafo, e juntar
compara os dois lados com a base comum. Conflitos são decisões que só uma pessoa pode tomar. Para o que já foi
compartilhado, desfaça somando um commit inverso. Segredos e dados grandes ficam fora do álbum.

Seu código agora viaja entre pessoas. Falta fazê-lo conversar com outros programas.
