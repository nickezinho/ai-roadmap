/** Rascunhos no dispositivo, para não perder texto se a sessão cair. Apagados ao sair da conta. */
const PREFIX = 'aiforge.draft.'

export function readDraft<T>(key: string): T | null {
  try {
    const raw = sessionStorage.getItem(PREFIX + key)
    return raw === null ? null : (JSON.parse(raw) as T)
  } catch {
    return null
  }
}

export function writeDraft(key: string, value: unknown): void {
  try {
    if (value === null) sessionStorage.removeItem(PREFIX + key)
    else sessionStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Armazenamento cheio ou bloqueado: o rascunho segue só na memória.
  }
}

export function clearDrafts(): void {
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith(PREFIX)).forEach((k) => sessionStorage.removeItem(k))
  } catch {
    // Sem armazenamento, não há o que apagar.
  }
}
