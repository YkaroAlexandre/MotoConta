import Dexie, { type Table } from 'dexie'
import type {
  Config,
  Entry,
  FixedExpense,
  FixedPayment,
  Installment,
  Pass,
  Run,
  SavingsGoal,
  SavingsMove,
} from './types'

class MotoDB extends Dexie {
  runs!: Table<Run, number>
  entries!: Table<Entry, number>
  installments!: Table<Installment, number>
  fixed!: Table<FixedExpense, number>
  fixedPayments!: Table<FixedPayment, number>
  savings!: Table<SavingsGoal, number>
  savingsMoves!: Table<SavingsMove, number>
  passes!: Table<Pass, number>
  meta!: Table<{ key: string; value: unknown }, string>

  constructor() {
    super('motoconta')
    this.version(1).stores({
      runs: '++id, date',
      entries: '++id, date, type',
      installments: '++id, kind, firstDue',
      fixed: '++id',
      fixedPayments: '++id, fixedId, month',
      meta: 'key',
    })
    this.version(2).stores({
      savings: '++id',
      savingsMoves: '++id, savingsId, date',
    })
    this.version(3).stores({
      passes: '++id, date',
    })
  }
}

export const db = new MotoDB()

export const DEFAULT_CONFIG: Config = { fuelPrice: 0, kmPerLiter: 0, maintenancePerKm: 0 }

export async function getConfig(): Promise<Config> {
  const row = await db.meta.get('config')
  return { ...DEFAULT_CONFIG, ...((row?.value as Config) ?? {}) }
}

export async function saveConfig(config: Config): Promise<void> {
  await db.meta.put({ key: 'config', value: config })
}
