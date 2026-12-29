import type { Page } from '../App'
import type { Theme } from '../theme'
import { Button, Card, ThemeSwitch } from '../ui'

export default function More({
  nav,
  theme,
  onSelectTheme,
  canInstall,
  onInstall,
}: {
  nav: (p: Page) => void
  theme: Theme
  onSelectTheme: (t: Theme) => void
  canInstall: boolean
  onInstall: () => void
}) {
  const items: { page: Page; icon: string; title: string; desc: string }[] = [
    { page: 'reports', icon: '📊', title: 'Relatórios', desc: 'Gráficos de ganhos, gastos e R$/km' },
    { page: 'settings', icon: '⚙️', title: 'Ajustes e backup', desc: 'Combustível e manutenção, exportar dados' },
  ]

  return (
    <>
      <Card className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm font-bold text-slate-100">Aparência</div>
          <div className="text-xs text-slate-500">Modo claro ou escuro</div>
        </div>
        <ThemeSwitch theme={theme} onSelect={onSelectTheme} />
      </Card>

      {canInstall && (
        <Card className="flex items-center justify-between gap-3 border-emerald-500/40">
          <div className="min-w-0">
            <div className="text-sm font-bold text-slate-100">Instalar o MotoConta</div>
            <div className="text-xs text-slate-400">Vira app com ícone na tela inicial</div>
          </div>
          <Button onClick={onInstall} className="shrink-0">
            Instalar
          </Button>
        </Card>
      )}

      <Card className="divide-y divide-slate-800 p-0">
        {items.map((it) => (
          <button
            key={it.page}
            onClick={() => nav(it.page)}
            className="flex w-full items-center gap-3 px-4 py-4 text-left active:bg-slate-800/50"
          >
            <span className="text-xl">{it.icon}</span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-slate-200">{it.title}</span>
              <span className="block text-xs text-slate-500">{it.desc}</span>
            </span>
            <span className="text-slate-600">→</span>
          </button>
        ))}
      </Card>

      <Card className="space-y-1 text-xs text-slate-500">
        <div className="text-sm font-bold text-slate-300">Como instalar no celular</div>
        <p>
          <b className="text-slate-400">Android (Chrome):</b> menu ⋮ → “Instalar app” ou “Adicionar à tela inicial”.
        </p>
        <p>
          <b className="text-slate-400">iPhone (Safari):</b> botão Compartilhar → “Adicionar à Tela de Início”.
        </p>
        <p className="pt-1 text-slate-600">
          Os dados ficam salvos no seu celular e funcionam sem internet. Faça backups em Ajustes → Backup.
        </p>
      </Card>
    </>
  )
}
