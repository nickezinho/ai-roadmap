---
slug: modulos-pacotes-ambientes
title: "Módulos, pacotes e ambientes: código que roda em outra máquina"
order: 12
objective: Organizar código em módulos e pacotes, isolar dependências em um ambiente virtual e descrever o projeto para que outra pessoa o reproduza.
estimated_minutes: 60
required: true
skills: [ferramentas-de-desenvolvimento]
labs: []
challenges: [ordem-de-instalacao, versao-compativel]
resources:
  - slug: python-tutorial-modulos
    sections: "Mais sobre módulos, Executando módulos como scripts, O caminho de busca dos módulos e Pacotes"
    why: "Explica em português como o import encontra o seu arquivo."
  - slug: python-tutorial-venv
    sections: "Criando ambientes virtuais e Gerenciando pacotes com o pip"
    why: "Roteiro curto para criar, ativar e preencher um ambiente."
  - slug: pypa-empacotar-projetos
    sections: "A simple project, Creating the package files, Choosing a build backend e Configuring metadata"
    why: "Modelo oficial de pyproject.toml. Pare antes da parte de publicação."
---

## Intuição

"Na minha máquina funciona." A frase é famosa porque é quase sempre verdadeira, e inútil. O programa depende
de coisas que você instalou meses atrás e esqueceu.

Pense em uma mudança de casa. Se tudo está em uma pilha no meio da sala, ninguém acha nada. Você separa em
caixas com etiqueta: "cozinha", "livros". Cada caixa é um **módulo**, e um conjunto organizado de caixas é um
**pacote**. Quem precisa de uma panela abre a caixa da cozinha e não a dos livros.

Agora a outra metade. Duas receitas pedem o mesmo ingrediente em versões diferentes: uma quer fermento
fresco, a outra, seco. Em uma despensa única, atender a uma estraga a outra. A solução é dar a cada receita a
**sua** despensa. Esse é o ambiente virtual: uma pasta com os pacotes de um projeto e de mais ninguém.

Falta só a lista de compras. Se ela diz exatamente o que havia na despensa, outra pessoa monta uma igual. Em
IA isso tem peso extra: a mesma semente com outra versão de biblioteca pode dar outro resultado, e um
experimento que ninguém repete não convence ninguém.

## Explicação técnica

### Módulo

Todo arquivo `.py` é um módulo. `import metricas` procura `metricas.py`, **executa o arquivo uma vez** e
guarda o resultado. Os próximos imports reaproveitam o que já foi carregado. A busca segue a lista
`sys.path`: primeiro a pasta do programa, depois a biblioteca padrão e os pacotes instalados.

### O guarda de execução

Como importar executa, o código solto no arquivo roda também quando alguém só queria uma função. O nome
especial `__name__` vale `"__main__"` quando o arquivo é executado diretamente e o nome do módulo quando é
importado:

```python
from pathlib import Path
import subprocess, sys

Path("metricas.py").write_text('''
def acuracia(certos, total):
    return certos / total

if __name__ == "__main__":
    print("rodando direto:", acuracia(9, 10))
''', encoding="utf-8")

def rodar(*argumentos):
    print(subprocess.run([sys.executable, *argumentos], capture_output=True, text=True).stdout.strip())

rodar("metricas.py")
rodar("-c", "import sys; sys.path.insert(0, '.'); import metricas; print(metricas.acuracia(1, 4))")
```

```text
rodando direto: 0.9
0.25
```

No segundo caso, a linha do guarda não imprimiu nada.

### Pacote

Uma pasta com módulos é um pacote. O arquivo `__init__.py` roda quando o pacote é importado e costuma expor a
parte pública. Uma estrutura que funciona bem:

```text
meu-projeto/
├── pyproject.toml
├── README.md
├── src/
│   └── limpeza/
│       ├── __init__.py
│       ├── leitura.py
│       └── etapas.py
└── tests/
    └── test_etapas.py
```

A pasta `src` evita um engano sutil: sem ela, os testes podem importar os arquivos soltos, e não o pacote
instalado, escondendo falhas de empacotamento.

### Ambiente virtual

Estes comandos são para o seu terminal, na pasta do projeto:

```bash
python -m venv .venv
source .venv/bin/activate        # no Windows: .venv\Scripts\activate
python -m pip install -e .
python -m pip freeze > requirements.lock
```

O primeiro cria a pasta `.venv`. O segundo faz `python` apontar para ela nesta janela. O terceiro instala o
seu projeto em modo editável: mudanças no código valem sem reinstalar. O último anota as versões exatas. Usar
`python -m pip`, em vez de só `pip`, garante que a instalação vá para o Python que você está usando.

