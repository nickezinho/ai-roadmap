import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { fmt, fmtPercent } from '../shared/format'
import { LabFrame } from '../shared/LabFrame'
import { ParamControl } from '../shared/ParamControl'
import { Presets } from '../shared/Presets'
import { evidence, expectedCounts, likelihoodRatio, posterior, wholeCounts, type BayesInput } from './model'
import { PeopleGrid } from './PeopleGrid'

/** Em porcentagem, como aparecem nos controles. */
interface State { prior: number; sensitivity: number; falseAlarm: number; applied: number }

const PEOPLE = 10_000
const INITIAL: State = { prior: 1, sensitivity: 90, falseAlarm: 5, applied: 0 }
const PRESETS: readonly { label: string; value: State }[] = [
  { label: 'Praça: doença em 1%', value: INITIAL },
  { label: 'Fraude em 20%', value: { prior: 20, sensitivity: 95, falseAlarm: 2, applied: 0 } },
  { label: 'Fraude em 2%', value: { prior: 2, sensitivity: 95, falseAlarm: 2, applied: 0 } },
  { label: 'Fraude em 0,1%', value: { prior: 0.1, sensitivity: 95, falseAlarm: 2, applied: 0 } },
]

function explain(input: BayesInput, result: number | null, applied: number): string {
  const counts = expectedCounts(input, PEOPLE)
  const positives = counts.truePositive + counts.falsePositive
  const origin = applied > 0 ? `A priori já inclui ${applied} ${applied === 1 ? 'teste positivo' : 'testes positivos'}, com erros supostos independentes. ` : ''
  if (result === null) return `${origin}Com esses valores ninguém dá positivo. Sem esse grupo não há fração a calcular: a conta dividiria por zero.`
  const head = `${origin}Em média, ${fmt(positives)} de ${fmt(PEOPLE)} pessoas dão positivo, e ${fmt(counts.truePositive)} delas estão doentes: ${fmtPercent(result)}.`
  if (input.prior === 0 || input.prior === 1) return `${head} Com priori de ${fmtPercent(input.prior)}, nenhuma evidência muda a crença.`
  if (input.sensitivity === input.falseAlarm) return `${head} O teste dá positivo na mesma proporção nos dois grupos, então não informa nada: a posteriori é igual à priori.`
  if (input.sensitivity < input.falseAlarm) return `${head} O teste dá mais positivos entre saudáveis do que entre doentes, então um positivo reduz a crença.`
  if (result < 0.5) return `${head} A maioria dos positivos é alarme falso, porque há muito mais saudáveis do que doentes.`
  return `${head} ${result === 0.5 ? 'Metade dos positivos é alarme falso.' : 'A maioria dos positivos está doente.'}`
}

export default function TeoremaBayesLab() {
  const [state, setState] = useState(INITIAL)
  const input: BayesInput = { prior: state.prior / 100, sensitivity: state.sensitivity / 100, falseAlarm: state.falseAlarm / 100 }
  const result = posterior(input)
  const counts = expectedCounts(input, PEOPLE)
  const ratio = likelihoodRatio(input)
  const patch = (next: Partial<State>) => setState((current) => ({ ...current, ...next }))

  return (
    <LabFrame
      title="teorema de Bayes"
      onReset={() => setState(INITIAL)}
      readings={[
        { label: 'Doentes com positivo', value: fmt(counts.truePositive) },
        { label: 'Doentes com negativo', value: fmt(counts.falseNegative) },
        { label: 'Saudáveis com positivo', value: fmt(counts.falsePositive) },
        { label: 'Saudáveis com negativo', value: fmt(counts.trueNegative) },
        { label: 'P(positivo)', value: fmtPercent(evidence(input)) },
        { label: 'Razão de verossimilhança', value: fmt(ratio ?? NaN) },
        { label: 'P(doente | positivo)', value: result === null ? 'indefinido' : fmtPercent(result) },
      ]}
      message={explain(input, result, state.applied)}
      visual={(describedBy) => (
        <>
          <PeopleGrid counts={wholeCounts(counts)} describedBy={describedBy} />
          <div className="mt-5 max-w-[28rem]">
            <p className="font-medium">Só quem deu positivo</p>
            {result === null ? <p className="mt-1 text-muted-foreground">Ninguém neste grupo.</p> : (
              <>
                <div aria-hidden="true" className="mt-1.5 flex h-7 border border-input">
                  <div className="bg-chart-2" style={{ width: `${result * 100}%` }} />
                  <div className="flex-1 bg-[repeating-linear-gradient(135deg,var(--chart-1)_0_2px,transparent_2px_6px)]" />
                </div>
                <p className="mt-1 flex flex-wrap justify-between gap-x-4 text-ui">
                  <span>Doentes: {fmtPercent(result)}</span>
                  <span>Saudáveis: {fmtPercent(1 - result)}</span>
                </p>
              </>
            )}
          </div>
        </>
      )}
      controls={(
        <>
          <div className="grid gap-3">
            <ParamControl label="Priori: pessoas doentes" value={state.prior} min={0} max={100} step={0.1} unit="%" digits={2} onChange={(prior) => patch({ prior, applied: 0 })} />
            <ParamControl label="Sensibilidade: doentes com positivo" value={state.sensitivity} min={0} max={100} step={0.5} unit="%" onChange={(sensitivity) => patch({ sensitivity })} />
            <ParamControl label="Alarme falso: saudáveis com positivo" value={state.falseAlarm} min={0} max={100} step={0.5} unit="%" onChange={(falseAlarm) => patch({ falseAlarm })} />
          </div>
          <div>
            <Button
              aria-disabled={result === null || undefined}
              onClick={() => {
                if (result !== null) patch({ prior: result * 100, applied: state.applied + 1 })
              }}
            >
              Somar outro teste positivo
            </Button>
            <p className="mt-1.5 text-ui text-muted-foreground">
              {result === null ? 'Indisponível: com esses valores nenhum teste dá positivo.' : 'A posteriori de agora vira a nova priori.'}
            </p>
          </div>
          <Presets items={PRESETS} onPick={setState} />
        </>
      )}
    />
  )
}
