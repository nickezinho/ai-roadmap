const number = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 2 })
export const formatNumber = (n: number) => number.format(n)

/** 0 a 1 para percentual, arredondado para baixo. O épsilon corrige 0,29 * 100 = 28,999… */
export const percent = (ratio: number) => Math.floor(Math.min(1, Math.max(0, ratio)) * 100 + 1e-9)

export const pad2 = (n: number) => String(n).padStart(2, '0')
export const plural = (n: number, one: string, many: string) => `${formatNumber(n)} ${n === 1 ? one : many}`

export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

const date = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', year: 'numeric' })
const time = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' })
const day = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short', timeZone: 'UTC' })
const safe = (f: Intl.DateTimeFormat, iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : f.format(d)
}
export const formatDate = (iso: string) => safe(date, iso)
export const formatTime = (iso: string) => safe(time, iso)
/** Data sem hora (`AAAA-MM-DD`), já no fuso do perfil: não converter. */
export const formatDay = (iso: string) => safe(day, iso.slice(0, 10))

export const joinList = (items: string[]) =>
  items.length < 2 ? (items[0] ?? '') : `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`

export const normalize = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()

/** Aceita "1,5", "1.5" e "-2". Devolve null se não for número. */
export function parseDecimal(text: string): number | null {
  const t = text.trim().replace('−', '-')
  if (!/^[+-]?(\d+([.,]\d*)?|[.,]\d+)(e[+-]?\d+)?$/i.test(t)) return null
  const n = Number(t.replace(',', '.'))
  return Number.isFinite(n) ? n : null
}
