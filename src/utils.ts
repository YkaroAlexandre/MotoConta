const moneyFmt = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

export function fmtMoney(v: number): string {
  return moneyFmt.format(v || 0)
}

export function fmtCompact(v: number): string {
  const n = v || 0
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(1).replace('.', ',')}k`
  return n.toFixed(0)
}

export function fmtNum(v: number, decimals = 2): string {
  return (v || 0).toFixed(decimals).replace('.', ',')
}

export function parseMoney(s: string | number): number {
  if (typeof s === 'number') return isNaN(s) ? 0 : s
  const n = parseFloat(String(s).trim().replace(',', '.'))
  return isNaN(n) ? 0 : n
}

export function sum<T>(arr: T[], f: (x: T) => number): number {
  return arr.reduce((a, x) => a + (f(x) || 0), 0)
}

// ----- Datas (sempre no fuso local, chaves YYYY-MM-DD / YYYY-MM) -----

export function toDateKey(d: Date): string {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function todayKey(): string {
  return toDateKey(new Date())
}

export function currentMonthKey(): string {
  return todayKey().slice(0, 7)
}

const MONTHS_SHORT = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']

export function monthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return `${MONTHS_SHORT[m - 1]}/${y}`
}

export function addMonths(monthKey: string, n: number): string {
  const [y, m] = monthKey.split('-').map(Number)
  const d = new Date(y, m - 1 + n, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export function monthsBetween(a: string, b: string): number {
  const [y1, m1] = a.split('-').map(Number)
  const [y2, m2] = b.split('-').map(Number)
  return (y2 - y1) * 12 + (m2 - m1)
}

export function dateLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-')
  return y === String(new Date().getFullYear()) ? `${d}/${m}` : `${d}/${m}/${y}`
}

const WEEKDAYS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb']

export function weekdayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return WEEKDAYS[new Date(y, m - 1, d).getDay()]
}

export function weekStartOf(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  const day = (dt.getDay() + 6) % 7 // segunda-feira = 0
  dt.setDate(dt.getDate() - day)
  return toDateKey(dt)
}

/** Início da semana com domingo = primeiro dia. */
export function weekStartSunOf(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  dt.setDate(dt.getDate() - dt.getDay()) // domingo = 0
  return toDateKey(dt)
}

/** Os 7 dias (domingo a sábado) da semana que contém a data. */
export function weekDays(dateKey: string): string[] {
  const start = weekStartSunOf(dateKey)
  const [y, m, d] = start.split('-').map(Number)
  return Array.from({ length: 7 }, (_, i) => toDateKey(new Date(y, m - 1, d + i)))
}

export function addDays(dateKey: string, n: number): string {
  const [y, m, d] = dateKey.split('-').map(Number)
  return toDateKey(new Date(y, m - 1, d + n))
}

export function weekRangeLabel(weekStart: string): string {
  const end = addDays(weekStart, 6)
  return `${dateLabel(weekStart)} a ${dateLabel(end)}`
}

export function daysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number)
  return new Date(y, m, 0).getDate()
}

const MONTHS_FULL = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
]

export function monthLabelLong(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number)
  return `${MONTHS_FULL[m - 1]} de ${y}`
}

/** Comes os inícios de semana (segunda-feira) das últimas n semanas, incluindo a atual. */
export function lastWeekStarts(n: number): string[] {
  const cur = weekStartOf(todayKey())
  const [y, m, d] = cur.split('-').map(Number)
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) out.push(toDateKey(new Date(y, m - 1, d - 7 * i)))
  return out
}

/** Vem os n últimos meses (YYYY-MM), incluindo o atual. */
export function lastMonthKeys(n: number): string[] {
  const cur = currentMonthKey()
  const out: string[] = []
  for (let i = n - 1; i >= 0; i--) out.push(addMonths(cur, -i))
  return out
}

/** Km rodado de uma rodada: km final − km inicial (com fallback p/ registros antigos). */
export function runKm(r: { kmStart?: number; kmEnd?: number; km?: number }): number {
  if (typeof r.kmEnd === 'number' && typeof r.kmStart === 'number') return Math.max(0, r.kmEnd - r.kmStart)
  return r.km ?? 0
}

/** Custo de combustível por km = preço da gasolina ÷ km/L da moto. */
export function fuelCostPerKm(fuelPrice: number, kmPerLiter: number): number {
  return kmPerLiter > 0 ? fuelPrice / kmPerLiter : 0
}

// ----- Financeiro -----

export function installmentValue(total: number, count: number): number {
  return count > 0 ? total / count : 0
}

/** Passe/desconto de uma rodada: valor fixo (R$) ou percentual do ganho (%). */
export function runPass(r: { gain: number; passValue?: number; passMode?: 'rs' | 'pct' }): number {
  if (!r.passValue || r.passValue <= 0) return 0
  return r.passMode === 'pct' ? (r.gain * r.passValue) / 100 : r.passValue
}

/** Valor da parcela: usa o informado pelo usuário (financiamento) ou calcula total ÷ nº de parcelas. */
export function installmentAmount(i: { total: number; count: number; monthly?: number }): number {
  return i.monthly && i.monthly > 0 ? i.monthly : installmentValue(i.total, i.count)
}

export function isDueInMonth(firstDue: string, count: number, month: string): boolean {
  const k = monthsBetween(firstDue, month)
  return k >= 0 && k < count
}
