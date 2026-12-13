export interface FromState { from?: string }

/** Destino pedido antes do login. Só vem do estado interno do roteador, nunca da URL. */
export const fromState = (state: unknown): string | undefined => (state as FromState | null)?.from
