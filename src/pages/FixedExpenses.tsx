import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { FixedExpense } from '../types'
import { Badge, Button, Card, Empty, Field, Input, Stat } from '../ui'
import { currentMonthKey, fmtMoney, monthLabel, parseMoney, sum, todayKey } from '../utils'

export default function FixedExpenses() {
  const fixed = useLiveQuery(() => db.fixed.toArray(), []) ?? []
  const payments = useLiveQuery(() => db.fixedPayments.toArray(), []) ?? []
  const month = currentMonthKey()

  const [showForm, setShowForm] = useState(false)
  const [description, setDescription] = useState('')
  const [amount, setAmount] = useState('')
  const [dueDay, setDueDay] = useState('5')

  const active = fixed.filter((f) => f.active)
  const totalActive = sum(active, (f) => f.amount)
  const paidThisMonth = payments.filter((p) => p.month === month)

  const save = async () => {
    const a = parseMoney(amount)
    const day = Math.min(31, Math.max(1, parseInt(dueDay, 10) || 1))
    if (!description.trim() || a <= 0) return
    await db.fixed.add({ description: description.trim(), amount: a, dueDay: day, active: true })
    setDescription('')
    setAmount('')
    setShowForm(false)
  }

  const isPaid = (id?: number) => id != null && payments.some((p) => p.fixedId === id && p.month === month)

  const togglePaid = async (f: FixedExpense) => {
    if (f.id == null) return
    if (isPaid(f.id)) {
      const rec = payments.find((p) => p.fixedId === f.id && p.month === month)
      if (rec?.id != null) await db.fixedPayments.delete(rec.id)
    } else {
      await db.fixedPayments.add({ fixedId: f.id, month, amount: f.amount, paidAt: todayKey() })
    }
  }

  const toggleActive = async (f: FixedExpense) => {
    if (f.id == null) return
    await db.fixed.update(f.id, { active: !f.active })
  }

  const remove = async (f: FixedExpense) => {
    if (f.id == null || !confirm(`Excluir "${f.description}"?`)) return
    await db.fixed.delete(f.id)
  }

  return (
    <>
      <Card className="grid grid-cols-2 gap-3">
        <Stat label={`Total em ${monthLabel(month)}`} value={fmtMoney(totalActive)} tone="down" />
        <Stat label="Pagos no mês" value={`${paidThisMonth.length}/${active.length}`} />
      </Card>

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full">
          + Novo gasto fixo
        </Button>
      ) : (
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-slate-300">Novo gasto fixo</h2>
          <Field label="Descrição">
            <Input
              placeholder="ex.: aluguel, plano de celular, seguro"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor mensal (R$)">
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder="0,00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </Field>
            <Field label="Vence dia">
              <Input
                type="number"
                inputMode="numeric"
                min="1"
                max="31"
                value={dueDay}
                onChange={(e) => setDueDay(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex gap-2">
            <Button onClick={save} className="flex-1">
              Salvar
            </Button>
            <Button variant="ghost" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
          </div>
        </Card>
      )}

      {fixed.length === 0 ? (
        <Empty text="Nenhum gasto fixo cadastrado. Ex.: aluguel, plano, seguro da moto…" />
      ) : (
        <Card className="divide-y divide-slate-800 p-0">
          {fixed.map((f) => {
            const paid = isPaid(f.id)
            return (
              <div key={f.id} className={`flex items-center gap-3 px-4 py-3 ${f.active ? '' : 'opacity-50'}`}>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-200">{f.description}</span>
                    {!f.active && <Badge>pausado</Badge>}
                    {f.active && paid && <Badge tone="emerald">pago</Badge>}
                  </div>
                  <div className="text-xs text-slate-500">
                    {fmtMoney(f.amount)} · vence dia {f.dueDay}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {f.active && (
                    <button
                      onClick={() => togglePaid(f)}
                      className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${
                        paid ? 'bg-emerald-500/15 text-emerald-400' : 'bg-slate-800 text-slate-300'
                      }`}
                    >
                      {paid ? '✓ Pago' : 'Marcar pago'}
                    </button>
                  )}
                  <button
                    onClick={() => toggleActive(f)}
                    className="text-xs text-slate-500 active:text-slate-300"
                  >
                    {f.active ? 'Pausar' : 'Reativar'}
                  </button>
                  <button
                    onClick={() => remove(f)}
                    className="text-slate-600 active:text-red-400"
                    aria-label="Excluir"
                  >
                    🗑
                  </button>
                </div>
              </div>
            )
          })}
        </Card>
      )}
    </>
  )
}
