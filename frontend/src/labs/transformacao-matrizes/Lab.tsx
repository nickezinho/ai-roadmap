import { useId, useState } from 'react'
import { Select } from '@/components/ui/input'
import { DragPoint } from '../shared/DragPoint'
import { fmt, fmtPair } from '../shared/format'
import { LabFrame } from '../shared/LabFrame'
import { Arrow, Label, Line, Marker } from '../shared/marks'
import { ParamControl } from '../shared/ParamControl'
import { Plot } from '../shared/Plot'
import { Presets } from '../shared/Presets'
import { linePath, type Scale } from '../shared/scale'
import { apply, columns, compose, determinant, IDENTITY, rank, twin, type Matrix, type Vec } from './model'

const LIMIT = 6
const RANGE = [-LIMIT, LIMIT] as const
const ENTRY = [-4, 4] as const

const EXAMPLES = [
  { label: 'Identidade', value: IDENTITY },
  { label: 'Esticar na horizontal', value: [2, 0, 0, 1] },
  { label: 'Girar um quarto de volta', value: [0, -1, 1, 0] },
  { label: 'Espelhar', value: [-1, 0, 0, 1] },
  { label: 'Inclinar', value: [1, 1, 0, 1] },
  { label: 'Achatar', value: [1, 2, 2, 4] },
] as const satisfies readonly { label: string; value: Matrix }[]

interface State { a: Matrix; second: number | null; p: Vec }
const INITIAL: State = { a: IDENTITY, second: null, p: [3, 2] }

const ENTRIES = ['î, horizontal (a)', 'ĵ, horizontal (b)', 'î, vertical (c)', 'ĵ, vertical (d)'] as const
/** Ordem por coluna, que é como a aula lê a matriz. */
const ORDER = [0, 2, 1, 3] as const

const inPlane = (v: Vec) => Math.abs(v[0]) <= LIMIT && Math.abs(v[1]) <= LIMIT
const rows = ([a, b, c, d]: Matrix) => `[${fmt(a)}  ${fmt(b)}; ${fmt(c)}  ${fmt(d)}]`

function explain(m: Matrix, p: Vec): string {
  const det = determinant(m)
  const r = rank(m)
  const target = apply(m, p)
  const [i, j] = columns(m)
  const axes = `î vai para ${fmtPair(i)} e ĵ vai para ${fmtPair(j)}.`
  const area = Math.abs(det)
  let effect: string
  if (r === 0) effect = 'A matriz nula leva todos os pontos para a origem. Nenhuma matriz desfaz isso.'
  else if (r === 1) effect = `O determinante é 0: o plano foi achatado em uma reta. Os pontos ${fmtPair(p)} e ${fmtPair(twin(m, p) ?? p)} caem no mesmo lugar, e nenhuma matriz desfaz isso.`
  else if (m.every((value, k) => value === IDENTITY[k])) effect = 'Nada se move: esta é a matriz identidade.'
  else {
    const size = Math.abs(area - 1) < 1e-9 ? 'As áreas não mudam' : `Cada área é multiplicada por ${fmt(area)}`
    effect = `${size}${det < 0 ? ', e o sinal negativo do determinante indica que a folha foi virada do avesso' : ''}.`
  }
  return `${axes} ${effect}${inPlane(target) ? '' : ' O destino do ponto p está fora da área desenhada.'}`
}

/** Grade original transformada por m. As retas continuam retas, então bastam as pontas. */
function gridPath(scale: Scale, m: Matrix): string {
  const reach = 12
  const lines = Array.from({ length: reach * 2 + 1 }, (_, i) => i - reach)
  return lines.map((k) => linePath(scale, [apply(m, [k, -reach]), apply(m, [k, reach])]) + linePath(scale, [apply(m, [-reach, k]), apply(m, [reach, k])])).join('')
}

