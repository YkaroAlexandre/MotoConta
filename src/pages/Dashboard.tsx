import { useLiveQuery } from 'dexie-react-hooks'
import type { Page } from '../App'
import { db, getConfig } from '../db'
import { Button, Card, Stat } from '../ui'
import {
  currentMonthKey,
  fmtMoney,
  fmtNum,
  fuelCostPerKm,
  isDueInMonth,
  installmentAmount,
  monthLabel,
  runKm,
  runPass,
  sum,
  todayKey,
} from '../utils'

export default function Dashboard({ nav }: { nav: (p: Page) => void }) {
  const runs = useLiveQuery(() => db.runs.toArray(), []) ?? []
  const entries = useLiveQuery(() => db.entries.toArray(), []) ?? []
  const installments = useLiveQuery(() => db.installments.toArray(), []) ?? []
  const fixed = useLiveQuery(() => db.fixed.toArray(), []) ?? []
  const fixedPayments = useLiveQuery(() => db.fixedPayments.toArray(), []) ?? []
  const savingsMoves = useLiveQuery(() => db.savingsMoves.toArray(), []) ?? []
  const passes = useLiveQuery(() => db.passes.toArray(), []) ?? []
  const cfg = useLiveQuery(getConfig)

  const today = todayKey()
  const month = currentMonthKey()

  // ----- Hoje -----
  const runsToday = runs.filter((r) => r.date === today)
  const gainToday = sum(runsToday, (r) => r.gain)
  const kmToday = sum(runsToday, (r) => runKm(r))
  const perKmToday = kmToday > 0 ? gainToday / kmToday : 0
  const extraToday = sum(
    entries.filter((e) => e.date === today && e.type === 'in'),
    (e) => e.amount,
  )
  const passToday = sum(
    passes.filter((p) => p.date === today),
    (p) => p.amount,
  )
  const runPassToday = sum(runsToday, (r) => runPass(r))
  const passTotalToday = passToday + runPassToday
  const costPerKm = fuelCostPerKm(cfg?.fuelPrice ?? 0, cfg?.kmPerLiter ?? 0) + (cfg?.maintenancePerKm ?? 0)
  const marginToday = kmToday > 0 ? perKmToday - costPerKm : 0

  // ----- Este mês -----
  const gainMonth = sum(
    runs.filter((r) => r.date.startsWith(month)),
    (r) => r.gain,
  )
  const kmMonth = sum(
    runs.filter((r) => r.date.startsWith(month)),
    (r) => runKm(r),
  )
  const inMonth = sum(
    entries.filter((e) => e.date.startsWith(month) && e.type === 'in'),
    (e) => e.amount,
  )
  const outMonth = sum(
    entries.filter((e) => e.date.startsWith(month) && e.type === 'out'),
    (e) => e.amount,
  )
  const fixedMonth = sum(
    fixed.filter((f) => f.active),
    (f) => f.amount,
  )
  const dueMonth = sum(
    installments.filter((i) => isDueInMonth(i.firstDue, i.count, month)),
    (i) => installmentAmount(i),
  )
  const passMonth = sum(
    passes.filter((p) => p.date.startsWith(month)),
    (p) => p.amount,
  )
  const runPassMonth = sum(
    runs.filter((r) => r.date.startsWith(month)),
    (r) => runPass(r),
  )
  const balanceMonth = gainMonth + inMonth - passMonth - runPassMonth - outMonth - fixedMonth - dueMonth

  // ----- Quanto guardar dos ganhos (combustível + manutenção das rodadas) -----
  const fuelPerKm = fuelCostPerKm(cfg?.fuelPrice ?? 0, cfg?.kmPerLiter ?? 0)
  const maintPerKm = cfg?.maintenancePerKm ?? 0
  const fuelMonth = kmMonth * fuelPerKm
  const maintMonth = kmMonth * maintPerKm
  const reserveMonth = fuelMonth + maintMonth
  const realProfitMonth = gainMonth - reserveMonth
  const reservePer100 = gainMonth > 0 ? (reserveMonth / gainMonth) * 100 : 0

  // ----- Saldo total -----
  const totalSaved = sum(savingsMoves, (m) => (m.type === 'in' ? m.amount : -m.amount))
  const paidInstallments = sum(installments, (i) => i.paidCount * installmentAmount(i))
  const paidFixed = sum(fixedPayments, (p) => p.amount)
  const totalBalance =
    sum(runs, (r) => r.gain) +
    sum(
      entries.filter((e) => e.type === 'in'),
      (e) => e.amount,
    ) -
    sum(
      entries.filter((e) => e.type === 'out'),
      (e) => e.amount,
    ) -
    sum(passes, (p) => p.amount) -
    sum(runs, (r) => runPass(r)) -
    paidInstallments -
    paidFixed

  return (
    <>
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="text-xs text-slate-400">Ganho de hoje</div>
            <div className="text-3xl font-extrabold text-emerald-400">
              {fmtMoney(gainToday + extraToday - passTotalToday)}
            </div>
            {extraToday > 0 && (
              <div className="text-[11px] text-slate-500">inclui {fmtMoney(extraToday)} em outras entradas</div>
            )}
            {passTotalToday > 0 && (
              <div className="text-[11px] text-amber-400/90">− {fmtMoney(passTotalToday)} de passe da plataforma</div>
            )}
          </div>
          <div className="shrink-0 text-right text-xs text-slate-400">
            {kmToday > 0 ? (
              <>
                <div>{fmtNum(kmToday, 1)} km</div>
                <div className="text-sm font-bold text-slate-100">{fmtMoney(perKmToday)}/km</div>
              </>
            ) : (
              <div className="text-slate-600">sem rodadas</div>
            )}
          </div>
        </div>
        {kmToday > 0 && (
          <div className="mt-3 border-t border-slate-800 pt-2 text-xs text-slate-400">
            Margem real:{' '}
            <b className={marginToday >= 0 ? 'text-emerald-400' : 'text-red-400'}>{fmtMoney(marginToday)}/km</b>{' '}
            <span className="text-slate-600">(após combustível e manutenção)</span>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-3 gap-2">
        <Button onClick={() => nav('runs')}>+ Rodada</Button>
        <Button variant="ghost" onClick={() => nav('entries')}>
          + Gasto
        </Button>
        <Button variant="ghost" onClick={() => nav('installments')}>
          Parcelas
        </Button>
      </div>

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-300">Este mês ({monthLabel(month)})</h2>
          {kmMonth > 0 && <span className="text-xs text-slate-500">{fmtNum(kmMonth, 0)} km</span>}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Receitas" value={fmtMoney(gainMonth + inMonth - passMonth - runPassMonth)} tone="up" />
          <Stat label="Gastos" value={fmtMoney(outMonth + fixedMonth + dueMonth)} tone="down" />
          <Stat label="Saldo" value={fmtMoney(balanceMonth)} tone={balanceMonth >= 0 ? 'up' : 'down'} />
        </div>
        <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-slate-800 pt-2 text-[11px] text-slate-500">
          <span>Avulsos: {fmtMoney(outMonth)}</span>
          <span>Fixos: {fmtMoney(fixedMonth)}</span>
          <span>Parcelas: {fmtMoney(dueMonth)}</span>
          {passMonth + runPassMonth > 0 && (
            <span className="text-amber-400/80">Passe: {fmtMoney(passMonth + runPassMonth)}</span>
          )}
        </div>
      </Card>

      {(costPerKm > 0 || kmMonth > 0) && (
        <Card className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-300">💰 Quanto guardar dos ganhos</h2>
            {reservePer100 > 0 && (
              <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-400">
                a cada R$ 100, guarde R$ {fmtNum(reservePer100, 0)}
              </span>
            )}
          </div>

          {costPerKm <= 0 ? (
            <div className="text-xs text-slate-500">
              Cadastre o preço da gasolina, o consumo da moto e a manutenção para o app calcular quanto guardar de
              cada rodada.
              <button onClick={() => nav('settings')} className="ml-1 font-semibold text-emerald-400">
                Configurar →
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <Stat label="⛽ Combustível" value={fmtMoney(fuelMonth)} />
                <Stat label="🔧 Manutenção" value={fmtMoney(maintMonth)} />
              </div>
              <div className="flex items-center justify-between gap-2 border-t border-slate-800 pt-2 text-xs">
                <span className="text-slate-400">Total a guardar em {monthLabel(month)}</span>
                <span className="text-sm font-bold text-amber-400">{fmtMoney(reserveMonth)}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Das suas rodadas, sobra{' '}
                <b className={realProfitMonth >= 0 ? 'text-emerald-400' : 'text-red-400'}>
                  {fmtMoney(realProfitMonth)}
                </b>{' '}
                de lucro real no bolso.
              </div>
            </>
          )}
        </Card>
      )}

      <Card className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-xs text-slate-400">Saldo total</div>
          <div className={`text-2xl font-extrabold ${totalBalance >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {fmtMoney(totalBalance)}
          </div>
          <div className="text-[11px] text-slate-600">tudo que entrou e saiu até aqui</div>
          {totalSaved > 0 && (
            <button onClick={() => nav('savings')} className="mt-1 text-[11px] font-semibold text-emerald-400/90">
              🏦 {fmtMoney(totalSaved)} guardados em objetivos →
            </button>
          )}
        </div>
        <button onClick={() => nav('reports')} className="shrink-0 text-sm font-semibold text-emerald-400">
          relatórios →
        </button>
      </Card>
    </>
  )
}
