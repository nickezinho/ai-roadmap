import { useEffect, useState, useSyncExternalStore } from 'react'
import { PythonEngine } from './engine'

/**
 * Motor de Python preso ao componente. Nada é baixado até `load`, `run` ou `runChallenge`, e sair da
 * tela encerra o worker.
 */
export function usePython() {
  const [engine] = useState(() => new PythonEngine())
  const state = useSyncExternalStore(engine.subscribe, engine.getState)
  useEffect(() => () => engine.dispose(), [engine])
  return { state, engine }
}
