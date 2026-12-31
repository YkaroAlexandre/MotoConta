import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getConfig } from '../db'
import type { Run } from '../types'
import { Button, Card, Empty, Field, Input } from '../ui'
import {
  dateLabel,
  fmtMoney,
  fmtNum,
  fuelCostPerKm,
  parseMoney,
  runKm,
  runPass,
  todayKey,
  weekdayLabel,
} from '../utils'

export default function Runs() {
  const runs = useLiveQuery(() => db.runs.orderBy('date').reverse().toArray(), []) ?? []
  const cfg = useLiveQuery(getConfig)
  const costPerKm = fuelCostPerKm(cfg?.fuelPrice ?? 0, cfg?.kmPerLiter ?? 0) + (cfg?.maintenancePerKm ?? 0)

  const [date, setDate] = useState(todayKey())
  const [gain, setGain] = useState('')
  const [kmStart, setKmStart] = useState('')
  const [kmEnd, setKmEnd] = useState('')
  const [kmStartTouched, setKmStartTouched] = useState(false)
  const [passValue, setPassValue] = useState('')
  const [passMode, setPassMode] = useState<'rs' | 'pct'>('rs')
  const [note, setNote] = useState('')
  const [editId, setEditId] = useState<number | null>(null)

  // Km final da rodada mais recente (rodadas já vêm ordenadas por data desc):
  // vira o km inicial da próxima rodada automaticamente.
  const lastKmEnd = runs.find((r) => r.kmEnd != null)?.kmEnd ?? null
  useEffect(() => {
    if (editId == null && !kmStartTouched && kmStart === '' && lastKmEnd != null) {
      setKmStart(String(lastKmEnd))
    }
  }, [editId, kmStartTouched, kmStart, lastKmEnd])

  const kmStartV = kmStart.trim() === '' ? undefined : parseMoney(kmStart)
  const kmEndV = kmEnd.trim() === '' ? undefined : parseMoney(kmEnd)
  const invalidKm = kmStartV != null && kmEndV != null && kmEndV < kmStartV
  const dist = !invalidKm && kmStartV != null && kmEndV != null ? kmEndV - kmStartV : 0
  const previewPerKm = dist > 0 ? parseMoney(gain) / dist : 0

  // Passe por valor desta rodada: R$ fixo ou % do ganho
  const pv = parseMoney(passValue)
  const passDiscount = pv > 0 ? (passMode === 'pct' ? (parseMoney(gain) * pv) / 100 : pv) : 0

  const reset = () => {
    setDate(todayKey())
    setGain('')
    setKmStart('')
    setKmEnd('')
    setKmStartTouched(false)
    setPassValue('')
    setPassMode('rs')
    setNote('')
    setEditId(null)
  }

  const save = async () => {
    const g = parseMoney(gain)
    if (invalidKm) return
    if (g <= 0 && dist <= 0) return
    const data: Run = { date, gain: g, note: note.trim() || undefined }
    if (kmStartV != null) data.kmStart = kmStartV
    if (kmEndV != null) data.kmEnd = kmEndV
    if (pv > 0) {
      data.passValue = pv
      data.passMode = passMode
    }
    if (editId != null) await db.runs.update(editId, data)
    else await db.runs.add(data)
    if (editId == null && kmEndV != null) {
      // Nova rodada: o km final salvo vira o km inicial da próxima
      setDate(todayKey())
      setGain('')
      setKmStart(String(kmEndV))
      setKmEnd('')
      setKmStartTouched(false)
      setPassValue('')
      setPassMode('rs')
      setNote('')
    } else {
      reset()
    }
  }

  const startEdit = (r: Run) => {
    if (r.id == null) return
    setEditId(r.id)
    setDate(r.date)
    setGain(String(r.gain))
    setKmStart(r.kmStart != null ? String(r.kmStart) : '')
    setKmEnd(r.kmEnd != null ? String(r.kmEnd) : '')
    setPassValue(r.passValue != null ? String(r.passValue) : '')
    setPassMode(r.passMode ?? 'rs')
    setNote(r.note ?? '')
    window.scrollTo(0, 0)
  }

  const remove = async (id?: number) => {
    if (id == null || !confirm('Excluir esta rodada?')) return
    await db.runs.delete(id)
    if (editId === id) reset()
  }

  return (
    <>
      <Card className="space-y-3">
        <h2 className="text-sm font-bold text-slate-300">{editId != null ? 'Editar rodada' : 'Nova rodada'}</h2>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Data">
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Ganho (R$)">
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="0,00"
              value={gain}
              onChange={(e) => setGain(e.target.value)}
            />
          </Field>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Km inicial (odômetro)">
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="ex.: 45210"
              value={kmStart}
              onChange={(e) => {
                setKmStart(e.target.value)
                setKmStartTouched(true)
              }}
            />
          </Field>
          <Field label="Km final (odômetro)">
            <Input
              type="number"
              inputMode="numeric"
              min="0"
              placeholder="ex.: 45242"
              value={kmEnd}
              onChange={(e) => setKmEnd(e.target.value)}
            />
          </Field>
        </div>

        {editId == null && lastKmEnd != null && (
          <div className="-mt-1 text-[11px] text-slate-600">
            Km inicial preenchido com o odômetro da última rodada ({fmtNum(lastKmEnd, 0)}). Ajuste se necessário.
          </div>
        )}

        <div>
          <span className="mb-1 block text-xs font-medium text-slate-400">Passe por valor (opcional)</span>
          <div className="flex gap-2">
            <div className="flex shrink-0 overflow-hidden rounded-xl border border-slate-700">
              <button
                type="button"
                onClick={() => setPassMode('rs')}
                className={`px-3 text-sm font-semibold transition-colors ${
                  passMode === 'rs' ? 'bg-slate-700 text-slate-100' : 'text-slate-500'
                }`}
              >
                R$
              </button>
              <button
                type="button"
                onClick={() => setPassMode('pct')}
                className={`px-3 text-sm font-semibold transition-colors ${
                  passMode === 'pct' ? 'bg-slate-700 text-slate-100' : 'text-slate-500'
                }`}
              >
                %
              </button>
            </div>
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder={passMode === 'pct' ? 'ex.: 15 (do ganho)' : 'ex.: 5,00'}
              value={passValue}
              onChange={(e) => setPassValue(e.target.value)}
            />
          </div>
          {passDiscount > 0 && (
            <div className="mt-1 text-[11px] text-amber-400/90">
              Desconta <b>{fmtMoney(passDiscount)}</b> desta rodada
            </div>
          )}
        </div>

        <Field label="Observação (opcional)">
          <Input placeholder="ex.: centro, app 99" value={note} onChange={(e) => setNote(e.target.value)} />
        </Field>

        {invalidKm && <div className="text-xs text-red-400">O km final precisa ser maior que o km inicial.</div>}
        {dist > 0 && (
          <div className="text-xs text-slate-400">
            Rodou <b className="text-slate-100">{fmtNum(dist, 1)} km</b>
            {previewPerKm > 0 && (
              <>
                {' '}· R$/km: <b className="text-emerald-400">{fmtMoney(previewPerKm)}</b>
              </>
            )}
            {costPerKm > 0 && (
              <>
                {' '}· reserve <b className="text-amber-400">{fmtMoney(dist * costPerKm)}</b> p/ custos
              </>
            )}
          </div>
        )}

        <div className="flex gap-2">
          <Button onClick={save} disabled={invalidKm} className="flex-1">
            {editId != null ? 'Salvar alterações' : 'Salvar rodada'}
          </Button>
          {editId != null && (
            <Button variant="ghost" onClick={reset}>
              Cancelar
            </Button>
          )}
        </div>
      </Card>

      <h2 className="px-1 text-sm font-bold text-slate-300">Histórico</h2>
      {runs.length === 0 ? (
        <Empty text="Nenhuma rodada registrada ainda. Bora trabalhar! 🏍️" />
      ) : (
        <Card className="divide-y divide-slate-800 p-0">
          {runs.map((r) => {
            const d = runKm(r)
            const rp = runPass(r)
            const netGain = r.gain - rp
            return (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3">
                <button className="min-w-0 flex-1 text-left" onClick={() => startEdit(r)}>
                  <div className="text-sm font-semibold text-slate-200">
                    {dateLabel(r.date)}{' '}
                    <span className="text-xs font-normal text-slate-500">({weekdayLabel(r.date)})</span>
                  </div>
                  <div className="truncate text-xs text-slate-500">
                    {d > 0 ? (
                      <>
                        {fmtNum(d, 1)} km · {fmtMoney(r.gain / d)}/km
                        {r.kmStart != null && r.kmEnd != null && (
                          <span className="text-slate-600">
                            {' '}
                            · {fmtNum(r.kmStart, 0)}→{fmtNum(r.kmEnd, 0)}
                          </span>
                        )}
                      </>
                    ) : (
                      'sem km registrados'
                    )}
                    {rp > 0 && <span className="text-amber-400/80"> · passe −{fmtMoney(rp)}</span>}
                    {r.note ? ` · ${r.note}` : ''}
                  </div>
                  {(rp > 0 || (d > 0 && costPerKm > 0)) && (
                    <div className="text-[11px] text-slate-600">
                      {d > 0 && costPerKm > 0 && (
                        <>
                          reserve <span className="font-semibold text-amber-400/90">{fmtMoney(d * costPerKm)}</span> ·
                        </>
                      )}{' '}
                      lucro{' '}
                      <span
                        className={
                          netGain - d * costPerKm >= 0
                            ? 'font-semibold text-emerald-400/90'
                            : 'font-semibold text-red-400/90'
                        }
                      >
                        {fmtMoney(netGain - d * costPerKm)}
                      </span>
                    </div>
                  )}
                </button>
                <div className="shrink-0 text-right text-sm font-bold text-emerald-400">{fmtMoney(r.gain)}</div>
                <button
                  onClick={() => remove(r.id)}
                  className="shrink-0 text-slate-600 active:text-red-400"
                  aria-label="Excluir rodada"
                >
                  🗑
                </button>
              </div>
            )
          })}
        </Card>
      )}
    </>
  )
}
