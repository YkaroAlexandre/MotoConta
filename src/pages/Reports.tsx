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
  addDays,
  addMonths,
  currentMonthKey,
  daysInMonth,
  fmtCompact,
  fmtMoney,
  fmtNum,
  installmentAmount,
  isDueInMonth,
  lastMonthKeys,
  monthLabel,
  monthLabelLong,
  runKm,
  runPass,
  sum,
  todayKey,
  weekDays,
  weekRangeLabel,
  weekStartSunOf,
  weekdayLabel,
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

function Nav({
  label,
  sub,
  onPrev,
  onNext,
  nextDisabled,
  onToday,
  todayLabel,
}: {
  label: string
  sub?: string
  onPrev: () => void
  onNext: () => void
  nextDisabled: boolean
  onToday: () => void
  todayLabel: string
}) {
  const btn = 'rounded-xl bg-slate-800 px-4 py-2 text-sm font-bold text-slate-300 active:bg-slate-700 disabled:opacity-40'
  return (
    <div className="flex items-center justify-between gap-2">
      <button onClick={onPrev} className={btn} aria-label="Anterior">
        ‹
      </button>
      <div className="min-w-0 text-center">
        <div className="truncate text-sm font-bold text-slate-100">{label}</div>
        {sub ? (
          <div className="text-[11px] text-slate-500">{sub}</div>
        ) : (
          <button onClick={onToday} className="text-[11px] font-semibold text-emerald-400">
            {todayLabel}
          </button>
        )}
      </div>
      <button onClick={onNext} disabled={nextDisabled} className={btn} aria-label="Próximo">
        ›
      </button>
    </div>
  )
}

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

  const curMonth = currentMonthKey()
  const curWeek = weekStartSunOf(todayKey())
  const [selMonth, setSelMonth] = useState(curMonth)
  const [selWeek, setSelWeek] = useState(curWeek)

  // ----- Dados de um dia -----
  const dayData = (dk: string) => {
    const dayRuns = runs.filter((r) => r.date === dk)
    const runGain = sum(dayRuns, (r) => r.gain - runPass(r))
    const km = sum(dayRuns, (r) => runKm(r))
    const dayEntries = entries.filter((e) => e.date === dk)
    const ins = sum(
      dayEntries.filter((e) => e.type === 'in'),
      (e) => e.amount,
    )
    const outs = sum(
      dayEntries.filter((e) => e.type === 'out'),
      (e) => e.amount,
    )
    const pass = sum(
      passes.filter((p) => p.date === dk),
      (p) => p.amount,
    )
    return { runGain, km, ins, outs, pass }
  }

  // ----- Semana selecionada (domingo a sábado) -----
  const weekDaysList = weekDays(selWeek)
  const weekData = weekDaysList.map((dk) => {
    const s = dayData(dk)
    return {
      label: weekdayLabel(dk),
      ganhos: s.runGain + s.ins - s.pass,
      gastos: s.outs,
      km: s.km,
      runGain: s.runGain,
      perKm: s.km > 0 ? s.runGain / s.km : 0,
    }
  })
  const wGain = sum(weekData, (w) => w.ganhos)
  const wOut = sum(weekData, (w) => w.gastos)
  const wKm = sum(weekData, (w) => w.km)
  const wRunGain = sum(weekData, (w) => w.runGain)
  const wPerKm = wKm > 0 ? wRunGain / wKm : 0

  // ----- Mês selecionado -----
  const nDays = daysInMonth(selMonth)
  const monthData = Array.from({ length: nDays }, (_, i) => {
    const dk = `${selMonth}-${String(i + 1).padStart(2, '0')}`
    const s = dayData(dk)
    return {
      label: String(i + 1),
      ganhos: s.runGain + s.ins - s.pass,
      gastos: s.outs,
      km: s.km,
      runGain: s.runGain,
    }
  })
  const mGain = sum(monthData, (m) => m.ganhos)
  const mOut = sum(monthData, (m) => m.gastos)
  const mKm = sum(monthData, (m) => m.km)
  const mRunGain = sum(monthData, (m) => m.runGain)
  const mDue = sum(
    installments.filter((i) => isDueInMonth(i.firstDue, i.count, selMonth)),
    (i) => installmentAmount(i),
  )
  const mGastos = mOut + fixedActiveTotal + mDue
  const mSaldo = mGain - mGastos
  const mPerKm = mKm > 0 ? mRunGain / mKm : 0

  // ----- Comparativo últimos 6 meses -----
  const months6 = lastMonthKeys(6).map((mk) => {
    const mkRuns = runs.filter((r) => r.date.startsWith(mk))
    const gain = sum(mkRuns, (r) => r.gain - runPass(r))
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
    const dueMk = sum(
      installments.filter((i) => isDueInMonth(i.firstDue, i.count, mk)),
      (i) => installmentAmount(i),
    )
    const passMk = sum(
      passes.filter((p) => p.date.startsWith(mk)),
      (p) => p.amount,
    )
    const gastos = outs + fixedActiveTotal + dueMk
    return {
      label: monthLabel(mk),
      ganhos: gain + ins - passMk,
      gastos,
      saldo: gain + ins - passMk - gastos,
      km,
    }
  })

  const monthFoot =
    '* Ganhos já descontam o passe da plataforma (diário e por rodada). O gráfico diário mostra os gastos avulsos do extrato; fixos e parcelas entram no total do mês.'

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
          <Nav
            label={weekRangeLabel(selWeek)}
            sub={selWeek === curWeek ? 'semana atual' : undefined}
            onPrev={() => setSelWeek(addDays(selWeek, -7))}
            onNext={() => setSelWeek(addDays(selWeek, 7))}
            nextDisabled={selWeek >= curWeek}
            onToday={() => setSelWeek(curWeek)}
            todayLabel="↩ esta semana"
          />

          <Card className="grid grid-cols-2 gap-3">
            <Stat label="Ganhos na semana" value={fmtMoney(wGain)} tone="up" />
            <Stat label="Gastos avulsos" value={fmtMoney(wOut)} tone="down" />
            <Stat label="Saldo" value={fmtMoney(wGain - wOut)} tone={wGain - wOut >= 0 ? 'up' : 'down'} />
            <Stat label="Média R$/km" value={fmtMoney(wPerKm)} sub={`${fmtNum(wKm, 0)} km na semana`} />
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-bold text-slate-300">Ganhos × gastos por dia</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={weekData} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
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
            <h2 className="mb-2 text-sm font-bold text-slate-300">R$/km por dia</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={weekData} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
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
          <Nav
            label={monthLabelLong(selMonth)}
            sub={selMonth === curMonth ? 'mês atual' : undefined}
            onPrev={() => setSelMonth(addMonths(selMonth, -1))}
            onNext={() => setSelMonth(addMonths(selMonth, 1))}
            nextDisabled={selMonth >= curMonth}
            onToday={() => setSelMonth(curMonth)}
            todayLabel="↩ mês atual"
          />

          <Card className="grid grid-cols-2 gap-3">
            <Stat label="Ganhos no mês" value={fmtMoney(mGain)} tone="up" />
            <Stat label="Gastos" value={fmtMoney(mGastos)} tone="down" />
            <Stat label="Saldo" value={fmtMoney(mSaldo)} tone={mSaldo >= 0 ? 'up' : 'down'} />
            <Stat label="Média R$/km" value={fmtMoney(mPerKm)} sub={`${fmtNum(mKm, 0)} km rodados`} />
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-bold text-slate-300">Ganhos × gastos por dia</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={monthData} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#64748b" strokeOpacity={0.3} />
                <XAxis
                  dataKey="label"
                  tick={axisTick}
                  tickLine={false}
                  axisLine={{ stroke: '#64748b', strokeOpacity: 0.5 }}
                  interval={4}
                />
                <YAxis tick={axisTick} tickFormatter={fmtCompact} width={44} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={tooltipStyle}
                  cursor={{ fill: 'rgba(100, 116, 139, 0.18)' }}
                  formatter={(value) => fmtMoney(Number(value))}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="ganhos" name="Ganhos" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="gastos" name="Gastos" fill="#f43f5e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <p className="mt-2 text-[11px] text-slate-600">{monthFoot}</p>
          </Card>

          <Card>
            <h2 className="mb-2 text-sm font-bold text-slate-300">Comparativo últimos 6 meses</h2>
            <ResponsiveContainer width="100%" height={240}>
              <ComposedChart data={months6} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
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
          </Card>
        </>
      )}
    </>
  )
}