export default function TransformacaoMatrizesLab() {
  const [{ a, second, p }, setState] = useState(INITIAL)
  const selectId = useId()
  const patch = (next: Partial<State>) => setState((current) => ({ ...current, ...next }))
  const setEntry = (index: number, value: number) => {
    const next: [number, number, number, number] = [...a]
    next[index] = value
    patch({ a: next })
  }
  const b = second === null ? null : (EXAMPLES[second]?.value ?? null)
  const m = b ? compose(b, a) : a
  const [i, j] = columns(m)
  const target = apply(m, p)

  return (
    <LabFrame
      title="transformação por matrizes"
      onReset={() => setState(INITIAL)}
      readings={[
        { label: 'Matriz A, por linhas', value: rows(a) },
        ...(b ? [{ label: 'Matriz B, por linhas', value: rows(b) }, { label: 'BA: A primeiro, B depois', value: rows(m) }] : []),
        { label: 'Determinante', value: fmt(determinant(m), 4) },
        { label: `Destino de p = ${fmtPair(p)}`, value: fmtPair(target) },
      ]}
      message={explain(m, p)}
      visual={(describedBy) => (
        <>
          <Plot
            label="Grade do plano antes e depois da transformação, com o destino dos eixos e do ponto p"
            describedBy={describedBy}
            xDomain={RANGE}
            yDomain={RANGE}
            height="equal"
            xStep={2}
            yStep={2}
            centered
            className="max-w-[28rem]"
            overlay={b ? undefined : (scale) => (
              <>
                <DragPoint scale={scale} label="Destino de î" value={i} valueText={fmtPair(i)} limit={ENTRY} onMove={([x, y]) => patch({ a: [x, a[1], y, a[3]] })} />
                <DragPoint scale={scale} label="Destino de ĵ" value={j} valueText={fmtPair(j)} limit={ENTRY} shape="square" onMove={([x, y]) => patch({ a: [a[0], x, a[2], y] })} />
              </>
            )}
          >
            {(scale) => {
              const corners: Vec[] = [[0, 0], [1, 0], [1, 1], [0, 1]]
              return (
                <>
                  <path d={gridPath(scale, IDENTITY)} className="fill-none stroke-border" strokeDasharray="2 3" />
                  <path d={gridPath(scale, m)} className="fill-none stroke-input" strokeWidth={1} />
                  <path d={`${linePath(scale, corners.map((corner) => apply(m, corner)))}Z`} className="fill-accent stroke-foreground" strokeWidth={1} />
                  <Arrow scale={scale} to={i} series={1} label="î" width={3} />
                  <Arrow scale={scale} to={j} series={2} label="ĵ" width={3} />
                  <Line d={linePath(scale, [p, target])} series={3} width={1} />
                  <Marker x={scale.x(p[0])} y={scale.y(p[1])} series={3} size={5} hollow />
                  <Marker x={scale.x(target[0])} y={scale.y(target[1])} series={3} size={5} />
                  <Label x={scale.x(p[0])} y={scale.y(p[1]) - 10}>p</Label>
                  {(target[0] !== p[0] || target[1] !== p[1]) && <Label x={scale.x(target[0])} y={scale.y(target[1]) + 20}>{b ? 'BAp' : 'Ap'}</Label>}
                </>
              )
            }}
          </Plot>
          <p className="mt-2 max-w-[28rem] text-ui text-muted-foreground">
            Grade tracejada: antes. Grade contínua: depois. O quadrilátero é o destino do quadrado de lado 1. Triângulo vazado: p. Triângulo cheio: destino de p.
          </p>
        </>
      )}
      controls={(
        <>
          <div role="group" aria-label="Matriz A" className="grid gap-x-6 gap-y-3 @md:grid-cols-2 @4xl:grid-cols-1">
            {ORDER.map((index) => (
              <ParamControl key={index} label={ENTRIES[index]} value={a[index]} min={ENTRY[0]} max={ENTRY[1]} step={0.1} onChange={(value) => setEntry(index, value)} />
            ))}
          </div>
          <Presets label="Exemplos para A" items={EXAMPLES} onPick={(value) => patch({ a: value })} />
          <div className="grid justify-items-start gap-1.5">
            <label htmlFor={selectId} className="font-medium">Depois de A, aplicar B</label>
            <Select id={selectId} value={second ?? ''} onChange={(event) => patch({ second: event.target.value === '' ? null : Number(event.target.value) })} className="max-w-full">
              <option value="">Nenhuma</option>
              {EXAMPLES.slice(1).map((item, index) => <option key={item.label} value={index + 1}>{item.label}</option>)}
            </Select>
            {b && <p className="text-ui text-muted-foreground">O desenho mostra as duas em sequência. Os campos continuam mudando só A.</p>}
          </div>
          <div className="grid gap-x-6 gap-y-3 @md:grid-cols-2 @4xl:grid-cols-1">
            <ParamControl label="Ponto p, horizontal" value={p[0]} min={-LIMIT} max={LIMIT} step={0.5} onChange={(x) => patch({ p: [x, p[1]] })} />
            <ParamControl label="Ponto p, vertical" value={p[1]} min={-LIMIT} max={LIMIT} step={0.5} onChange={(y) => patch({ p: [p[0], y] })} />
          </div>
        </>
      )}
    />
  )
}
