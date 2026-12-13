import type { WorkerRequest, WorkerResponse } from './protocol'
import type { ChallengeResult, ChallengeSpec, ChallengeTest, PythonOutput, PythonState, RunOptions, RunResult, RunStatus, TestResult } from './types'

export const DEFAULT_TIMEOUT_MS = 10_000

/** O que o motor usa de um `Worker`, para os testes poderem trocá-lo. */
export interface WorkerLike {
  postMessage: (request: WorkerRequest) => void
  terminate: () => void
  onmessage: ((event: MessageEvent<WorkerResponse>) => void) | null
  onerror: ((event: ErrorEvent) => void) | null
}

const createWorker = (): WorkerLike => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'python' })

const emptyOutput = (): PythonOutput => ({ stdout: '', stderr: '', truncated: false })

interface Loaded { worker: WorkerLike; packages: ReadonlySet<string>; ready: Promise<boolean>; settle: (ok: boolean) => void }
interface Execution { finish: (status: RunStatus, error?: RunResult['error']) => void; receive: (response: WorkerResponse) => void }

/**
 * Roda Python em um worker, uma execução por vez.
 *
 * Cada worker serve a uma execução só. Um espaço de nomes novo não bastaria: o código pode alterar
 * módulos, `builtins` e arquivos, e isso vazaria para a próxima tentativa. Ao terminar, o worker é
 * descartado e o seguinte começa a carregar em segundo plano.
 */
export class PythonEngine {
  private state: PythonState = 'idle'
  private loadError: string | null = null
  private loaded: Loaded | null = null
  private execution: Execution | null = null
  private packages: ReadonlySet<string> = new Set()
  private readonly listeners = new Set<() => void>()
  private readonly spawn: () => WorkerLike

  constructor(spawn: () => WorkerLike = createWorker) {
    this.spawn = spawn
  }

  readonly getState = (): PythonState => this.state

  /** Motivo técnico do estado `failed`. Para diagnóstico; a tela usa texto próprio. */
  readonly getLoadError = (): string | null => this.loadError

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  /** Adianta o carregamento. Opcional: `run` e `runChallenge` carregam se for preciso. */
  load(packages: readonly string[] = []): Promise<boolean> {
    if (this.execution && this.state === 'running') return Promise.resolve(true)
    return this.prepare(packages).ready
  }

  async run(code: string, { timeoutMs = DEFAULT_TIMEOUT_MS, packages = [] }: RunOptions = {}): Promise<RunResult> {
    const output = emptyOutput()
    const outcome = await this.start({ type: 'run', code }, packages, timeoutMs, (response) => collect(output, response))
    return { ...outcome, output }
  }

  async runChallenge(code: string, { entrypoint, tests, packages }: ChallengeSpec, { timeoutMs = DEFAULT_TIMEOUT_MS }: Pick<RunOptions, 'timeoutMs'> = {}): Promise<ChallengeResult> {
    const results = tests.map(pendingResult)
    let current: number | null = null
    const outcome = await this.start({ type: 'challenge', code, entrypoint, tests }, packages, timeoutMs, (response) => {
      if (response.type === 'test_started') {
        current = response.index
        const result = results[response.index]
        if (result && !result.hidden) result.details = { call: response.call, expected: response.expected, got: null, error: null, output: emptyOutput() }
      } else if (response.type === 'test_finished') {
        const result = results[response.index]
        current = null
        if (!result) return
        result.status = response.status
        result.passed = response.status === 'passed'
        if (result.details) Object.assign(result.details, { got: response.got, error: response.error })
      } else if (current !== null) {
        const output = results[current]?.details?.output
        if (output) collect(output, response)
      }
    })
    const interrupted = current === null ? undefined : results[current]
    if (interrupted && outcome.status === 'timeout') interrupted.status = 'timeout'
    return {
      ...outcome,
      // A saída fica em cada teste. Esta existe só para manter o formato de `RunResult`.
      output: emptyOutput(),
      tests: results,
      passed: outcome.status === 'completed' && results.length > 0 && results.every((result) => result.passed),
    }
  }

