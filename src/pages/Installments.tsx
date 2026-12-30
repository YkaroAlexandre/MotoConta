import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Installment, InstallmentKind } from '../types'
import { Badge, Button, Card, Empty, Field, Input, Progress, Select, Stat } from '../ui'
import {
  addMonths,
  currentMonthKey,
  fmtMoney,
  installmentAmount,
  installmentValue,
  isDueInMonth,
  monthLabel,
  monthsBetween,
  parseMoney,
  sum,
} from '../utils'

function nextMonths(n: number): string[] {
  const cur = currentMonthKey()
  return Array.from({ length: n }, (_, i) => addMonths(cur, i))
}

export default function Installments() {
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? []
  const [showForm, setShowForm] = useState(false)

  const [kind, setKind] = useState<InstallmentKind>('card')
  const [description, setDescription] = useState('')
  const [card, setCard] = useState('')
  const [total, setTotal] = useState('')
  const [monthly, setMonthly] = useState('')
  const [count, setCount] = useState('10')
  const [firstDue, setFirstDue] = useState(currentMonthKey())

  // Financiamento: quando a parcela é informada, ela vale mais que a divisão total ÷ nº
  const m = parseMoney(monthly)
  const useMonthly = kind === 'financing' && m > 0
  const t = parseMoney(total)
  const n = useMonthly && t > 0 ? Math.max(1, Math.ceil(t / m)) : parseInt(count, 10) || 0
  const preview = useMonthly ? m : installmentValue(t, n)

  const reset = () => {
    setDescription('')
    setCard('')
    setTotal('')
    setMonthly('')
    setCount('10')
    setFirstDue(currentMonthKey())
    setShowForm(false)
  }

  const save = async () => {
    if (!description.trim() || n < 1) return
    if (kind === 'financing' ? t <= 0 && m <= 0 : t <= 0) return
    const data: Installment = {
      kind,
      description: description.trim(),
      card: kind === 'card' && card.trim() ? card.trim() : undefined,
      total: t > 0 ? t : n * m,
      count: n,
      paidCount: 0,
      firstDue,
      monthly: useMonthly ? m : undefined,
      createdAt: new Date().toISOString(),
    }
    await db.installments.add(data)
    reset()
  }

  const payOne = async (i: Installment) => {
    if (i.id == null || i.paidCount >= i.count) return
    await db.installments.update(i.id, { paidCount: i.paidCount + 1 })
  }

  const payOff = async (i: Installment) => {
    if (i.id == null) return
    const remaining = (i.count - i.paidCount) * installmentAmount(i)
    if (
      !confirm(
        `Quitar "${i.description}" e marcar as ${i.count - i.paidCount} parcela(s) restantes (${fmtMoney(remaining)}) como pagas?`,
      )
    )
      return
    await db.installments.update(i.id, { paidCount: i.count })
  }

  const remove = async (i: Installment) => {
    if (i.id == null || !confirm(`Excluir "${i.description}"?`)) return
    await db.installments.delete(i.id)
  }

  const month = currentMonthKey()
  const dueNow = sum(
    installments.filter((i) => isDueInMonth(i.firstDue, i.count, month)),
    (i) => installmentAmount(i),
  )
  const remainingTotal = sum(installments, (i) => (i.count - i.paidCount) * installmentAmount(i))

  const nextOffset = (i: Installment) => monthsBetween(i.firstDue, month) - i.paidCount
  const sorted = [...installments].sort((a, b) => {
    const aDone = a.paidCount >= a.count ? 1 : 0
    const bDone = b.paidCount >= b.count ? 1 : 0
    if (aDone !== bDone) return aDone - bDone
    return nextOffset(a) - nextOffset(b)
  })

  return (
    <>
      {installments.length > 0 && (
        <Card className="grid grid-cols-2 gap-3">
          <Stat label={`Devido em ${monthLabel(month)}`} value={fmtMoney(dueNow)} tone="down" />
          <Stat label="Falta pagar (total)" value={fmtMoney(remainingTotal)} />
        </Card>
      )}

      {!showForm ? (
        <Button onClick={() => setShowForm(true)} className="w-full">
          + Nova compra no cartão / financiamento
        </Button>
      ) : (
        <Card className="space-y-3">
          <h2 className="text-sm font-bold text-slate-300">Nova parcela / financiamento</h2>

          <Field label="Tipo">
            <Select value={kind} onChange={(e) => setKind(e.target.value as InstallmentKind)}>
              <option value="card">Cartão de crédito</option>
              <option value="financing">Financiamento</option>
            </Select>
          </Field>

          <Field label="Descrição">
            <Input
              placeholder="ex.: freio da moto, TV da sala"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </Field>

          {kind === 'card' && (
            <Field label="Cartão (opcional)">
              <Input placeholder="ex.: Nubank, Itaú" value={card} onChange={(e) => setCard(e.target.value)} />
            </Field>
          )}

          {kind === 'financing' && (
            <>
              <Field label="Valor da parcela (R$) — opcional">
                <Input
                  type="number"
                  inputMode="decimal"
                  step="0.01"
                  min="0"
                  placeholder="ex.: 850,00 — o valor certo de cada parcela"
                  value={monthly}
                  onChange={(e) => setMonthly(e.target.value)}
                />
              </Field>
              <p className="-mt-1 text-[11px] text-slate-600">
                No financiamento a parcela costuma ser um valor fixo (com juros). Informando ela, o app usa esse
                valor em vez de dividir o total pelo número de parcelas.
              </p>
            </>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Field label="Valor total (R$)">
              <Input
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0"
                placeholder={useMonthly ? 'opcional se souber as parcelas' : '0,00'}
                value={total}
                onChange={(e) => setTotal(e.target.value)}
              />
            </Field>
            <Field label="Nº de parcelas">
              <Input
                type="number"
                inputMode="numeric"
                min="1"
                max="600"
                disabled={useMonthly && t > 0}
                value={useMonthly && t > 0 ? String(n) : count}
                onChange={(e) => setCount(e.target.value)}
                className={useMonthly && t > 0 ? 'opacity-60' : ''}
              />
            </Field>
          </div>

          <Field label="Mês da 1ª parcela">
            <Select value={firstDue} onChange={(e) => setFirstDue(e.target.value)}>
              {nextMonths(13).map((m) => (
                <option key={m} value={m}>
                  {monthLabel(m)}
                </option>
              ))}
            </Select>
          </Field>

          {preview > 0 && n > 0 && (
            <div className="text-xs text-slate-400">
              Vai virar <b className="text-slate-100">{n}x de {fmtMoney(preview)}</b>{' '}
              (total {fmtMoney(useMonthly && t > 0 ? n * m : t)})
            </div>
          )}

          <div className="flex gap-2">
            <Button onClick={save} className="flex-1">
              Salvar
            </Button>
            <Button variant="ghost" onClick={reset}>
              Cancelar
            </Button>
          </div>
        </Card>
      )}

      {installments.length === 0 ? (
        <Empty text="Nenhuma compra parcelada ou financiamento cadastrado." />
      ) : (
        sorted.map((i) => {
          const value = installmentAmount(i)
          const done = i.paidCount >= i.count
          const nextMonth = addMonths(i.firstDue, i.paidCount)
          const overdue = !done && monthsBetween(month, nextMonth) < 0
          const remaining = (i.count - i.paidCount) * value
          return (
            <Card key={i.id} className="space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-100">{i.description}</span>
                    <Badge tone={i.kind === 'card' ? 'amber' : 'slate'}>
                      {i.kind === 'card' ? 'Cartão' : 'Financiamento'}
                    </Badge>
                    {i.card && <span className="text-[11px] text-slate-500">{i.card}</span>}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-400">
                    {i.count}x de {fmtMoney(value)} · total {fmtMoney(i.total)}
                  </div>
                </div>
                <button
                  onClick={() => remove(i)}
                  className="shrink-0 text-slate-600 active:text-red-400"
                  aria-label="Excluir"
                >
                  🗑
                </button>
              </div>

              <Progress value={i.paidCount} max={i.count} />

              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-400">
                  {i.paidCount}/{i.count} pagas
                </span>
                {done ? (
                  <span className="font-semibold text-emerald-400">Quitado ✓</span>
                ) : (
                  <span className={overdue ? 'font-semibold text-red-400' : 'text-slate-400'}>
                    {overdue ? 'Atrasada' : 'Próxima'}: {monthLabel(nextMonth)}
                    {remaining > 0 && <span className="text-slate-500"> · falta {fmtMoney(remaining)}</span>}
                  </span>
                )}
              </div>

              {!done && (
                <div className="flex gap-2 pt-1">
                  <Button onClick={() => payOne(i)} className="flex-1 py-2">
                    Pagar parcela
                  </Button>
                  <Button variant="ghost" onClick={() => payOff(i)} className="py-2">
                    Quitar
                  </Button>
                </div>
              )}
            </Card>
          )
        })
      )}
    </>
  )
}
