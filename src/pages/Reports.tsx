import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { db } from '../db'
import { Card, Stat } from '../ui'
import {
  dateLabel,
  fmtCompact,
  fmtMoney,
  fmtNum,
  isDueInMonth,
  installmentAmount,
  lastMonthKeys,
  lastWeekStarts,
  monthLabel,
  runKm,
  sum,
  weekStartOf,
} from '../utils'

const tooltipStyle = {
  backgroundColor: '#0f172a',
  border: '1px solid #334155',
  borderRadius: 12,
  fontSize: 12,
  color: '#e2e8f0',
}

const axisTick = { fontSize: 10, fill: '#94a3b8' }

type Range = 'week' | 'month'

export default function Reports() {
  const [range, setRange] = useState<Range>('month')
  const runs = useLiveQuery(() => db.runs.toArray(), []) ?? []
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? []
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? []
  const fixed = useLiveQuery(() => db.fixed.toArray(), []) ?? []
  const passes = useLiveQuery(() => db.passes.toArray(), []) ?? []

  const fixedActiveTotal = sum(
    fixed.filter((f) => f.active),
    (f) => f.amount,
  )

  // ----- Semanas (últimas 8, incluindo a atual) -----
  const weeks = lastWeekStarts(8).map((wk) => {
    const wkRuns = runs.filter((r) => weekStartOf(r.date) === wk)
    const gain = sum(wkRuns, (r) => r.gain)
    const km = sum(wkRuns, (r) => runKm(r))
    const wkEntries = entries.filter((e) => weekStartOf(e.date) === wk)
    const ins = sum(
      wkEntries.filter((e) => e.type === 'in'),
      (e) => e.amount,
    )
    const outs = sum(
      wkEntries.filter((e) => e.type === 'out'),
      (e) => e.amount,
    )
    const passWk = sum(
      passes.filter((p) => weekStartOf(p.date) === wk),
      (p) => p.amount,
    )
    return {
      label: dateLabel(wk),
      ganhos: gain + ins - passWk,
      gastos: outs,
      saldo: gain + ins - passWk - outs,
      km,
      perKm: km > 0 ? gain / km : 0,
    }
  })

  const wGanhos = sum(weeks, (w) => w.ganhos)
  const wGastos = sum(weeks, (w) => w.gastos)
  const wKm = sum(weeks, (w) => w.km)
  const wPerKm = wKm > 0 ? wGanhos / wKm : 0

  // ----- Meses (últimos 6, incluindo o atual) -----
  const months = lastMonthKeys(6).map((mk) => {
    const mkRuns = runs.filter((r) => r.date.startsWith(mk))
    const gain = sum(mkRuns, (r) => r.gain)
    const km = sum(mkRuns, (r) => runKm(r))
    const mkEntries = entries.filter((e) => e.date.startsWith(mk))
    const ins = sum(
      mkEntries.filter((e) => e.type === 'in'),
      (e) => e.amount,
    )
    const outs = sum(
      mkEntries.filter((e) => e.type === 'out'),
      (e) => e.amount,
    )
    const due = sum(
      installments.filter((i) => isDueInMonth(i.firstDue, i.count, mk)),
      (i) => installmentAmount(i),
    )
    const passMk = sum(
      passes.filter((p) => p.date.startsWith(mk)),
      (p) => p.amount,
    )
    const gastos = outs + fixedActiveTotal + due
    return {
      label: monthLabel(mk),
      ganhos: gain + ins - passMk,
      gastos,
      saldo: gain + ins - passMk - gastos,
      km,
    }
  })

  const mGanhos = sum(months, (m) => m.ganhos)
  const mGastos = sum(months, (m) => m.gastos)
  const mSaldo = sum(months, (m) => m.saldo)
  const mKm = sum(months, (m) => m.km)

  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <button
          onClick={() => setRange('week')}
          className={`rounded-xl py-2.5 text-sm font-semibold ${
            range === 'week' ? 'bg-emerald-500 text-emerald-950' : 'bg-slate-800 text-slate-400'
          }`}
        >
          Por semana
        </button>
        <button
          onClick={() => setRange('month')}
          className={`rounded-xl py-2.5 text-sm font-semibold ${
            range === 'month' ? 'bg-emerald-500 text-emerald-950' : 'bg-slate-800 text-slate-400'
          }`}
        >
          Por mês
        </button>
      </div>

      {range === 'week' ? (
        <>
          <Card className="grid grid-cols-2 gap-3">
            <Stat label="Ganhos (8 sem.)" value={fmtMoney(wGanhos)} tone="up" />
            <Stat label="Gastos (8 sem.)" value={fmtMoney(wGastos)} tone="down" />
            <Stat label="Saldo" value={fmtMoney(wGanhos - wGastos)} tone={wGanhos - wGastos >= 0 ? 'up' : 'down'} />
            <Stat label="Média R$/km" value={fmtMoney(wPerKm)} sub={`${fmtNum(wKm, 0)} km no período`} />
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-bold text-slate-300">Ganhos × gastos por semana</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={weeks} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" strokeOpacity={0.3} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: '#64748b', strokeOpacity: 0.5 }} />
                <YAxis tick={axisTick} tickFormatter={fmtCompact} width={44} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: 'rgba(100, 116, 139, 0.18)' }}
                  formatter={(value) => fmtMoney(Number(value))}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="ganhos" name="Ganhos" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-bold text-slate-300">R$/km por semana</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={weeks} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" strokeOpacity={0.3} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: '#64748b', strokeOpacity: 0.5 }} />
                <YAxis
                  tick={axisTick}
                  tickFormatter={(v) => fmtNum(Number(v), 0)}
                  width={44}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: 'rgba(100, 116, 139, 0.18)' }}
                  formatter={(value) => `${fmtMoney(Number(value))}/km`}
                />
                <Bar dataKey="perKm" name="R$/km" fill="#38bdf8" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </>
      ) : (
        <>
          <Card className="grid grid-cols-2 gap-3">
            <Stat label="Ganhos (6 meses)" value={fmtMoney(mGanhos)} tone="up" />
            <Stat label="Gastos (6 meses)" value={fmtMoney(mGastos)} tone="down" />
            <Stat
              label="Saldo"
              value={fmtMoney(mSaldo)}
              tone={mSaldo >= 0 ? 'up' : 'down'}
              sub={`${fmtNum(mKm, 0)} km rodados`}
            />
            <Stat label="Média R$/km" value={fmtMoney(mKm > 0 ? mGanhos / mKm : 0)} />
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-bold text-slate-300">Ganhos × gastos × saldo por mês</h2>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={months} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" strokeOpacity={0.3} />
                <XAxis dataKey="label" tick={axisTick} tickLine={false} axisLine={{ stroke: '#64748b', strokeOpacity: 0.5 }} />
                <YAxis tick={axisTick} tickFormatter={fmtCompact} width={44} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: 'rgba(100, 116, 139, 0.18)' }}
                  formatter={(value) => fmtMoney(Number(value))}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="ganhos" name="Ganhos" fill="#10b981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Line dataKey="saldo" name="Saldo" stroke="#fbbf24" strokeWidth={2} dot={{ r: 3 }} />
              </ComposedChart>
            </ResponsiveContainer>
            <p className="mt-2 text-[11px] text-slate-600">
              * Ganhos já estão líquidos do passe da plataforma. Gastos mensais incluem lançamentos avulsos,
              parcelas que vencem no mês e o valor atual dos gastos fixos.
            </p>
          </Card>
        </>
      )}
    </>
  )
}
