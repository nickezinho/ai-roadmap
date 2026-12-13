import { ApiError } from './client'

export const isCode = (error: unknown, code: string): boolean => error instanceof ApiError && error.code === code

/** Frase para o aluno: o que houve e o que fazer. A mensagem da API só é usada em erro de validação e conflito. */
export function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return 'Algo não funcionou como esperado. Tente de novo.'
  switch (error.code) {
    case 'network': return 'Sem conexão com o servidor. Verifique se ele está em execução e tente de novo.'
    case 'unauthenticated': return 'Sua sessão terminou. Entre para continuar.'
    case 'forbidden': return 'Você não tem acesso a este conteúdo.'
    case 'not_found': return 'Não encontramos este conteúdo.'
    case 'prerequisites_not_met': return 'O progresso só conta depois de concluir os pré-requisitos do módulo.'
    case 'rate_limited':
      return error.retryAfter
        ? `Muitas tentativas. Aguarde ${error.retryAfter < 60 ? `${error.retryAfter} s` : `${Math.ceil(error.retryAfter / 60)} min`} e tente de novo.`
        : 'Muitas tentativas. Aguarde um pouco e tente de novo.'
    case 'validation_error': return 'Há campos para corrigir.'
    case 'conflict': return error.message !== 'conflict' ? error.message : 'Os dados mudaram em outro lugar. Recarregue a página.'
    default: return 'O servidor respondeu de um jeito inesperado. Tente de novo.'
  }
}
