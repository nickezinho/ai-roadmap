import { useState } from 'react'
import { Segmented } from '@/components/ui/segmented'
import { DragPoint } from '../shared/DragPoint'
import { fmt, fmtPair } from '../shared/format'
import { LabFrame, type Reading } from '../shared/LabFrame'
import { Arrow, Label, Line } from '../shared/marks'
import { ParamControl } from '../shared/ParamControl'
import { Plot } from '../shared/Plot'
import { Presets } from '../shared/Presets'
import { add, angleBetween, cosine, dot, isZero, norm, projection, shadow, subtract, turnFrom, turnTo, type Vec } from './model'

type View = 'sum' | 'difference' | 'dot'
interface State { view: View; u: Vec; v: Vec }

const LIMIT = 10
const RANGE = [-LIMIT, LIMIT] as const
const INITIAL: State = { view: 'sum', u: [3, 4], v: [2, -4] }
const VIEWS = [
  { value: 'sum', label: 'Soma' },
  { value: 'difference', label: 'Diferença' },
  { value: 'dot', label: 'Produto escalar' },
] as const
const PRESETS: readonly { label: string; value: Partial<State> }[] = [
  { label: 'Praça e mercado', value: { view: 'sum', u: [3, 4], v: [2, -4] } },
  { label: 'Sombra no eixo', value: { view: 'dot', u: [3, 4], v: [5, 0] } },
  { label: 'Ângulo reto', value: { view: 'dot', u: [3, 4], v: [4, -3] } },
  { label: 'Vetor nulo', value: { v: [0, 0] } },
]

const inPlane = (v: Vec) => Math.abs(v[0]) <= LIMIT && Math.abs(v[1]) <= LIMIT

function explain({ view, u, v }: State): string {
  const cos = cosine(u, v)
  if (view === 'sum') {
    const sum = add(u, v)
    const separate = norm(u) + norm(v)
    const head = `u + v = ${fmtPair(sum)}, com comprimento ${fmt(norm(sum))}. Os comprimentos separados somam ${fmt(separate)}.`
    const tail = cos === null ? 'Somar o vetor nulo não muda a outra seta.'
      : isZero(sum) ? 'As setas são opostas e de mesmo comprimento: a soma desaparece.'
        : cos > 1 - 1e-9 ? 'Com as setas alinhadas, a soma tem o maior comprimento possível.'
          : cos < -1 + 1e-9 ? 'Com as setas em sentidos opostos, a soma tem o menor comprimento possível.'
            : 'O atalho é mais curto que o caminho pelas duas setas.'
    return `${head} ${tail}${inPlane(sum) ? '' : ' A ponta da soma está fora da área desenhada.'}`
  }
  if (view === 'difference') {
    const difference = subtract(u, v)
    return isZero(difference)
      ? 'u e v são iguais: a diferença é o vetor nulo e a distância entre as pontas é 0.'
      : `u − v = ${fmtPair(difference)} é a seta que sai da ponta de v e chega à ponta de u. O comprimento dela, ${fmt(norm(difference))}, é a distância entre os dois pontos.`
  }
  if (cos === null) return 'O vetor nulo não aponta para lugar nenhum: o produto escalar é 0, e o ângulo e o cosseno não existem, porque a conta dividiria por zero.'
  const product = dot(u, v)
  const size = shadow(u, v) ?? 0
  const head = `A sombra de u sobre v mede ${fmt(Math.abs(size))}${size < 0 ? ', do lado contrário ao de v,' : ''} e v mede ${fmt(norm(v))}. O produto escalar é ${fmt(product)}.`
  if (product === 0) return `${head} As setas estão em ângulo reto: não há sombra.`
  if (cos > 1 - 1e-9) return `${head} As setas apontam para o mesmo lado: com esses comprimentos, é o maior valor possível.`
  if (cos < -1 + 1e-9) return `${head} As setas apontam para lados opostos: com esses comprimentos, é o menor valor possível.`
  return `${head} ${product > 0 ? 'É positivo: as setas apontam para lados parecidos.' : 'É negativo: as setas apontam para lados contrários.'}`
}

