import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db'
import type { Entry, EntryType } from '../types'
import { Badge, Button, Card, Empty, Field, Input, Select } from '../ui'
import { dateLabel, fmtMoney, parseMoney, todayKey, weekdayLabel } from '../utils'

const CATS: Record<EntryType, string[]> = {
  in: ['Salário', 'Gorjeta', 'Bônus', 'Vendas', 'Reembolso', 'Ajuste de saldo', 'Outro'],
  out: [
    'Alimentação',
    'Transporte',
    'Moradia',
    'Contas',
    'Saúde',
    'Educação',
    'Lazer',
    'Igreja',
    'Presentes',
    'Manutenção',
    'Vestuário',
    'Outro',
  ],
}

type Filter = 'all' | EntryType

export default function Entries() {
  const entries = useLiveQuery(() => db.entries.orderBy('date').reverse().toArray(), []) ?? []
  const [filter, setFilter] = useState<Filter>('all')

  const [type, setType] = useState<EntryType>('out')
  const [date, setDate] = useState(todayKey())
  const [category, setCategory] = useState(CATS.out[0])
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [editId, setEditId] = useState<number | null>(null)

  const changeType = (t: EntryType) => {
    setType(t)
    setCategory(CATS[t][0])
  }

  const reset = () => {
    setAmount('')
    setNote('')
    setEditId(null)
    setDate(todayKey())
  }

  const save = async () => {
    const a = parseMoney(amount)
    if (a <= 0) return
    const data: Entry = { date, type, category, amount: a, note: note.trim() || undefined }
    if (editId != null) await db.entries.update(editId, data)
    else await db.entries.add(data)
    reset()
  }

  const startEdit = (e: Entry) => {
    if (e.id == null) return
    setEditId(e.id)
    setType(e.type)
    setCategory(e.category)
    setDate(e.date)
    setAmount(String(e.amount))
    setNote(e.note ?? '')
    window.scrollTo(0, 0)
  }

  const remove = async (id?: number) => {
    if (id == null || !confirm('Excluir este lançamento?')) return
    await db.entries.delete(id)
    if (editId === id) reset()
  }

  const visible = entries.filter((e) => filter === 'all' || e.type === filter)

  return (
    <>
      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-slate-300">{editId != null ? 'Editar lançamento' : 'Novo lançamento'}</h2>

        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => changeType('in')}
            className={`rounded-xl py-2.5 text-sm font-semibold ${
              type === 'in' ? 'bg-emerald-500 text-emerald-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            ↑ Entrada
          </button>
          <button
            onClick={() => changeType('out')}
            className={`rounded-xl py-2.5 text-sm font-semibold ${
              type === 'out' ? 'bg-rose-500 text-rose-950' : 'bg-slate-800 text-slate-400'
            }`}
          >
            ↓ Saída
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
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </Field>
          <Field label="Data">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Categoria">
            <Select value={category} onChange={(e) => setCategory(e.target.value)}>
              {(CATS[type].includes(category) ? CATS[type] : [category, ...CATS[type]]).map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Observação (opcional)">
            <Input placeholder="detalhes..." value={note} onChange={(e) => setNote(e.target.value)} />
          </Field>
        </div>

        <div className="flex gap-2">
          <Button onClick={save} className="flex-1">
            {editId != null ? 'Salvar alterações' : 'Salvar lançamento'}
          </Button>
          {editId != null && (
            <Button variant="ghost" onClick={reset}>
              Cancelar
            </Button>
          )}
        </div>
      </Card>

      <div className="flex gap-2">
        {(['all', 'in', 'out'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
              filter === f ? 'bg-slate-200 text-slate-900' : 'bg-slate-800 text-slate-400'
            }`}
          >
            {f === 'all' ? 'Todos' : f === 'in' ? 'Entradas' : 'Saídas'}
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Empty text="Nenhum lançamento aqui ainda." />
      ) : (
        <Card className="divide-y divide-slate-800 p-0">
          {visible.map((e) => (
            <div key={e.id} className="flex items-center gap-3 px-4 py-3">
              <button className="min-w-0 flex-1 text-left" onClick={() => startEdit(e)}>
                <div className="flex items-center gap-2">
                  <Badge tone={e.type === 'in' ? 'emerald' : 'red'}>{e.category}</Badge>
                  <span className="text-xs text-slate-500">
                    {dateLabel(e.date)} ({weekdayLabel(e.date)})
                  </span>
                </div>
                {e.note && <div className="mt-0.5 truncate text-xs text-slate-500">{e.note}</div>}
              </button>
              <div className={`shrink-0 text-sm font-bold ${e.type === 'in' ? 'text-emerald-400' : 'text-rose-400'}`}>
                {e.type === 'in' ? '+' : '−'} {fmtMoney(e.amount)}
              </div>
              <button
                onClick={() => remove(e.id)}
                className="shrink-0 text-slate-600 active:text-red-400"
                aria-label="Excluir lançamento"
              >
                🗑
              </button>
            </div>
          ))}
        </Card>
      )}
    </>
  )
}