  /** Interrompe a execução na hora, mesmo em laço infinito. Sem execução, não faz nada. */
  readonly cancel = (): void => {
    this.execution?.finish('cancelled')
  }

  /** Encerra tudo. O motor continua utilizável: a próxima chamada recarrega. */
  dispose(): void {
    const { execution } = this
    this.discard()
    this.setState('idle')
    execution?.finish('cancelled')
  }

  private setState(state: PythonState): void {
    if (state === this.state) return
    this.state = state
    this.listeners.forEach((listener) => listener())
  }

  private discard(): void {
    const { loaded } = this
    this.loaded = null
    if (!loaded) return
    loaded.worker.onmessage = null
    loaded.worker.onerror = null
    loaded.worker.terminate()
    loaded.settle(false)
  }

  private prepare(requested: readonly string[]): Loaded {
    const { loaded } = this
    if (loaded && requested.every((name) => loaded.packages.has(name))) return loaded
    // A rede do worker já foi fechada, então pacote novo pede worker novo.
    this.discard()
    this.packages = new Set([...this.packages, ...requested])
    this.loadError = null

    let settle: (ok: boolean) => void = () => undefined
    const ready = new Promise<boolean>((resolve) => { settle = resolve })
    const fail = (message: string) => {
      if (this.loaded !== next) return
      this.loadError = message
      // Sem isto, um pacote que não carrega impediria as execuções que não precisam dele.
      this.packages = new Set()
      this.discard()
      this.setState('failed')
    }
    const next: Loaded = { worker: this.spawn(), packages: this.packages, ready, settle }
    this.loaded = next
    this.setState('loading')
    next.worker.onerror = (event) => {
      if (this.state === 'running') this.execution?.finish('crashed')
      else fail(event.message || 'O worker do Python não iniciou.')
    }
    next.worker.onmessage = ({ data }) => {
      if (data.type === 'ready') {
        if (this.state === 'loading') this.setState('ready')
        settle(true)
      } else if (data.type === 'load_failed') fail(data.message)
      else this.execution?.receive(data)
    }
    next.worker.postMessage({ type: 'load', packages: [...next.packages] })
    return next
  }

  private start(request: WorkerRequest, packages: readonly string[], timeoutMs: number, receive: (response: WorkerResponse) => void): Promise<Pick<RunResult, 'status' | 'error'>> {
    if (this.execution) return Promise.reject(new Error('Já existe uma execução em andamento.'))
    return new Promise((resolve) => {
      let timer: ReturnType<typeof setTimeout> | undefined
      const execution: Execution = {
        receive: (response) => {
          if (response.type === 'finished') execution.finish(response.error ? 'error' : 'completed', response.error)
          else if (response.type === 'crashed') execution.finish('crashed')
          else receive(response)
        },
        finish: (status, error = null) => {
          if (this.execution !== execution) return
          const wasRunning = this.state === 'running'
          this.execution = null
          clearTimeout(timer)
          if (wasRunning) {
            this.discard()
            this.prepare([])
          }
          resolve({ status, error })
        },
      }
      this.execution = execution
      const loaded = this.prepare(packages)
      void loaded.ready.then((ok) => {
        // Cancelada durante o carregamento: o worker continua carregando para a próxima.
        if (this.execution !== execution) return
        if (!ok) {
          execution.finish('unavailable')
          return
        }
        this.setState('running')
        timer = setTimeout(() => execution.finish('timeout'), timeoutMs)
        loaded.worker.postMessage(request)
      })
    })
  }
}

function collect(output: PythonOutput, response: WorkerResponse): void {
  if (response.type === 'output') output[response.stream] += response.text
  else if (response.type === 'truncated') output.truncated = true
}

const pendingResult = ({ name, hidden }: ChallengeTest): TestResult => ({ name, hidden, status: 'not_run', passed: false, details: null })