function readings({ view, u, v }: State): Reading[] {
  const base = [{ label: 'Comprimento de u', value: fmt(norm(u)) }, { label: 'Comprimento de v', value: fmt(norm(v)) }]
  if (view === 'sum') return [...base, { label: 'u + v', value: fmtPair(add(u, v)) }, { label: 'Comprimento de u + v', value: fmt(norm(add(u, v))) }]
  if (view === 'difference') return [...base, { label: 'u − v', value: fmtPair(subtract(u, v)) }, { label: 'Distância entre u e v', value: fmt(norm(subtract(u, v))) }]
  const angle = angleBetween(u, v)
  return [
    ...base,
    { label: 'u · v', value: fmt(dot(u, v)) },
    { label: 'Sombra de u sobre v', value: fmt(shadow(u, v) ?? NaN) },
    { label: 'Cosseno', value: fmt(cosine(u, v) ?? NaN, 3) },
    { label: 'Ângulo', value: angle === null ? 'indefinido' : `${fmt(angle, 1)}°` },
  ]
}

export default function VetoresLab() {
  const [state, setState] = useState(INITIAL)
  const { view, u, v } = state
  const patch = (next: Partial<State>) => setState((current) => ({ ...current, ...next }))
  const shade = projection(u, v)
  const turn = turnFrom(u, v)

  return (
    <LabFrame
      title="vetores"
      onReset={() => setState(INITIAL)}
      readings={readings(state)}
      message={explain(state)}
      visual={(describedBy) => (
        <Plot
          label={`Plano com as setas u e v e ${view === 'sum' ? 'a soma delas' : view === 'difference' ? 'a diferença entre elas' : 'a sombra de u sobre v'}`}
          describedBy={describedBy}
          xDomain={RANGE}
          yDomain={RANGE}
          height="equal"
          xStep={5}
          yStep={5}
          grid
          centered
          className="max-w-[28rem]"
          overlay={(scale) => (
            <>
              <DragPoint scale={scale} label="Ponta de u" value={u} valueText={fmtPair(u)} limit={RANGE} onMove={(next) => patch({ u: next })} />
              <DragPoint scale={scale} label="Ponta de v" value={v} valueText={fmtPair(v)} limit={RANGE} shape="square" onMove={(next) => patch({ v: next })} />
            </>
          )}
        >
          {(scale) => (
            <>
              {view === 'sum' && (
                <>
                  <Arrow scale={scale} from={u} to={add(u, v)} series={2} width={1.25} />
                  <Arrow scale={scale} to={add(u, v)} series={3} width={3} label="u + v" />
                </>
              )}
              {view === 'difference' && (
                <>
                  <Arrow scale={scale} from={v} to={u} series={3} width={3} />
                  <Label x={scale.x((u[0] + v[0]) / 2) + 8} y={scale.y((u[1] + v[1]) / 2)} anchor="start">u − v</Label>
                </>
              )}
              <Arrow scale={scale} to={u} series={1} label="u" />
              <Arrow scale={scale} to={v} series={2} label="v" />
              {view === 'dot' && shade && (
                <>
                  <Line d={`M${scale.x(u[0])} ${scale.y(u[1])}L${scale.x(shade[0])} ${scale.y(shade[1])}`} series={1} width={1} dash="3 3" />
                  <Line d={`M${scale.x(0)} ${scale.y(0)}L${scale.x(shade[0])} ${scale.y(shade[1])}`} series={3} width={7} dash={null} />
                  {dot(u, v) !== 0 && <Label x={scale.x(shade[0] / 2)} y={scale.y(shade[1] / 2) + 22}>sombra</Label>}
                </>
              )}
            </>
          )}
        </Plot>
      )}
      controls={(
        <>
          <div><Segmented label="O que mostrar" value={view} options={VIEWS} onChange={(next) => patch({ view: next })} /></div>
          <div className="grid gap-x-6 gap-y-3 @md:grid-cols-2 @4xl:grid-cols-1">
            <ParamControl label="u, horizontal" value={u[0]} min={-LIMIT} max={LIMIT} step={0.5} onChange={(x) => patch({ u: [x, u[1]] })} />
            <ParamControl label="u, vertical" value={u[1]} min={-LIMIT} max={LIMIT} step={0.5} onChange={(y) => patch({ u: [u[0], y] })} />
            <ParamControl label="v, horizontal" value={v[0]} min={-LIMIT} max={LIMIT} step={0.5} onChange={(x) => patch({ v: [x, v[1]] })} />
            <ParamControl label="v, vertical" value={v[1]} min={-LIMIT} max={LIMIT} step={0.5} onChange={(y) => patch({ v: [v[0], y] })} />
          </div>
          {turn === null
            ? <p className="text-muted-foreground">v é o vetor nulo: não há seta para girar.</p>
            : <ParamControl label="Girar v: ângulo a partir de u" value={turn} min={0} max={360} step={1} unit="°" digits={1} onChange={(degrees) => patch({ v: turnTo(u, v, degrees) })} />}
          <Presets items={PRESETS} onPick={patch} />
        </>
      )}
    />
  )
}
