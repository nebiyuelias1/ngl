import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { AppState } from '../db'
import { evidence } from '../data/evidence'
import { LB } from '../engine/progression'
import type { Change, Settings } from '../types'

export const AppCtx = createContext<AppState>(null as never)
export const useAppState = () => useContext(AppCtx)

export const go = (path: string) => { location.hash = path }
export const back = (fallback = '/') => { if (history.length > 1) history.back(); else go(fallback) }

/* Units: everything is stored in kg and km. */
export const MI = 1.609344
const trim = (n: number) => String(Math.round(n * 10) / 10)
export const showW = (kg: number, u: Settings['weight']) => u === 'kg' ? trim(kg) : trim(Math.round((kg / LB) * 2) / 2)
export const toKg = (n: number, u: Settings['weight']) => u === 'kg' ? n : Math.round(n * LB * 1000) / 1000
export const showKm = (km: number, u: Settings['distance']) => trim(u === 'km' ? km : km / MI)
export const clock = (s: number) => { const t = Math.max(0, Math.ceil(s)); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`

const paths: Record<string, string> = {
  today: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', plan: 'M5 5h14v15H5zM5 10h14M9 3v4M15 3v4', learn: 'M4 6c3-1 6-1 8 1 2-2 5-2 8-1v12c-3-1-6-1-8 1-2-2-5-2-8-1zM12 7v12', progress: 'M4 19h16M6 15l4-5 4 3 5-7',
  back: 'M15 5l-7 7 7 7', check: 'M5 12.5l4.5 4.5L19 7.5', close: 'M6 6l12 12M18 6L6 18', more: 'M5 12h.01M12 12h.01M19 12h.01', play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', next: 'M6 5l9 7-9 7zM18 5v14', prev: 'M18 5l-9 7 9 7zM6 5v14',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5', grip: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01', arrow: 'M9 5l7 7-7 7', flame: 'M12 3c1 4 5 5.500 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 .5 1.500 1 2 2 2 0-3-.5-5 1-8z', plus: 'M12 5v14M5 12h14',
}
export function Icon({ n, size = 24 }: { n: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={n === 'more' || n === 'grip' ? 3 : 2} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={paths[n]} /></svg>
}

export function Top({ title, to, right }: { title: string; to?: string; right?: ReactNode }) {
  return <header className="row" style={{ marginBottom: 14 }}>
    <button className="icon" aria-label="Back" onClick={() => to ? go(to) : back()}><Icon n="back" /></button>
    <h2 className="grow">{title}</h2>{right}
  </header>
}

export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null), close = useRef(onClose)
  close.current = onClose
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus()
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close.current()
      if (e.key !== 'Tab' || !ref.current) return
      const f = [...ref.current.querySelectorAll<HTMLElement>('button:not(:disabled),input,select,textarea,a[href]')]
      const [a, z] = [f[0], f.at(-1)!]
      if (e.shiftKey && (document.activeElement === a || document.activeElement === ref.current)) { e.preventDefault(); z.focus() }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus() }
    }
    document.addEventListener('keydown', key); document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; before?.focus?.() }
  }, [])
  return <div className="back" onClick={e => { if (e.target === e.currentTarget) onClose() }}>
    <div className="sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
      <div className="row"><h2 className="grow">{title}</h2><button className="icon" aria-label="Close" onClick={onClose}><Icon n="close" /></button></div>
      {children}
    </div>
  </div>
}

export function Seg<T extends string | number>({ value, options, onChange, label }: { value: T; options: [T, string][]; onChange: (v: T) => void; label: string }) {
  return <div className="seg" role="radiogroup" aria-label={label}>{options.map(([v, t]) => <button key={v} role="radio" aria-checked={v === value} onClick={() => onChange(v)}>{t}</button>)}</div>
}

/** Keeps what you type while typing, and only reports real numbers. Accepts a comma as the decimal mark. */
export function NumInput({ value, onChange, className = 'field', label, placeholder, id }: { value: string; onChange: (n: number | null) => void; className?: string; label: string; placeholder?: string; id?: string }) {
  const [text, setText] = useState(value), [on, setOn] = useState(false)
  return <input id={id} className={className} inputMode="decimal" autoComplete="off" aria-label={label} placeholder={placeholder} value={on ? text : value}
    onFocus={e => { setText(value); setOn(true); const t = e.currentTarget; requestAnimationFrame(() => t.select()) }} onBlur={() => setOn(false)}
    onChange={e => { const t = e.target.value.replace(',', '.'); if (!/^-?\d*\.?\d*$/.test(t)) return; setText(t); const n = parseFloat(t); onChange(Number.isFinite(n) ? n : null) }} />
}

export function Source({ id }: { id: string }) {
  const e = evidence[id]
  return <div className="tight small"><a href={e.url} target="_blank" rel="noreferrer">{e.title}</a><span className="muted">{e.by}. {e.finding}{e.limit ? ` Limit: ${e.limit}` : ''}</span></div>
}
export function Changes({ items }: { items: Change[] }) {
  return <ul className="list" style={{ listStyle: 'none', padding: 0 }}>{items.map(c => <li key={c.id} className="tight"><strong>{c.title}</strong><span className="small muted">{c.reason}</span></li>)}</ul>
}
export function useNow(ms = 250, on = true) {
  const [now, set] = useState(Date.now())
  useEffect(() => { if (!on) return; set(Date.now()); const t = setInterval(() => set(Date.now()), ms); return () => clearInterval(t) }, [ms, on])
  return now
}
export function useOnline() {
  const [on, set] = useState(navigator.onLine)
  useEffect(() => { const f = () => set(navigator.onLine); addEventListener('online', f); addEventListener('offline', f); return () => { removeEventListener('online', f); removeEventListener('offline', f) } }, [])
  return on
}
