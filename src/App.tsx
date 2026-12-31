import { useEffect, useState } from 'react'
import Dashboard from './pages/Dashboard'
import Entries from './pages/Entries'
import FixedExpenses from './pages/FixedExpenses'
import Installments from './pages/Installments'
import More from './pages/More'
import Reports from './pages/Reports'
import Runs from './pages/Runs'
import Savings from './pages/Savings'
import Settings from './pages/Settings'
import { MoonIcon, SunIcon } from './icons'
import { applyTheme, getTheme, type Theme } from './theme'

export type Page =
  | 'home'
  | 'runs'
  | 'entries'
  | 'installments'
  | 'more'
  | 'fixed'
  | 'reports'
  | 'settings'
  | 'savings'

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

const TABS: { id: Page; label: string; icon: string }[] = [
  { id: 'home', label: 'Início', icon: '🏠' },
  { id: 'runs', label: 'Rodadas', icon: '🏍️' },
  { id: 'entries', label: 'Extrato', icon: '💸' },
  { id: 'installments', label: 'Parcelas', icon: '💳' },
  { id: 'fixed', label: 'Fixos', icon: '📌' },
  { id: 'savings', label: 'Poupança', icon: '🏦' },
]

const SUB_TITLES: Partial<Record<Page, string>> = {
  more: 'Mais',
  reports: 'Relatórios',
  settings: 'Ajustes e backup',
}

export default function App() {
  const [page, setPage] = useState<Page>('home')
  const [stack, setStack] = useState<Page[]>([])
  const [theme, setTheme] = useState<Theme>(getTheme)
  const [installEvt, setInstallEvt] = useState<BeforeInstallPromptEvent | null>(null)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallEvt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  const nav = (p: Page) => {
    if (p !== page) setStack((s) => [...s, page].slice(-10))
    setPage(p)
    window.scrollTo(0, 0)
  }

  const selectTheme = (t: Theme) => setTheme(t)

  const back = () => {
    const prev = stack.length ? stack[stack.length - 1] : 'home'
    setStack((s) => s.slice(0, -1))
    setPage(prev)
    window.scrollTo(0, 0)
  }

  const isTab = TABS.some((t) => t.id === page)
  const title = isTab ? (page === 'home' ? 'MotoConta' : TABS.find((t) => t.id === page)!.label) : SUB_TITLES[page]

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/80 bg-slate-950/90 px-4 py-3 backdrop-blur">
        {isTab ? (
          <button
            onClick={() => selectTheme(theme === 'dark' ? 'light' : 'dark')}
            className="w-16 text-left text-slate-400 active:text-slate-200"
            aria-label="Alternar tema claro/escuro"
            title={theme === 'dark' ? 'Modo escuro — toque para o claro' : 'Modo claro — toque para o escuro'}
          >
            {theme === 'light' ? (
              <SunIcon className="h-5 w-5" />
            ) : (
              <MoonIcon className="h-5 w-5" />
            )}
          </button>
        ) : (
          <button onClick={back} className="w-16 text-left text-sm text-slate-400 active:text-slate-200">
            ← Voltar
          </button>
        )}
        <h1 className="text-base font-bold">{title}</h1>
        {page === 'more' ? (
          <span className="w-16" />
        ) : (
          <button
            onClick={() => nav('more')}
            className="w-16 text-right text-lg text-slate-400 active:text-slate-200"
            aria-label="Mais"
          >
            ☰
          </button>
        )}
      </header>

      <main className="flex-1 space-y-4 px-4 pt-4 pb-28">
        {page === 'home' && <Dashboard nav={nav} />}
        {page === 'runs' && <Runs />}
        {page === 'entries' && <Entries />}
        {page === 'installments' && <Installments />}
        {page === 'fixed' && <FixedExpenses />}
        {page === 'savings' && <Savings />}
        {page === 'reports' && <Reports />}
        {page === 'settings' && <Settings theme={theme} onSelectTheme={selectTheme} />}
        {page === 'more' && (
          <More
            nav={nav}
            theme={theme}
            onSelectTheme={selectTheme}
            canInstall={!!installEvt}
            onInstall={async () => {
              if (!installEvt) return
              await installEvt.prompt()
              await installEvt.userChoice
              setInstallEvt(null)
            }}
          />
        )}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-800 bg-slate-950/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto max-w-md px-4">
          <div className="grid grid-cols-6">
            {TABS.map((t) => (
              <button
                key={t.id}
                onClick={() => nav(t.id)}
                className={`flex min-w-0 flex-col items-center gap-0.25 overflow-hidden py-2 text-[10px] font-medium max-[350px]:text-[9px] ${
                  page === t.id ? 'text-emerald-400' : 'text-slate-500'
                }`}
              >
                <span className="text-lg leading-none">{t.icon}</span>
                <span className="w-full text-center leading-tight whitespace-nowrap">{t.label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>
    </div>
  )
}
