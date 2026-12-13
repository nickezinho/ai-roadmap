import type { PyodideAPI } from 'pyodide'
import { MAX_OUTPUT, type WorkerRequest, type WorkerResponse } from './protocol'
import runnerSource from './runner.py?raw'
import type { PythonError } from './types'

type Emit = (response: WorkerResponse) => void
type Execution = Exclude<WorkerRequest, { type: 'load' }>

const FLUSH_MS = 50

/**
 * Envia a saída aos poucos, para que ela exista mesmo se o código for interrompido. As primeiras
 * escritas saem na hora; depois são agrupadas, para um laço com print não inundar a página.
 */
function createOutput(emit: Emit) {
  let total = 0
  let writes = 0
  let sentAt = 0
  let pending: { stream: 'stdout' | 'stderr'; text: string } | null = null
  const flush = () => {
    if (pending) emit({ type: 'output', ...pending })
    pending = null
    sentAt = performance.now()
  }
  return {
    flush,
    /** Novo teste, novo limite. */
    restart: () => {
      flush()
      total = 0
      writes = 0
    },
    write: (stream: 'stdout' | 'stderr', text: string) => {
      if (total >= MAX_OUTPUT) return
      const kept = text.slice(0, MAX_OUTPUT - total)
      total += kept.length
      writes += 1
      if (pending && pending.stream !== stream) flush()
      pending = { stream, text: (pending?.text ?? '') + kept }
      const full = total >= MAX_OUTPUT
      if (full || writes <= 100 || performance.now() - sentAt > FLUSH_MS) flush()
      if (full) emit({ type: 'truncated' })
    },
  }
}

/** Executa uma vez. Usada pelo worker e pelos testes em Node, para os dois rodarem o mesmo código. */
export function execute(pyodide: PyodideAPI, request: Execution, emit: Emit): void {
  const namespace = pyodide.globals.get('dict')()
  pyodide.runPython(runnerSource, { globals: namespace, filename: 'runner.py' })
  const output = createOutput(emit)
  let result: string
  if (request.type === 'run') {
    result = namespace.get('executar')(request.code, output.write)
  } else {
    const tests = pyodide.toPy(request.tests.map(({ args, expected, tolerance }) => JSON.stringify({ args, expected, tolerance })))
    result = namespace.get('desafio')(
      request.code,
      request.entrypoint,
      tests,
      output.write,
      (index: number, call: string, expected: string) => {
        output.restart()
        emit({ type: 'test_started', index, call, expected })
      },
      (index: number, json: string) => {
        output.flush()
        emit({ type: 'test_finished', index, ...(JSON.parse(json) as { status: 'passed' | 'failed' | 'error'; got: string | null; error: PythonError | null }) })
      },
    )
  }
  output.flush()
  emit({ type: 'finished', error: JSON.parse(result) as PythonError | null })
}
