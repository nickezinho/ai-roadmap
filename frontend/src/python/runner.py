"""Executa o código do aluno dentro do Pyodide. Só usa a biblioteca padrão.

O motor carrega este arquivo uma vez por worker, e cada worker serve a uma única execução.
A comparação segue CONTRACTS.md, seção 2.9.
"""

import io
import json
import linecache
import math
import sys
import traceback

ARQUIVO = "codigo.py"
LIMITE_REPR = 2_000
LIMITE_ERRO = 8_000


# ---------------------------------------------------------------- comparação


def normalizar(valor):
    """Tuplas viram listas; arrays e escalares NumPy viram listas e números."""
    if type(valor).__module__.split(".")[0] == "numpy" and hasattr(valor, "tolist"):
        valor = valor.tolist()
    if isinstance(valor, (list, tuple)):
        return [normalizar(item) for item in valor]
    if isinstance(valor, dict):
        return {chave: normalizar(item) for chave, item in valor.items()}
    return valor


def iguais(a, b, tolerancia):
    """Compara dois valores já normalizados."""
    if isinstance(a, bool) or isinstance(b, bool):
        return type(a) is type(b) and a == b
    if isinstance(a, (int, float)) and isinstance(b, (int, float)):
        if not (math.isfinite(a) and math.isfinite(b)):
            return False
        return a == b if tolerancia is None else abs(a - b) <= tolerancia
    if isinstance(a, list) and isinstance(b, list):
        return len(a) == len(b) and all(iguais(x, y, tolerancia) for x, y in zip(a, b))
    if isinstance(a, dict) and isinstance(b, dict):
        return a.keys() == b.keys() and all(iguais(a[k], b[k], tolerancia) for k in a)
    return type(a) is type(b) and a == b


# ---------------------------------------------------------------- saída e erros


class Saida(io.TextIOBase):
    """Entrega o texto ao worker, que aplica o limite de tamanho."""

    encoding = "utf-8"

    def __init__(self, canal, emitir):
        self._canal = canal
        self._emitir = emitir

    def writable(self):
        return True

    def write(self, texto):
        if not isinstance(texto, str):
            raise TypeError(f"write() espera str, e não {type(texto).__name__}")
        # Surrogates soltos não viram texto JavaScript válido.
        if texto:
            self._emitir(self._canal, texto.encode("utf-8", "replace").decode("utf-8"))
        return len(texto)


def capturar(emitir):
    sys.stdout = Saida("stdout", emitir)
    sys.stderr = Saida("stderr", emitir)
    # input() falha na hora com EOFError, em vez de esperar um teclado que não existe.
    sys.stdin = io.StringIO()


def cortar(texto, limite):
    return texto if len(texto) <= limite else texto[:limite] + "… (cortado)"


def mostrar(valor):
    try:
        return cortar(repr(valor), LIMITE_REPR)
    except Exception as erro:
        return f"<{type(valor).__name__}: repr falhou com {type(erro).__name__}>"


def _so_do_aluno(relato, vistos):
    """Remove do relato, e das causas dele, os quadros que não são do aluno."""
    if relato is None or id(relato) in vistos:
        return
    vistos.add(id(relato))
    relato.stack[:] = [quadro for quadro in relato.stack if quadro.filename == ARQUIVO]
    _so_do_aluno(relato.__cause__, vistos)
    _so_do_aluno(relato.__context__, vistos)
    for interno in relato.exceptions or ():
        _so_do_aluno(interno, vistos)


def descrever(erro):
    relato = traceback.TracebackException.from_exception(erro)
    _so_do_aluno(relato, set())
    linha = relato.stack[-1].lineno if relato.stack else None
    if isinstance(erro, SyntaxError) and erro.filename == ARQUIVO:
        linha = erro.lineno
    resumo = "".join(relato.format_exception_only()).strip()
    nome = type(erro).__name__
    if isinstance(erro, SyntaxError):
        mensagem = erro.msg or nome
    else:
        try:
            mensagem = str(erro)
        except Exception:
            mensagem = resumo
    return {
        "type": nome,
        "message": cortar(mensagem, LIMITE_REPR),
        "traceback": cortar("".join(relato.format()).rstrip(), LIMITE_ERRO),
        "line": linha,
    }


def compilar(codigo):
    # Sem arquivo em disco: o traceback busca aqui o texto das linhas.
    linecache.cache[ARQUIVO] = (len(codigo), None, codigo.splitlines(True), ARQUIVO)
    return compile(codigo, ARQUIVO, "exec", dont_inherit=True)


# ---------------------------------------------------------------- execução


def executar(codigo, emitir):
    """Roda um programa solto. Devolve JSON com o erro, ou null."""
    capturar(emitir)
    try:
        exec(compilar(codigo), {"__name__": "__main__", "__builtins__": __builtins__})
    except SystemExit as saida:
        # sys.exit() e sys.exit(0) são um fim normal.
        return json.dumps(None if saida.code in (None, 0) else descrever(saida))
    except BaseException as erro:
        return json.dumps(descrever(erro))
    return json.dumps(None)


def _testar(programa, entrada, teste):
    resultado = {"status": "failed", "got": None, "error": None}
    try:
        # Espaço de nomes novo por teste, como no validador do currículo.
        espaco = {"__name__": "desafio", "__builtins__": __builtins__}
        exec(programa, espaco)
        if not callable(espaco.get(entrada)):
            resultado["status"] = "error"
            mensagem = f"Seu código não define a função {entrada}."
            resultado["error"] = {
                "type": "NameError", "message": mensagem, "traceback": mensagem, "line": None,
            }
            return resultado
        obtido = normalizar(espaco[entrada](*teste["args"]))
        resultado["got"] = mostrar(obtido)
        if iguais(obtido, teste["expected"], teste["tolerance"]):
            resultado["status"] = "passed"
    except BaseException as erro:
        resultado["status"] = "error"
        resultado["error"] = descrever(erro)
    return resultado


def desafio(codigo, entrada, testes, emitir, iniciar, terminar):
    """Roda os testes em ordem, avisando a cada um. Devolve JSON com o erro de compilação, ou null."""
    capturar(emitir)
    try:
        programa = compilar(codigo)
    except BaseException as erro:
        return json.dumps(descrever(erro))
    for indice, texto in enumerate(testes):
        # Cada teste sai do próprio JSON: argumentos e esperado são sempre cópias novas.
        teste = json.loads(texto)
        chamada = f"{entrada}({', '.join(mostrar(arg) for arg in teste['args'])})"
        iniciar(indice, cortar(chamada, LIMITE_REPR), mostrar(teste["expected"]))
        terminar(indice, json.dumps(_testar(programa, entrada, teste)))
    return json.dumps(None)
