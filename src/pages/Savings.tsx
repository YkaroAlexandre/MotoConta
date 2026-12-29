import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { SavingsGoal } from '../types'
import { Button, Card, Empty, Field, Input, Progress, Stat } from '../ui'
import { dateLabel, fmtMoney, parseMoney, sum, todayKey } from '../utils'

export default function Savings() {
  const goals = useLiveQuery(() => db.savings.toArray(), []) ?? []
  const moves = useLiveQuery(() => db.savingsMoves.toArray(), []) ?? []

  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [target, setTarget] = useState('')

  const [openId, setOpenId] = useState<number | null>(null)
  const [moveType, setMoveType] = useState<'in' | 'out'>('in')
  const [moveAmount, setMoveAmount] = useState('')
  const [moveDate, setMoveDate] = useState(todayKey())
  const [moveNote, setMoveNote] = useState('')

  const goalTotal = (id?: number) =>
    id == null
      ? 0
      : sum(
          moves.filter((m) => m.savingsId === id),
          (m) => (m.type === 'in' ? m.amount : -m.amount),
        )

  const totalSaved = sum(goals, (g) => goalTotal(g.id))

  const saveGoal = async () => {
    if (!name.trim()) return
    await db.savings.add({ name: name.trim(), target: parseMoney(target), createdAt: new Date().toISOString() })
    setName('')
    setTarget('')
    setShowForm(false)
  }

  const removeGoal = async (g: SavingsGoal) => {
    if (g.id == null || !confirm(`Excluir "${g.name}" e todo o histórico dele?`)) return
    await db.savings.delete(g.id)
    await db.savingsMoves.where('savingsId').equals(g.id).delete()
    if (openId === g.id) setOpenId(null)
  }

  const toggle = (id: number) => {
    setOpenId(openId === id ? null : id)
    setMoveType('in')
    setMoveAmount('')
    setMoveDate(todayKey())
    setMoveNote('')
  }

  const saveMove = async (savingsId: number) => {
    const a = parseMoney(moveAmount)
    if (a <= 0) return
    await db.savingsMoves.add({
      savingsId,
      type: moveType,
      amount: a,
      date: moveDate,
      note: moveNote.trim() || undefined,
    })
    setMoveAmount('')
    setMoveNote('')
  }

  const removeMove = async (id?: number) => {
    if (id == null || !confirm('Excluir este lançamento?')) return
    await db.savingsMoves.delete(id)
  }

  return (
    <>
      <Card className="grid grid-cols-2 gap-3">
        <Stat label="Total guardado" value={fmtMoney(totalSaved)} tone="up" />
        <Stat label="Objetivos" value={String(goals.length)} />
      </Card>

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full">
          + Novo objetivo / investimento
        </Button>
      ) : (
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-slate-300">Novo objetivo</h2>
          <Field label="Nome">
            <Input
              placeholder="ex.: reserva de emergência, moto nova, CDB"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </Field>
          <Field label="Meta em R$ (opcional)">
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="ex.: 3000,00"
              value={target}
              onChange={(e) => setTarget(e.target.value)}
            />
          </Field>
          <div className="flex gap-2">
            <Button onClick={saveGoal} className="flex-1">
              Salvar
            </Button>
            <Button variant="ghost" onClick={() => setShowForm(false)}>
              Cancelar
            </Button>
          </div>
        </Card>
      )}

      {goals.length === 0 ? (
        <Empty text="Nenhum valor guardado ainda. Crie um objetivo: reserva de emergência, investimento, moto nova…" />
      ) : (
        goals.map((g) => {
          const total = goalTotal(g.id)
          const open = openId === g.id
          const goalMoves = moves
            .filter((m) => m.savingsId === g.id)
            .sort((a, b) => (a.date === b.date ? (b.id ?? 0) - (a.id ?? 0) : a.date < b.date ? 1 : -1))
          return (
            <Card key={g.id} className="space-y-2">
              <button
                className="flex w-full items-center gap-3 text-left"
                onClick={() => g.id != null && toggle(g.id)}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold text-slate-100">{g.name}</div>
                  <div className="text-xs text-slate-500">
                    {g.target > 0
                      ? total >= g.target
                        ? `meta de ${fmtMoney(g.target)} alcançada 🎉`
                        : `meta ${fmtMoney(g.target)} · faltam ${fmtMoney(g.target - total)}`
                      : 'sem meta'}
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <div className={`text-sm font-bold ${total >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                    {fmtMoney(total)}
                  </div>
                  <div className="text-[10px] text-slate-600">{open ? 'fechar ▲' : 'abrir ▼'}</div>
                </div>
              </button>

              {g.target > 0 && <Progress value={Math.max(0, total)} max={g.target} />}

              {open && (
                <div className="space-y-3 border-t border-slate-800 pt-3">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={() => setMoveType('in')}
                      className={`rounded-xl py-2 text-sm font-semibold ${
                        moveType === 'in' ? 'bg-emerald-500 text-emerald-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      + Guardar
                    </button>
                    <button
                      onClick={() => setMoveType('out')}
                      className={`rounded-xl py-2 text-sm font-semibold ${
                        moveType === 'out' ? 'bg-rose-500 text-rose-950' : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      − Retirar
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <Field label="Valor (R$)">
                      <Input
                        type="number"
                        inputMode="decimal"
                        step="0.01"
                        min="0"
                        placeholder="0,00"
                        value={moveAmount}
                        onChange={(e) => setMoveAmount(e.target.value)}
                      />
                    </Field>
                    <Field label="Data">
                      <Input type="date" value={moveDate} onChange={(e) => setMoveDate(e.target.value)} />
                    </Field>
                  </div>

                  <Field label="Observação (opcional)">
                    <Input
                      placeholder="ex.: aporte da semana, rendimento"
                      value={moveNote}
                      onChange={(e) => setMoveNote(e.target.value)}
                    />
                  </Field>

                  <div className="flex gap-2">
                    <Button onClick={() => g.id != null && saveMove(g.id)} className="flex-1">
                      {moveType === 'in' ? 'Guardar' : 'Retirar'}
                    </Button>
                    <Button variant="danger" onClick={() => removeGoal(g)}>
                      Excluir objetivo
                    </Button>
                  </div>

                  {goalMoves.length > 0 && (
                    <div className="divide-y divide-slate-800 border-t border-slate-800">
                      {goalMoves.map((m) => (
                        <div key={m.id} className="flex items-center gap-2 py-2 text-xs">
                          <span className="shrink-0 text-slate-500">{dateLabel(m.date)}</span>
                          <span className="min-w-0 flex-1 truncate text-slate-500">{m.note ?? ''}</span>
                          <span
                            className={`shrink-0 font-semibold ${
                              m.type === 'in' ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {m.type === 'in' ? '+' : '−'} {fmtMoney(m.amount)}
                          </span>
                          <button
                            onClick={() => removeMove(m.id)}
                            className="shrink-0 text-slate-600 active:text-red-400"
                            aria-label="Excluir lançamento"
                          >
                            🗑
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </Card>
          )
        })
      )}
    </>
  )
}
