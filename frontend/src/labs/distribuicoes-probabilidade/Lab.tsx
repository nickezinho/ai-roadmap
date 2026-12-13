import { useId, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/input'
import { DataTable } from '../shared/DataTable'
import { fmt, fmtPercent } from '../shared/format'
import { LabFrame } from '../shared/LabFrame'
import { Line, Marker } from '../shared/marks'
import { ParamControl } from '../shared/ParamControl'
import { Plot } from '../shared/Plot'
import { linePath } from '../shared/scale'
import { density, histogram, isDiscrete, moments, sample, summarize, type Distribution } from './model'

type Kind = Distribution['kind']
interface State { kind: Kind; mean: number; sd: number; start: number; width: number; trials: number; p: number; rate: number; count: number; seed: number }

const INITIAL: State = { kind: 'normal', mean: 0, sd: 1, start: -2, width: 4, trials: 10, p: 0.5, rate: 3, count: 100, seed: 1 }
const MAX_SEED = 9999
const COUNTS = [1, 10, 100, 1000, 10_000]
const NAMES: Record<Kind, string> = { normal: 'Normal', uniform: 'Uniforme contínua', binomial: 'Binomial', poisson: 'Poisson' }
const MEANING: Record<Kind, string> = {
  normal: 'Valores perto da média são os mais comuns, e os dois lados são simétricos.',
  uniform: 'Trechos de mesmo tamanho dentro do intervalo têm a mesma probabilidade.',
  binomial: 'Conta os sucessos em tentativas independentes com a mesma chance.',
  poisson: 'Conta eventos independentes em um intervalo, com taxa média fixa. Média e variância são iguais.',
}

const BOUNDS = [-10, 10] as const
const BINS = 40
const BIN_WIDTH = (BOUNDS[1] - BOUNDS[0]) / BINS
const POISSON_TOP = 35

function toDistribution(s: State): Distribution {
  switch (s.kind) {
    case 'normal': return { kind: 'normal', mean: s.mean, sd: s.sd }
    case 'uniform': return { kind: 'uniform', start: s.start, width: s.width }
    case 'binomial': return { kind: 'binomial', trials: s.trials, p: s.p }
    case 'poisson': return { kind: 'poisson', rate: s.rate }
  }
}

export default function DistribuicoesLab() {
  const [state, setState] = useState(INITIAL)
  const ids = useId()
  const patch = (next: Partial<State>) => setState((current) => ({ ...current, ...next }))

  const view = useMemo(() => {
    const d = toDistribution(state)
    const values = sample(d, state.count, state.seed)
    const discrete = isDiscrete(d)
    const top = d.kind === 'binomial' ? d.trials : POISSON_TOP
    // Discretas: uma faixa por inteiro, centrada nele.
    const grouped = discrete ? histogram(values, -0.5, top + 0.5, top + 1) : histogram(values, BOUNDS[0], BOUNDS[1], BINS)
    const binWidth = discrete ? 1 : BIN_WIDTH
    const bars = grouped.bins.map((bin) => ({ ...bin, center: (bin.start + bin.end) / 2, height: bin.count / (state.count * binWidth) }))
    const theory: (readonly [number, number])[] = discrete
      ? bars.map((bar) => [bar.center, density(d, bar.center)] as const)
      : d.kind === 'uniform'
        ? [[BOUNDS[0], 0], [d.start, 0], [d.start, 1 / d.width], [d.start + d.width, 1 / d.width], [d.start + d.width, 0], [BOUNDS[1], 0]]
        : Array.from({ length: 401 }, (_, i) => {
          const x = BOUNDS[0] + i * 0.05
          return [x, density(d, x)] as const
        })
    return { d, discrete, bars, theory, outside: grouped.outside, expected: moments(d), observed: summarize(values) }
  }, [state])

  const { discrete, bars, theory, outside, expected, observed } = view
  // Eixo só até onde há algo a ver, sem cortar barra nem probabilidade relevante.
  const lastRelevant = discrete
    ? (state.kind === 'binomial' ? state.trials : Math.max(10, ...bars.filter((bar, i) => bar.count > 0 || (theory[i]?.[1] ?? 0) > 1e-3).map((bar) => bar.center)))
    : 0
  const shown = discrete ? bars.filter((bar) => bar.center <= lastRelevant) : bars
  const peak = Math.max(...theory.map((item) => item[1]), ...shown.map((bar) => bar.height))
  const name = NAMES[state.kind]
  const gap = observed.mean === null ? 0 : Math.abs(observed.mean - expected.mean)
  const error = Math.sqrt(expected.variance / state.count)

  const spread = expected.variance === 0
    ? `Com esses parâmetros, todo sorteio dá ${fmt(expected.mean)}: não há variação.`
    : `A média da amostra ficou a ${fmt(gap, 3)} da média teórica. Com ${fmt(state.count)} ${state.count === 1 ? 'sorteio' : 'sorteios'}, o desvio típico dessa diferença é ${fmt(error, 3)}, e ele cai pela metade quando a amostra quadruplica.`
  const single = state.count === 1 ? ' Um único valor não tem variância amostral: a conta dividiria por zero.' : ''
  const clipped = outside > 0 ? ` ${outside} ${outside === 1 ? 'valor ficou' : 'valores ficaram'} fora da área desenhada, mas ${outside === 1 ? 'entra' : 'entram'} na média e na variância.` : ''

  return (
    <LabFrame
      title="distribuições de probabilidade"
      onReset={() => setState(INITIAL)}
      readings={[
        { label: 'Média teórica', value: fmt(expected.mean, 3) },
        { label: 'Média da amostra', value: fmt(observed.mean ?? NaN, 3) },
        { label: 'Variância teórica', value: fmt(expected.variance, 3) },
        { label: 'Variância da amostra', value: fmt(observed.variance ?? NaN, 3) },
        { label: 'Desvio padrão teórico', value: fmt(Math.sqrt(expected.variance), 3) },
      ]}
      message={`${name}. ${MEANING[state.kind]} ${spread}${single}${clipped}`}
      visual={(describedBy) => (
        <>
          <Plot
            label={`Distribuição ${name.toLowerCase()}: teoria e amostra simulada`}
            describedBy={describedBy}
            xDomain={discrete ? [-0.5, lastRelevant + 0.5] : BOUNDS}
            yDomain={[0, peak * 1.08]}
            height={300}
            xStep={discrete ? Math.max(1, Math.ceil(lastRelevant / 10)) : 5}
            xLabel="x"
            yLabel={discrete ? 'probabilidade' : 'densidade'}
          >
            {(scale) => (
              <>
                {shown.filter((bar) => bar.count > 0).map((bar) => (
                  <rect
                    key={bar.center}
                    x={scale.x(bar.start) + 1}
                    y={scale.y(bar.height)}
                    width={Math.max(1, scale.x(bar.end) - scale.x(bar.start) - 2)}
                    height={scale.bottom - scale.y(bar.height)}
                    className="fill-accent stroke-chart-2"
                  />
                ))}
                {discrete
                  ? theory.filter((item) => item[0] <= lastRelevant).map(([x, y]) => (
                    <g key={x}>
                      <Line d={`M${scale.x(x)} ${scale.bottom}V${scale.y(y)}`} series={1} />
                      <Marker x={scale.x(x)} y={scale.y(y)} series={1} />
                    </g>
                  ))
                  : <Line d={linePath(scale, theory)} series={1} width={2.5} />}
              </>
            )}
          </Plot>
          <p className="mt-2 text-ui text-muted-foreground">{discrete ? 'Hastes com círculo: teoria. Barras: proporção na amostra.' : 'Linha: teoria. Barras: amostra, com área total igual a 1.'}</p>
        </>
      )}
      controls={(
        <>
          <div className="grid justify-items-start gap-1.5">
            <label htmlFor={`${ids}-kind`} className="font-medium">Distribuição</label>
            <Select id={`${ids}-kind`} value={state.kind} onChange={(event) => patch({ kind: event.target.value as Kind })}>
              {Object.entries(NAMES).map(([value, text]) => <option key={value} value={value}>{text}</option>)}
            </Select>
          </div>
          <div className="grid gap-3">
            {state.kind === 'normal' && (
              <>
                <ParamControl label="Média μ" value={state.mean} min={-5} max={5} step={0.1} onChange={(mean) => patch({ mean })} />
                <ParamControl label="Desvio padrão σ" value={state.sd} min={0.2} max={4} step={0.1} onChange={(sd) => patch({ sd })} />
              </>
            )}
            {state.kind === 'uniform' && (
              <>
                <ParamControl label="Início do intervalo" value={state.start} min={-8} max={2} step={0.5} onChange={(start) => patch({ start })} />
                <ParamControl label="Largura do intervalo" value={state.width} min={0.5} max={8} step={0.5} onChange={(width) => patch({ width })} />
              </>
            )}
            {state.kind === 'binomial' && (
              <>
                <ParamControl label="Tentativas n" value={state.trials} min={1} max={30} step={1} integer onChange={(trials) => patch({ trials })} />
                <ParamControl label="Chance de sucesso p" value={state.p} min={0} max={1} step={0.01} onChange={(p) => patch({ p })} />
              </>
            )}
            {state.kind === 'poisson' && <ParamControl label="Taxa média λ" value={state.rate} min={0} max={15} step={0.1} onChange={(rate) => patch({ rate })} />}
          </div>
          <div className="grid justify-items-start gap-1.5">
            <label htmlFor={`${ids}-count`} className="font-medium">Tamanho da amostra</label>
            <Select id={`${ids}-count`} value={state.count} onChange={(event) => patch({ count: Number(event.target.value) })}>
              {COUNTS.map((value) => <option key={value} value={value}>{fmt(value)}</option>)}
            </Select>
          </div>
          <div>
            <ParamControl label="Semente do sorteio" value={state.seed} min={1} max={MAX_SEED} step={1} integer onChange={(seed) => patch({ seed })} />
            <Button className="mt-2" onClick={() => patch({ seed: (state.seed % MAX_SEED) + 1 })}>Sortear outra amostra</Button>
            <p className="mt-1.5 text-ui text-muted-foreground">A mesma semente repete a mesma amostra.</p>
          </div>
        </>
      )}
      details={(
        <DataTable
          summary="Valores do gráfico"
          columns={discrete ? ['x', 'Teoria', 'Amostra', 'Contagem'] : ['Faixa de x', 'Densidade no centro', 'Densidade da amostra', 'Contagem']}
          rows={shown.map((bar) => discrete
            ? [fmt(bar.center), fmtPercent(density(view.d, bar.center)), fmtPercent(bar.height), String(bar.count)]
            : [`${fmt(bar.start)} a ${fmt(bar.end)}`, fmt(density(view.d, bar.center), 4), fmt(bar.height, 4), String(bar.count)])}
        />
      )}
    />
  )
}
