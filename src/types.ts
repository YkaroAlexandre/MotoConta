export interface Run {
  id?: number
  date: string // YYYY-MM-DD
  gain: number
  kmStart?: number // odômetro no início
  kmEnd?: number // odômetro no fim
  km?: number // legado (versões antigas gravavam o km direto)
  passValue?: number // passe por valor desta rodada (R$ ou %, conforme passMode)
  passMode?: 'rs' | 'pct'
  note?: string
}

export type EntryType = 'in' | 'out'

export interface Entry {
  id?: number
  date: string // YYYY-MM-DD
  type: EntryType
  category: string
  amount: number
  note?: string
}

export type InstallmentKind = 'card' | 'financing'

export interface Installment {
  id?: number
  kind: InstallmentKind
  description: string
  total: number
  count: number
  paidCount: number
  firstDue: string // YYYY-MM (mês da 1ª parcela)
  card?: string
  monthly?: number // valor exato da parcela (financiamento com juros); se ausente = total ÷ count
  createdAt: string
}

export interface Pass {
  id?: number
  date: string // YYYY-MM-DD (um passe por dia)
  amount: number
}

export interface FixedExpense {
  id?: number
  description: string
  amount: number
  dueDay: number // dia de vencimento (1-31)
  active: boolean
}

export interface FixedPayment {
  id?: number
  fixedId: number
  month: string // YYYY-MM
  amount: number
  paidAt: string
}

export interface Config {
  fuelPrice: number // R$ por litro (gasolina/etanol)
  kmPerLiter: number // média de consumo da moto (km/L)
  maintenancePerKm: number // R$ por km (óleo, pneu, relação…)
}

export interface SavingsGoal {
  id?: number
  name: string
  target: number // meta em R$ (0 = sem meta)
  createdAt: string
}

export interface SavingsMove {
  id?: number
  savingsId: number
  type: 'in' | 'out' // in = guardar/aportar, out = retirar
  amount: number
  date: string // YYYY-MM-DD
  note?: string
}
