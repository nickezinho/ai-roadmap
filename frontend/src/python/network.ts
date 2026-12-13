/**
 * Fecha a rede do worker antes de rodar o código do aluno.
 *
 * O QUE GARANTE: depois desta chamada, os caminhos usuais de rede e de armazenamento da origem não
 * existem mais no worker, nem pela cadeia de protótipos: `fetch`, `XMLHttpRequest`, `WebSocket`,
 * `EventSource`, `WebTransport`, `importScripts`, `FontFace`, `caches`, `indexedDB` e
 * `BroadcastChannel`. `Worker` e `SharedWorker` também saem, porque um worker filho nasceria com uma
 * cópia nova de `fetch`. Isso cobre `js.fetch`, `pyodide.http` e o que for montado com
 * `pyodide.code.run_js`. A página, o DOM e `localStorage` nunca existem em um worker, e o cookie da
 * sessão é HttpOnly: nenhum código JavaScript consegue lê-lo.
 *
 * O QUE NÃO GARANTE: isto não é uma caixa de areia. O worker tem a mesma origem do app e Python
 * alcança JavaScript. `import()` é sintaxe, não uma função que se possa remover: ainda faz GET,
 * inclusive com o cookie, e pode levar dados na URL, embora não leia respostas que não sejam módulos
 * JavaScript. Quem colar código malicioso de terceiros corre esse risco. O código também pode forjar
 * mensagens de resultado; por isso o contrato trata desafio como `browser_verified`. Um bloqueio de
 * verdade exige cabeçalho `Content-Security-Policy` na resposta do script do worker ou outra origem.
 * E nada disto substitui as regras do servidor: GET não pode alterar estado.
 */
const BLOCKED = [
  'fetch', 'XMLHttpRequest', 'WebSocket', 'WebSocketStream', 'EventSource', 'WebTransport', 'importScripts',
  'Worker', 'SharedWorker', 'FontFace', 'fonts', 'caches', 'CacheStorage', 'indexedDB', 'IDBFactory', 'BroadcastChannel',
  'RTCPeerConnection',
]

export function blockNetwork(scope: object): void {
  for (const name of BLOCKED) {
    // O protótipo também: senão `Object.getPrototypeOf(self).fetch` devolveria o original.
    for (let target: object | null = scope; target && target !== Object.prototype; target = Object.getPrototypeOf(target) as object | null) {
      if (target !== scope && !Object.hasOwn(target, name)) continue
      Object.defineProperty(target, name, { value: undefined, writable: false, configurable: false })
    }
  }
  // Acessível pelo navigator, e não pelo escopo global.
  const navigatorObject = (scope as { navigator?: object }).navigator
  for (let target: object | null = navigatorObject ?? null; target && target !== Object.prototype; target = Object.getPrototypeOf(target) as object | null) {
    for (const name of ['serviceWorker', 'storage', 'sendBeacon']) {
      if (Object.hasOwn(target, name)) Object.defineProperty(target, name, { value: undefined, writable: false, configurable: false })
    }
  }
}