### Descrever o projeto

O `pyproject.toml` declara nome, versão e dependências **diretas**, com faixas:

```toml
[project]
name = "limpeza"
version = "0.1.0"
requires-python = ">=3.11"
dependencies = ["numpy>=2.0,<3"]

[build-system]
requires = ["setuptools>=77"]
build-backend = "setuptools.build_meta"
```

Há dois papéis distintos. A **faixa** diz com o que seu código deve funcionar. O **arquivo de travamento**
diz com o que ele de fato rodou, incluindo as dependências das dependências. A biblioteca publica a faixa; a
aplicação e o experimento guardam também o travamento.

Muitos projetos seguem o versionamento semântico, `maior.menor.correção`: muda o primeiro número quando algo
se quebra para quem usa, o segundo quando há novidade compatível, o terceiro em correções. É uma promessa
humana, não uma garantia.

::check{question="modulos-guarda-main"}

## Exemplos práticos

Monte um pacote de verdade em uma pasta temporária e use-o:

```python
raiz = Path("src/limpeza")
raiz.mkdir(parents=True, exist_ok=True)
(raiz / "etapas.py").write_text(
    "def sem_vazios(itens):\n    return [i for i in itens if i]\n", encoding="utf-8")
(raiz / "__init__.py").write_text(
    "from .etapas import sem_vazios\n\n__all__ = ['sem_vazios']\n", encoding="utf-8")

rodar("-c", "import sys; sys.path.insert(0, 'src'); "
            "import limpeza; print(limpeza.sem_vazios(['a', '', 'b']), limpeza.__name__)")
```

```text
['a', 'b'] limpeza
```

O ponto em `from .etapas` significa "deste mesmo pacote". Quem usa escreve `limpeza.sem_vazios` e não
precisa saber em que arquivo a função mora. Você pode reorganizar por dentro sem quebrar ninguém.

O `sys.path.insert` aparece aqui só para a demonstração caber em um bloco. No seu projeto, a instalação
editável resolve isso.

Para conferir em que ambiente você está, pergunte ao próprio Python. O resultado depende da sua máquina, então não há
saída esperada. Dentro de um ambiente virtual, `sys.prefix` aponta para a pasta dele:

```python
from importlib import metadata

print("ambiente virtual ativo:", sys.prefix != sys.base_prefix)
print("Python em uso:", sys.executable)
for pacote in ["numpy", "pacote-que-nao-existe"]:
    try:
        print(pacote, metadata.version(pacote))
    except metadata.PackageNotFoundError:
        print(pacote, "não está instalado aqui")
```

**Pratique no seu computador.** Crie uma pasta, monte a estrutura acima, crie e ative o ambiente, instale em
modo editável. Depois faça o teste que importa: copie o projeto, **sem** a pasta `.venv`, para outro lugar, e
siga apenas o seu README para recriar tudo. Cada passo que você precisou lembrar de cabeça é uma linha que
falta no README.

## Erros comuns

- **Dar ao arquivo o nome de uma biblioteca.** Um `random.py` na sua pasta é encontrado antes do original, e
  `import random` carrega o seu. O mesmo vale para `numpy.py` e `json.py`.
- **Importação circular.** `a` importa `b`, que importa `a`, e um deles é visto pela metade. Mova a parte comum
  para um terceiro módulo.
- **Instalar tudo no Python do sistema.** Projetos brigam por versões, e o sistema operacional pode depender
  daquele Python.
- **Guardar a pasta `.venv` no Git.** Ela é grande, contém caminhos da sua máquina e se recria com um
  comando. Versione a lista, não a despensa.
- **`from modulo import *`.** Não se sabe de onde veio cada nome, e um pode cobrir outro.
- **Dependência sem limite nenhum.** Hoje funciona, e daqui a um ano uma versão nova quebra o projeto.

## Resumo

Cada arquivo é um módulo, e importar o executa uma vez. O guarda `if __name__ == "__main__"` separa o uso como
programa do uso como biblioteca. Pacotes agrupam módulos e expõem uma fachada. Um ambiente virtual dá a cada
projeto sua própria despensa, o `pyproject.toml` declara as faixas aceitas e o arquivo de travamento registra
o que foi usado. A prova final é alguém recriar tudo seguindo só o README.

Você acabou de usar o terminal para isso. Vale conhecê-lo melhor, porque servidores de IA raramente têm outra
interface.
