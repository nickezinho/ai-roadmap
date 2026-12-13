import { useId, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/input'
import { Segmented } from '@/components/ui/segmented'
import { DragPoint } from '../shared/DragPoint'
import { DataTable } from '../shared/DataTable'
import { fmt, fmtPair } from '../shared/format'
import { LabFrame, type Reading } from '../shared/LabFrame'
import { Arrow, Label, Line, Marker, Swatch, type Series } from '../shared/marks'
import { clamp } from '../shared/numbers'
import { ParamControl } from '../shared/ParamControl'
import { Plot } from '../shared/Plot'
import { linePath } from '../shared/scale'
import { CURVES, descend, descendValley, diagnose, secantSlope, valley, valleyFactors, valleyGradient, type Curve, type Diagnosis, type Point } from './model'

type View = 'slope' | 'descent' | 'valley'
type RateName = 'A' | 'B' | 'C'
interface State {
  view: View
  curve: number
  x: number
  h: number
  rates: Record<RateName, number>
  focus: RateName
  steps: number
  k: number
  point: Point
  valleyRate: number
}

const MAX_STEPS = 100
const INITIAL: State = {
  view: 'descent', curve: 0, x: 0, h: 1, rates: { A: 0.1, B: 0.4, C: 1.1 }, focus: 'A', steps: 0, k: 25, point: [5, 1], valleyRate: 0.03,
}
const VIEWS = [
  { value: 'slope', label: 'Inclinação' },
  { value: 'descent', label: 'Descida' },
  { value: 'valley', label: 'Em x e y' },
] as const
const RATES: readonly { name: RateName; series: Series }[] = [{ name: 'A', series: 1 }, { name: 'B', series: 2 }, { name: 'C', series: 3 }]
const FOCUS = RATES.map(({ name }) => ({ value: name, label: name }))
const WIDTHS = [1, 0.1, 0.01, 0.001]
const X_RANGE = [-6, 6] as const
const Y_RANGE = [-3, 3] as const

const DIAGNOSIS: Record<Diagnosis, string> = {
  start: 'ainda não deu nenhum passo',
  flat: 'partiu de um ponto plano: a inclinação é 0 e nenhum passo sai do lugar, seja mínimo ou topo',
  arrived: 'chegou a um ponto praticamente plano',
  diverging: 'diverge: a perda está maior do que no início',
  bouncing: 'oscila: salta de um lado ao outro sem reduzir a perda',
  zigzag: 'converge em zigue-zague: cada passo atravessa o vale, e a perda cai',
  approaching: 'aproxima-se por um lado só, e a perda cai',
  unstable: 'é instável: o último passo aumentou a perda',
}

const curvePath = ({ f, xDomain }: Curve) => Array.from({ length: 161 }, (_, i) => {
  const x = xDomain[0] + ((xDomain[1] - xDomain[0]) * i) / 160
  return [x, f(x)] as const
})

function explainSlope(curve: Curve, x: number, h: number): string {
  const slope = curve.derivative(x)
  const secant = secantSlope(curve.f, x, h)
  if (Math.abs(slope) < 1e-9) return `Em x = ${fmt(x, 4)} o chão é plano: a inclinação é 0. Isso ocorre no fundo de um vale, mas também no topo de um morro.`
  return `Em x = ${fmt(x, 4)}, a inclinação é ${fmt(slope, 4)}: a função ${slope > 0 ? 'sobe' : 'desce'} quando x cresce um pouco. Medida com h = ${fmt(h, 4)}, a inclinação média é ${fmt(secant, 6)}, a ${fmt(Math.abs(secant - slope), 6)} da derivada.`
}

function explainValley({ k, point, valleyRate, steps }: State, path: readonly Point[]): string {
  const [fx, fy] = valleyFactors(k, valleyRate)
  const last = path[path.length - 1] ?? point
  const head = `A cada passo, x é multiplicado por ${fmt(fx, 4)} e y por ${fmt(fy, 4)}.`
  if (point[0] === 0 && point[1] === 0) return `${head} O ponto inicial já é o mínimo: o gradiente é nulo e nada se move.`
  // Coordenada que parte de zero continua em zero e não limita a taxa.
  const active = [point[0] === 0 ? 0 : Math.abs(fx), point[1] === 0 ? 0 : Math.abs(fy)]
  const worst = Math.max(...active)
  const verdict = worst > 1 + 1e-9 ? 'Um dos fatores passa de 1 em módulo: a descida diverge.'
    : worst > 1 - 1e-9 ? 'Um dos fatores tem módulo 1: essa coordenada oscila e nunca chega a 0.'
      : Math.abs((active[0] ?? 0) - (active[1] ?? 0)) < 1e-9 ? 'As duas coordenadas se aproximam de 0 no mesmo ritmo.'
        : `A descida converge, e ${(active[0] ?? 0) > (active[1] ?? 0) ? 'x' : 'y'} é a coordenada mais lenta.`
  const where = steps === 0 ? 'Dê o primeiro passo.' : path.length <= steps ? `O cálculo parou no passo ${path.length - 1}, porque os valores ficaram grandes demais.` : `Após ${steps} ${steps === 1 ? 'passo' : 'passos'}, o ponto está em ${fmtPair(last, 4)}.`
  return `${head} ${verdict} ${where}`
}

export default function GradienteDescendenteLab() {
  const [state, setState] = useState(INITIAL)
  const ids = useId()
  const patch = (next: Partial<State>) => setState((current) => ({ ...current, ...next }))
  const { view, x, h, rates, focus, steps, k, point, valleyRate } = state
  const curve = CURVES[state.curve] ?? (CURVES[0] as Curve)

  const runs = RATES.map(({ name, series }) => {
    const path = descend(curve.derivative, x, rates[name], steps)
    return { name, series, path, rate: rates[name], last: path[path.length - 1] ?? x, diagnosis: diagnose(curve, path, steps) }
  })
  const focused = runs.find((run) => run.name === focus) ?? runs[0]
  const valleyPath = descendValley(k, point, valleyRate, steps)
  const valleyLast = valleyPath[valleyPath.length - 1] ?? point
  const gradient = valleyGradient(k, valleyLast)

  let readings: Reading[]
  let message: string
  if (view === 'slope') {
    readings = [
      { label: 'f(x)', value: fmt(curve.f(x), 4) },
      { label: 'Derivada f′(x)', value: fmt(curve.derivative(x), 4) },
      { label: `Inclinação média com h = ${fmt(h, 4)}`, value: fmt(secantSlope(curve.f, x, h), 6) },
    ]
    message = explainSlope(curve, x, h)
  } else if (view === 'descent') {
    readings = runs.flatMap(({ name, path, last }) => [
      { label: `${name}: x no passo ${path.length - 1}`, value: fmt(last, 4) },
      { label: `${name}: perda`, value: fmt(curve.f(last), 4) },
    ])
    const factor = focused && curve.curvature !== null ? ` Com a taxa ${focus}, a distância até o mínimo é multiplicada por ${fmt(1 - focused.rate * curve.curvature, 4)} a cada passo.` : ''
    const outside = focused && (focused.last < curve.xDomain[0] || focused.last > curve.xDomain[1] || curve.f(focused.last) > curve.yMax) ? ` O ponto atual de ${focus} saiu da área desenhada.` : ''
    message = steps === 0
      ? `${runs.some((run) => run.diagnosis === 'flat') ? `A partida em x = ${fmt(x, 4)} é um ponto plano: nenhuma taxa sai do lugar.` : `As três taxas partem de x = ${fmt(x, 4)}. Preveja o caminho de cada uma e dê o primeiro passo.`}${factor}`
      : `Passo ${steps}. ${runs.map((run) => `${run.name}, com taxa ${fmt(run.rate, 4)}, ${DIAGNOSIS[run.diagnosis]}.`).join(' ')}${factor}${outside}`
  } else {
    readings = [
      { label: 'Passo', value: String(valleyPath.length - 1) },
      { label: 'Ponto (x; y)', value: fmtPair(valleyLast, 4) },
      { label: 'Perda', value: fmt(valley(k, valleyLast), 4) },
      { label: 'Gradiente ∇f', value: fmtPair(gradient, 4) },
    ]
    message = explainValley(state, valleyPath)
  }

  const stepButtons = (
    <div>
      <div className="flex flex-wrap gap-2">
        <Button aria-disabled={steps >= MAX_STEPS || undefined} onClick={() => patch({ steps: steps + 1 })}>Dar 1 passo</Button>
        <Button aria-disabled={steps >= MAX_STEPS || undefined} onClick={() => patch({ steps: Math.min(MAX_STEPS, steps + 10) })}>Dar 10 passos</Button>
        <Button aria-disabled={steps === 0 || undefined} onClick={() => patch({ steps: steps - 1 })}>Voltar 1 passo</Button>
      </div>
      <p className="mt-1.5 text-ui text-muted-foreground">
        {steps >= MAX_STEPS ? `Limite de ${MAX_STEPS} passos atingido.` : `Passo ${steps}. Mudar um parâmetro refaz o caminho desde o início, com o mesmo número de passos.`}
      </p>
    </div>
  )
  const curveSelect = (
    <div className="grid justify-items-start gap-1.5">
      <label htmlFor={`${ids}-curve`} className="font-medium">Função</label>
      <Select
        id={`${ids}-curve`}
        className="max-w-full"
        value={state.curve}
        onChange={(event) => {
          const index = Number(event.target.value)
          const [min, max] = (CURVES[index] ?? curve).xDomain
          patch({ curve: index, x: clamp(x, min, max) })
        }}
      >
        {CURVES.map((item, index) => <option key={item.id} value={index}>{item.label}</option>)}
      </Select>
    </div>
  )
  const startControl = (label: string) => (
    <ParamControl label={label} value={x} min={curve.xDomain[0]} max={curve.xDomain[1]} step={0.1} onChange={(next) => patch({ x: next })} />
  )

  const curvePlot = (describedBy: string) => {
    const slope = curve.derivative(x)
    const y = curve.f(x)
    const low = Math.min(0, curve.floor) - curve.yMax * 0.06
    return (
      <Plot
        label={view === 'slope' ? `Curva ${curve.label} com a reta tangente e a reta secante` : `Curva ${curve.label} com os caminhos das três taxas`}
        describedBy={describedBy}
        xDomain={curve.xDomain}
        yDomain={[low, curve.yMax]}
        height={280}
        xLabel="x"
        yLabel="f(x)"
        overlay={(scale) => (
          <DragPoint
            scale={scale}
            label={view === 'slope' ? 'Ponto na curva' : 'Ponto de partida'}
            axis="x"
            value={[x, y]}
            limit={curve.xDomain}
            step={0.1}
            fineStep={0.01}
            valueText={`x = ${fmt(x, 4)}`}
            onMove={([next]) => patch({ x: next })}
          />
        )}
      >
        {(scale) => {
          const along = (gradientValue: number) => linePath(scale, curve.xDomain.map((at) => [at, y + gradientValue * (at - x)] as const))
          return (
            <>
              <path d={linePath(scale, curvePath(curve))} className="fill-none stroke-foreground" strokeWidth={1.5} />
              {view === 'slope' ? (
                <>
                  <Line d={along(secantSlope(curve.f, x, h))} series={2} width={1.5} />
                  <Line d={along(slope)} series={1} width={2.5} />
                  <Marker x={scale.x(x + h)} y={scale.y(curve.f(x + h))} series={2} />
                </>
              ) : [...runs].sort((a, b) => Number(a.name === focus) - Number(b.name === focus)).map((run) => (
                <g key={run.name}>
                  {run.name === focus && <Line d={linePath(scale, run.path.map((at) => [at, curve.f(at)] as const))} series={run.series} width={1.5} />}
                  {run.name === focus && run.path.map((at, i) => scale.contains(at, curve.f(at)) && <Marker key={i} x={scale.x(at)} y={scale.y(curve.f(at))} series={run.series} size={3} hollow />)}
                  {scale.contains(run.last, curve.f(run.last)) && steps > 0 && (
                    <>
                      <Marker x={scale.x(run.last)} y={scale.y(curve.f(run.last))} series={run.series} size={6} />
                      <Label x={scale.x(run.last)} y={scale.y(curve.f(run.last)) - 12}>{run.name}</Label>
                    </>
                  )}
                </g>
              ))}
            </>
          )
        }}
      </Plot>
    )
  }

  const lossPlot = (describedBy: string) => {
    const top = curve.floor + 2 * Math.max(curve.f(x) - curve.floor, 0.5)
    const span = Math.max(10, steps)
    const every = Math.ceil(span / 10)
    return (
      <div className="mt-4">
        <p className="font-medium">Perda a cada passo</p>
        <Plot label="Perda a cada passo para as taxas A, B e C" describedBy={describedBy} xDomain={[0, span]} yDomain={[curve.floor - 0.05 * (top - curve.floor), top]} height={200} xLabel="passo" yLabel="perda">
          {(scale) => runs.map((run, index) => {
            const losses = run.path.map((at, i) => [i, curve.f(at)] as const)
            const visible = losses.filter((item) => scale.contains(item[0], item[1]))
            const end = visible[visible.length - 1]
            return (
              <g key={run.name}>
                <Line d={linePath(scale, losses)} series={run.series} />
                {visible.filter((item) => item[0] % every === 0).map((item) => <Marker key={item[0]} x={scale.x(item[0])} y={scale.y(item[1])} series={run.series} size={3.5} />)}
                {end && steps > 0 && <Label x={Math.min(scale.right - 6, scale.x(end[0]) + 12) - (runs.length - 1 - index) * 12} y={Math.max(scale.top + 12, scale.y(end[1]) - 6)}>{run.name}</Label>}
              </g>
            )
          })}
        </Plot>
        <p className="mt-1 text-ui text-muted-foreground">A escala para no dobro da perda inicial. Uma linha que sai por cima está crescendo.</p>
      </div>
    )
  }

  const valleyPlot = (describedBy: string) => {
    const size = Math.hypot(gradient[0], gradient[1])
    const reach = size === 0 ? 0 : Math.min(1.5, size) / size
    return (
      <>
        <Plot
          label="Curvas de nível do vale, com o caminho da descida e a direção do gradiente"
          describedBy={describedBy}
          xDomain={X_RANGE}
          yDomain={Y_RANGE}
          height="equal"
          xStep={2}
          yStep={1}
          centered
          xLabel="x"
          yLabel="y"
          overlay={(scale) => (
            <DragPoint scale={scale} label="Ponto de partida" value={point} limit={X_RANGE} limitY={Y_RANGE} valueText={fmtPair(point)} onMove={(next) => patch({ point: next })} />
          )}
        >
          {(scale) => {
            const unit = scale.x(1) - scale.x(0)
            return (
              <>
                {[1, 2, 3, 4, 5, 6, 8, 10, 12, 14, 16].map((radius) => (
                  <ellipse key={radius} cx={scale.x(0)} cy={scale.y(0)} rx={radius * unit} ry={(radius / Math.sqrt(k)) * unit} className="fill-none stroke-input" strokeWidth={0.75} />
                ))}
                <Line d={linePath(scale, valleyPath)} series={1} width={1.5} />
                {valleyPath.map((at, i) => scale.contains(at[0], at[1]) && <Marker key={i} x={scale.x(at[0])} y={scale.y(at[1])} series={1} size={i === valleyPath.length - 1 ? 6 : 3} hollow={i !== valleyPath.length - 1} />)}
                {reach > 0 && scale.contains(valleyLast[0], valleyLast[1]) && (
                  <Arrow scale={scale} from={valleyLast} to={[valleyLast[0] + gradient[0] * reach, valleyLast[1] + gradient[1] * reach]} series={2} label="∇f" />
                )}
              </>
            )
          }}
        </Plot>
        <p className="mt-2 text-ui text-muted-foreground">Cada elipse liga pontos de mesma perda. A seta tracejada mostra a direção do gradiente, a da maior subida. O comprimento dela é limitado para caber no desenho; o valor está na leitura.</p>
      </>
    )
  }

  return (
    <LabFrame
      title="gradiente descendente"
      onReset={() => setState(INITIAL)}
      readings={readings}
      message={message}
      visual={(describedBy) => (view === 'valley' ? valleyPlot(describedBy) : <>{curvePlot(describedBy)}{view === 'descent' && lossPlot(describedBy)}</>)}
      controls={(
        <>
          <div><Segmented label="O que mostrar" value={view} options={VIEWS} onChange={(next) => patch({ view: next })} /></div>
          {view === 'slope' && (
            <>
              {curveSelect}
              {startControl('Posição x')}
              <div className="grid justify-items-start gap-1.5">
                <label htmlFor={`${ids}-h`} className="font-medium">Passo h da inclinação média</label>
                <Select id={`${ids}-h`} value={h} onChange={(event) => patch({ h: Number(event.target.value) })}>
                  {WIDTHS.map((value) => <option key={value} value={value}>{fmt(value, 4)}</option>)}
                </Select>
              </div>
              <p className="text-ui text-muted-foreground">Linha contínua: tangente. Linha tracejada: reta que passa por x e x + h.</p>
            </>
          )}
          {view === 'descent' && (
            <>
              {stepButtons}
              {curveSelect}
              {startControl('Partida x, igual para as três')}
              {runs.map((run) => (
                <div key={run.name} className="flex items-center gap-3">
                  <Swatch series={run.series} />
                  <div className="min-w-0 flex-1">
                    <ParamControl label={`Taxa ${run.name}`} value={run.rate} min={0.01} max={1.2} step={0.01} onChange={(rate) => patch({ rates: { ...rates, [run.name]: rate } })} />
                  </div>
                </div>
              ))}
              <div className="grid justify-items-start gap-1.5">
                <p className="font-medium">Caminho desenhado na curva</p>
                <Segmented label="Caminho desenhado na curva" value={focus} options={FOCUS} onChange={(next) => patch({ focus: next })} />
              </div>
            </>
          )}
          {view === 'valley' && (
            <>
              <p>f(x, y) = x² + k·y²</p>
              {stepButtons}
              <ParamControl label="Taxa η" value={valleyRate} min={0.01} max={1.2} step={0.01} onChange={(rate) => patch({ valleyRate: rate })} />
              <ParamControl label="Curvatura k em y" value={k} min={1} max={30} step={1} onChange={(next) => patch({ k: next })} />
              <ParamControl label="Partida x" value={point[0]} min={X_RANGE[0]} max={X_RANGE[1]} step={0.5} onChange={(next) => patch({ point: [next, point[1]] })} />
              <ParamControl label="Partida y" value={point[1]} min={Y_RANGE[0]} max={Y_RANGE[1]} step={0.5} onChange={(next) => patch({ point: [point[0], next] })} />
            </>
          )}
        </>
      )}
      details={view === 'descent' ? (
        <DataTable
          summary="Valores passo a passo"
          columns={['Passo', ...runs.flatMap((run) => [`${run.name}: x`, `${run.name}: perda`])]}
          rows={Array.from({ length: steps + 1 }, (_, i) => [String(i), ...runs.flatMap((run) => {
            const at = run.path[i]
            return at === undefined ? ['parou', 'parou'] : [fmt(at, 4), fmt(curve.f(at), 4)]
          })])}
        />
      ) : view === 'valley' ? (
        <DataTable
          summary="Valores passo a passo"
          columns={['Passo', 'x', 'y', 'perda']}
          rows={valleyPath.map((at, i) => [String(i), fmt(at[0], 4), fmt(at[1], 4), fmt(valley(k, at), 4)])}
        />
      ) : undefined}
    />
  )
}
