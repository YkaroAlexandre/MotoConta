import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { MoonIcon, SunIcon } from './icons'
import type { Theme } from './theme'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-slate-800 bg-slate-900/70 p-4 ${className}`}>{children}</div>
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'ghost' | 'danger' | 'outline'
}

export function Button({ variant = 'primary', className = '', ...rest }: BtnProps) {
  const styles: Record<string, string> = {
    primary: 'bg-emerald-500 font-semibold text-emerald-950 active:bg-emerald-400',
    ghost: 'bg-slate-800 text-slate-200 active:bg-slate-700',
    danger: 'bg-red-500/15 text-red-400 active:bg-red-500/25',
    outline: 'border border-slate-700 text-slate-300 active:bg-slate-800',
  }
  return (
    <button
      className={`rounded-xl px-4 py-2.5 text-sm transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
      {...rest}
    />
  )
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-400">{label}</span>
      {children}
    </label>
  )
}

const inputCls =
  'w-full rounded-xl border border-slate-700 bg-slate-800 px-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 outline-none focus:border-emerald-500'

export function Input({ className = '', ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={`${inputCls} ${className}`} {...rest} />
}

export function Select({ className = '', children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select className={`${inputCls} ${className}`} {...rest}>
      {children}
    </select>
  )
}

export function Stat({
  label,
  value,
  sub,
  tone,
}: {
  label: string
  value: string
  sub?: string
  tone?: 'up' | 'down' | 'neutral'
}) {
  const color = tone === 'up' ? 'text-emerald-400' : tone === 'down' ? 'text-red-400' : 'text-slate-100'
  return (
    <div className="min-w-0">
      <div className="text-[11px] font-medium tracking-wide text-slate-500 uppercase">{label}</div>
      <div className={`truncate text-lg font-bold ${color}`}>{value}</div>
      {sub && <div className="truncate text-[11px] text-slate-500">{sub}</div>}
    </div>
  )
}

export function Progress({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
      <div className="h-full rounded-full bg-emerald-500 transition-all" style={{ width: `${pct}%` }} />
    </div>
  )
}

export function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-500">
      {text}
    </div>
  )
}

export function Badge({ children, tone = 'slate' }: { children: ReactNode; tone?: 'slate' | 'emerald' | 'red' | 'amber' }) {
  const styles: Record<string, string> = {
    slate: 'bg-slate-800 text-slate-300',
    emerald: 'bg-emerald-500/15 text-emerald-400',
    red: 'bg-red-500/15 text-red-400',
    amber: 'bg-amber-500/15 text-amber-400',
  }
  return <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles[tone]}`}>{children}</span>
}

export function ThemeSwitch({ theme, onSelect }: { theme: Theme; onSelect: (t: Theme) => void }) {
  const base = 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold transition-colors'
  return (
    <div className="flex shrink-0 overflow-hidden rounded-xl border border-slate-700">
      <button
        onClick={() => onSelect('dark')}
        className={`${base} ${theme === 'dark' ? 'bg-slate-700 text-slate-100' : 'text-slate-500'}`}
      >
        <MoonIcon className="h-3.5 w-3.5" /> Escuro
      </button>
      <button
        onClick={() => onSelect('light')}
        className={`${base} ${theme === 'light' ? 'bg-slate-700 text-slate-100' : 'text-slate-500'}`}
      >
        <SunIcon className="h-3.5 w-3.5" /> Claro
      </button>
    </div>
  )
}
