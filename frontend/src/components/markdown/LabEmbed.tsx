import { Component, lazy, Suspense, useState, type ReactNode } from 'react'
import { getLab, type LabDefinition } from '@/labs/registry'
import { Button } from '@/components/ui/button'

const Frame = ({ children, minHeight }: { children: ReactNode; minHeight?: number }) => (
  <div className="my-8 border-y border-input py-4 text-sm" style={{ minHeight }}>{children}</div>
)

class Boundary extends Component<{ onRetry: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div role="alert">
        <p className="font-semibold">O laboratório não abriu neste navegador</p>
        <p className="mt-1 text-muted-foreground">O restante da aula continua disponível.</p>
        <Button className="mt-3" onClick={this.props.onRetry}>Tentar de novo</Button>
      </div>
    )
  }
}

function LoadedLab({ lab }: { lab: LabDefinition }) {
  const [LazyLab] = useState(() => lazy(lab.load))
  return (
    <Suspense fallback={<p role="status" className="text-muted-foreground" style={{ minHeight: lab.minHeight }}>Carregando laboratório</p>}>
      <LazyLab />
    </Suspense>
  )
}

export function LabEmbed({ slug }: { slug: string }) {
  const [attempt, setAttempt] = useState(0)
  const lab = getLab(slug)
  if (!lab) {
    return (
      <Frame>
        <p className="font-semibold">Laboratório em preparação</p>
        <p className="mt-1 text-muted-foreground">Esta simulação ainda não foi publicada. A aula segue sem ela.</p>
      </Frame>
    )
  }
  // O laboratório desenha a própria moldura. A altura só é reservada enquanto ele carrega.
  return (
    <div className="my-8 text-sm">
      <Boundary key={attempt} onRetry={() => setAttempt((n) => n + 1)}><LoadedLab lab={lab} /></Boundary>
    </div>
  )
}
