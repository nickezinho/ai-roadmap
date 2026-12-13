import { loadPyodide, type PyodideAPI } from 'pyodide'
import moduleUrl from 'pyodide/pyodide.asm.mjs?url'
import wasmUrl from 'pyodide/pyodide.asm.wasm?url'
import lock from 'pyodide/pyodide-lock.json?raw'
import stdlibUrl from 'pyodide/python_stdlib.zip?url'
import { blockNetwork } from './network'
import type { WorkerRequest, WorkerResponse } from './protocol'
import { execute } from './session'

/** Pasta das rodas em `public/`. Nada vem de CDN. */
const PACKAGES_URL = '/pyodide-packages/'

// Guardados antes do código do aluno, que poderia trocá-los.
const post = self.postMessage.bind(self) as (response: WorkerResponse) => void
const absolute = (url: string) => new URL(url, self.location.href).href

let pyodide: PyodideAPI | null = null

async function load(packages: readonly string[]): Promise<PyodideAPI> {
  const originalFetch = self.fetch.bind(self)
  // O Pyodide pede o .wasm pelo nome fixo; o build publica com hash no nome.
  self.fetch = (input, init) => {
    const url = input instanceof Request ? input.url : String(input)
    return originalFetch(url.endsWith('/pyodide.asm.wasm') ? absolute(wasmUrl) : input, init)
  }
  try {
    const module = (await import(/* @vite-ignore */ absolute(moduleUrl))) as { default: never }
    const instance = await loadPyodide({
      indexURL: absolute('/'),
      createPyodideModule: module.default,
      stdLibURL: absolute(stdlibUrl),
      lockFileContents: lock,
      packageBaseUrl: absolute(PACKAGES_URL),
      stdout: () => undefined,
      stderr: () => undefined,
    })
    if (packages.length > 0) {
      const problems: string[] = []
      await instance.loadPackage([...packages], { messageCallback: () => undefined, errorCallback: (message) => problems.push(message) })
      const missing = packages.filter((name) => !(name in instance.loadedPackages))
      if (missing.length > 0 || problems.length > 0) throw new Error(`Pacotes que não carregaram: ${(missing.length > 0 ? missing : packages).join(', ')}. ${problems.join(' ')}`.trim())
    }
    return instance
  } finally {
    self.fetch = originalFetch
  }
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const request = event.data
  if (request.type === 'load') {
    try {
      pyodide = await load(request.packages)
      blockNetwork(self)
      post({ type: 'ready' })
    } catch (error) {
      post({ type: 'load_failed', message: error instanceof Error ? error.message : String(error) })
    }
    return
  }
  try {
    if (!pyodide) throw new Error('O Python ainda não carregou.')
    execute(pyodide, request, post)
  } catch (error) {
    // O Python captura as exceções do aluno. Chegar aqui é queda do interpretador, como falta de memória.
    post({ type: 'crashed', message: error instanceof Error ? error.message : String(error) })
  }
}
