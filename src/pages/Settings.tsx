import { useEffect, useRef, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, getConfig, saveConfig } from '../db'
import { Button, Card, Field, Input, ThemeSwitch } from '../ui'
import type { Theme } from '../theme'
import { fuelCostPerKm, fmtMoney, parseMoney, todayKey } from '../utils'

export default function Settings({ theme, onSelectTheme }: { theme: Theme; onSelectTheme: (t: Theme) => void }) {
  const cfg = useLiveQuery(getConfig)
  const [fuelPrice, setFuelPrice] = useState('')
  const [kmPerLiter, setKmPerLiter] = useState('')
  const [maint, setMaint] = useState('')
  const [saved, setSaved] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const fuelCostPreview = fuelCostPerKm(parseMoney(fuelPrice), parseMoney(kmPerLiter))

  useEffect(() => {
    if (!cfg) return
    setFuelPrice(cfg.fuelPrice ? String(cfg.fuelPrice) : '')
    setKmPerLiter(cfg.kmPerLiter ? String(cfg.kmPerLiter) : '')
    setMaint(cfg.maintenancePerKm ? String(cfg.maintenancePerKm) : '')
  }, [cfg])

  const save = async () => {
    await saveConfig({
      fuelPrice: parseMoney(fuelPrice),
      kmPerLiter: parseMoney(kmPerLiter),
      maintenancePerKm: parseMoney(maint),
    })
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const exportBackup = async () => {
    const data = {
      app: 'MotoConta',
      version: 1,
      exportedAt: new Date().toISOString(),
      runs: await db.runs.toArray(),
      entries: await db.entries.toArray(),
      installments: await db.installments.toArray(),
      fixed: await db.fixed.toArray(),
      fixedPayments: await db.fixedPayments.toArray(),
      savings: await db.savings.toArray(),
      savingsMoves: await db.savingsMoves.toArray(),
      passes: await db.passes.toArray(),
      meta: await db.meta.toArray(),
    }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `motoconta-backup-${todayKey()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const restore = async (file: File) => {
    try {
      const data = JSON.parse(await file.text())
      if (!data || !Array.isArray(data.runs) || !Array.isArray(data.entries)) throw new Error('invalid')
      if (!confirm('ATENÇÃO: isso vai SUBSTITUIR todos os dados atuais deste aparelho pelo backup. Continuar?'))
        return
      await db.transaction('rw', db.tables, async () => {
        await Promise.all(db.tables.map((t) => t.clear()))
        if (Array.isArray(data.runs)) await db.runs.bulkPut(data.runs)
        if (Array.isArray(data.entries)) await db.entries.bulkPut(data.entries)
        if (Array.isArray(data.installments)) await db.installments.bulkPut(data.installments)
        if (Array.isArray(data.fixed)) await db.fixed.bulkPut(data.fixed)
        if (Array.isArray(data.fixedPayments)) await db.fixedPayments.bulkPut(data.fixedPayments)
        if (Array.isArray(data.savings)) await db.savings.bulkPut(data.savings)
        if (Array.isArray(data.savingsMoves)) await db.savingsMoves.bulkPut(data.savingsMoves)
        if (Array.isArray(data.passes)) await db.passes.bulkPut(data.passes)
        if (Array.isArray(data.meta)) await db.meta.bulkPut(data.meta)
      })
      alert('Backup restaurado com sucesso!')
    } catch {
      alert('Não foi possível ler o arquivo de backup.')
    }
  }

  return (
    <>
      <Card className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-100">Aparência</h2>
          <p className="text-xs text-slate-500">Modo claro ou escuro</p>
        </div>
        <ThemeSwitch theme={theme} onSelect={onSelectTheme} />
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-300">Custos por km</h2>
          <p className="text-xs text-slate-500">Usados para calcular sua margem real por km no painel.</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Preço da gasolina (R$/L)">
            <Input
              type="number"
              inputMode="decimal"
              step="0.01"
              min="0"
              placeholder="ex.: 6,20"
              value={fuelPrice}
              onChange={(e) => setFuelPrice(e.target.value)}
            />
          </Field>
          <Field label="Consumo da moto (km/L)">
            <Input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              placeholder="ex.: 35"
              value={kmPerLiter}
              onChange={(e) => setKmPerLiter(e.target.value)}
            />
          </Field>
        </div>

        {fuelCostPreview > 0 && (
          <div className="text-xs text-slate-400">
            Combustível: <b className="text-emerald-400">{fmtMoney(fuelCostPreview)}/km</b>{' '}
            <span className="text-slate-600">(calculado automaticamente)</span>
          </div>
        )}

        <Field label="Manutenção (R$/km)">
          <Input
            type="number"
            inputMode="decimal"
            step="0.01"
            min="0"
            placeholder="ex.: 0,15"
            value={maint}
            onChange={(e) => setMaint(e.target.value)}
          />
        </Field>
        <p className="-mt-1 text-[11px] text-slate-600">
          Sua estimativa por km para troca de óleo, pneus, relação, pastilha de freio…
        </p>

        <Button onClick={save} className="w-full">
          {saved ? 'Salvo ✓' : 'Salvar custos'}
        </Button>
      </Card>

      <Card className="space-y-3">
        <div>
          <h2 className="text-sm font-bold text-slate-300">Backup dos dados</h2>
          <p className="text-xs text-slate-500">
            Seus dados ficam salvos só neste navegador. Faça backup antes de limpar dados ou trocar de aparelho.
          </p>
        </div>
        <Button variant="ghost" onClick={exportBackup} className="w-full">
          ⬇ Baixar backup (JSON)
        </Button>
        <Button variant="outline" onClick={() => fileRef.current?.click()} className="w-full">
          ⬆ Restaurar backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0]
            if (f) restore(f)
            e.target.value = ''
          }}
        />
      </Card>

      <Card className="space-y-1 text-xs text-slate-500">
        <h2 className="text-sm font-bold text-slate-300">Como instalar no celular</h2>
        <p>
          <b className="text-slate-400">Android (Chrome):</b> menu ⋮ → “Instalar app” ou “Adicionar à tela inicial”.
        </p>
        <p>
          <b className="text-slate-400">iPhone (Safari):</b> botão Compartilhar → “Adicionar à Tela de Início”.
        </p>
      </Card>

      <p className="pb-2 text-center text-[11px] text-slate-500">MotoConta v1.0 — funciona offline, dados no aparelho</p>
    </>
  )
}
