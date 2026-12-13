import { Link } from 'react-router'
import { useMe } from '@/api/queries'
import { LabEmbed } from '@/components/markdown/LabEmbed'
import { Button } from '@/components/ui/button'
import { getLab } from '@/labs/registry'
import { usePageTitle } from '@/lib/hooks'
import { EVIDENCE } from '@/lib/labels'

const FEATURED_LAB = 'gradiente-descendente'

export function Landing() {
  usePageTitle(undefined)
  const me = useMe()
  return (
    <>
      <section className="max-w-3xl pt-12 pb-16 md:pt-24">
        <h1 className="text-[2.125rem]/[2.5rem] font-semibold tracking-[-0.025em] text-balance md:text-display">
          Engenharia de IA, do primeiro programa ao sistema em produção
        </h1>
        <p className="mt-6 max-w-[var(--measure)] text-reading text-muted-foreground">
          Uma trilha em português, com pré-requisitos claros. Em cada módulo você estuda a ideia, testa o que entendeu e
          só avança no domínio quando comprova o que sabe fazer.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          {me.data ? (
            <Button asChild variant="primary"><Link to="/painel">Ir para o painel</Link></Button>
          ) : (
            <>
              <Button asChild variant="primary"><Link to="/criar-conta">Criar conta</Link></Button>
              <Button asChild><Link to="/entrar">Entrar</Link></Button>
            </>
          )}
        </div>
      </section>

      {getLab(FEATURED_LAB) && (
        <section aria-labelledby="lab" className="max-w-[var(--measure)] border-t py-12">
          <h2 id="lab" className="text-2xl font-semibold tracking-[-0.015em]">Experimente agora, sem conta</h2>
          <LabEmbed slug={FEATURED_LAB} />
        </section>
      )}

      <section aria-labelledby="evidencia" className="border-t py-12">
        <h2 id="evidencia" className="text-2xl font-semibold tracking-[-0.015em]">Como a aprendizagem é comprovada</h2>
        <p className="mt-3 max-w-[var(--measure)] text-muted-foreground">
          Ler uma aula não é o mesmo que dominar o assunto. Todo progresso mostra de onde veio:
        </p>
        <dl className="mt-6 max-w-[var(--measure)]">
          {Object.values(EVIDENCE).map((e) => (
            <div key={e.label} className="grid gap-x-6 gap-y-1 border-b py-3 sm:grid-cols-[12rem_1fr]">
              <dt className="font-medium">{e.label}</dt><dd className="text-muted-foreground">{e.help}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="local" className="border-t py-12">
        <h2 id="local" className="text-2xl font-semibold tracking-[-0.015em]">Roda no seu computador</h2>
        <p className="mt-3 max-w-[var(--measure)] text-muted-foreground">
          A plataforma funciona localmente e não usa nenhuma API de IA paga. Sua conta e seu progresso ficam no banco de
          dados da sua instalação.
        </p>
      </section>
    </>
  )
}
