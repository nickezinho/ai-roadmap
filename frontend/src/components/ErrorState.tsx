import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { errorMessage, isCode } from '@/api/errors'
import { Button } from './ui/button'

interface ErrorStateProps {
  title: string
  error: unknown
  onRetry: () => void
  retrying?: boolean
  children?: ReactNode
}

/** Erro de carga: ocupa só a região afetada. */
export function ErrorState({ title, error, onRetry, retrying, children }: ErrorStateProps) {
  return (
    <div role="alert" className="max-w-lg py-12">
      <h2 className="text-base font-semibold">{title}</h2>
      <p className="mt-2 text-muted-foreground">{errorMessage(error)}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={onRetry} busy={retrying}>{retrying ? 'Tentando' : 'Tentar de novo'}</Button>
        {children}
      </div>
    </div>
  )
}

export function NotFound({ title = 'Não encontramos esta página', children }: { title?: string; children?: ReactNode }) {
  return (
    <div className="max-w-lg py-12">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-muted-foreground">{children ?? 'O endereço pode ter mudado ou estar incompleto.'}</p>
      <Button asChild className="mt-4"><Link to="/roadmap">Ir para o Roadmap</Link></Button>
    </div>
  )
}

/** Região inteira de uma tela que não carregou, com 404 tratado à parte. */
export function PageError({ missing, ...props }: ErrorStateProps & { missing?: string }) {
  return isCode(props.error, 'not_found') ? <NotFound title={missing} /> : <ErrorState {...props} />
}
