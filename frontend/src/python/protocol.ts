import type { ChallengeTest, PythonError, TestStatus } from './types'

export type WorkerRequest =
  | { type: 'load'; packages: readonly string[] }
  | { type: 'run'; code: string }
  | { type: 'challenge'; code: string; entrypoint: string; tests: readonly ChallengeTest[] }

export type WorkerResponse =
  | { type: 'ready' }
  | { type: 'load_failed'; message: string }
  | { type: 'output'; stream: 'stdout' | 'stderr'; text: string }
  | { type: 'truncated' }
  | { type: 'test_started'; index: number; call: string; expected: string }
  | { type: 'test_finished'; index: number; status: TestStatus; got: string | null; error: PythonError | null }
  | { type: 'finished'; error: PythonError | null }
  | { type: 'crashed'; message: string }

/** Em desafio, vale para cada teste. */
export const MAX_OUTPUT = 20_000
