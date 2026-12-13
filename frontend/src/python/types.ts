/** `failed`: o Python não carregou. Um novo `load`, `run` ou `runChallenge` tenta outra vez. */
export type PythonState = 'idle' | 'loading' | 'ready' | 'running' | 'failed'

export interface PythonError {
  /** Nome da exceção, como `ZeroDivisionError`. */
  type: string
  message: string
  /** Só com linhas do código do aluno, em `codigo.py`. */
  traceback: string
  /** Linha do código do aluno, a partir de 1. */
  line: number | null
}

export interface PythonOutput {
  stdout: string
  stderr: string
  /** Passou de `MAX_OUTPUT` caracteres e o resto foi descartado. */
  truncated: boolean
}

/**
 * `completed`: terminou. `error`: o código tem erro (em desafio, só erro de sintaxe; os demais ficam
 * em cada teste). `crashed`: o interpretador caiu. `unavailable`: o Python ou um pacote não carregou.
 */
export type RunStatus = 'completed' | 'error' | 'timeout' | 'cancelled' | 'crashed' | 'unavailable'

export interface RunResult {
  status: RunStatus
  output: PythonOutput
  error: PythonError | null
}

/** Subconjunto de um desafio da API (CONTRACTS.md, "challenges.yaml"). */
export interface ChallengeSpec {
  entrypoint: string
  packages: readonly string[]
  tests: readonly ChallengeTest[]
}

export interface ChallengeTest {
  name: string
  args: readonly unknown[]
  expected: unknown
  tolerance: number | null
  hidden: boolean
}

export type TestStatus = 'passed' | 'failed' | 'error' | 'timeout' | 'not_run'

export interface TestResult {
  name: string
  hidden: boolean
  status: TestStatus
  passed: boolean
  /** Só em teste visível; em teste `hidden` ficam nulos, para a interface não mostrar sem querer. */
  details: {
    /** Chamada feita, como `soma([1, 2], 3)`. */
    call: string
    expected: string
    /** Valor depois da conversão da seção 2.9. Nulo se a função não chegou a devolver. */
    got: string | null
    error: PythonError | null
    output: PythonOutput
  } | null
}

export interface ChallengeResult extends RunResult {
  /** Na ordem do desafio e sempre completa. `name` e `passed` são o que `POST .../attempts` recebe. */
  tests: TestResult[]
  passed: boolean
}

export interface RunOptions {
  /** Conta só a execução, não o carregamento. */
  timeoutMs?: number
  packages?: readonly string[]
}
