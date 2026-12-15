import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { pretty, diffDays } from '../engine/dates'

function useWidth() {
  const ref = useRef<HTMLDivElement>(null), [w, set] = useState(320)
  useEffect(() => { const o = new ResizeObserver(([e]) => set(Math.max(200, e.contentRect.width))); if (ref.current) o.observe(ref.current); return () => o.disconnect() }, [])
  return [ref, w] as const
}
function ticks(min: number, max: number) {
  const span = max - min || 1, raw = span / 3, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].find(k => k * p >= raw)! * p
  const lo = Math.floor(min / step) * step, out: number[] = []
  for (let v = lo; ; v += step) { out.push(Math.round(v * 100) / 100); if (v >= max) break }
  return out
}
const fmt = (n: number) => String(Math.round(n * 10) / 10)
export interface Series { name: string; color: string; points: { date: string; value: number }[] }

export function LineChart({ series, unit, label, min, max }: { series: Series[]; unit: string; label: string; min?: number; max?: number }) {
  const [ref, w] = useWidth(), [hover, setHover] = useState<string | null>(null)
  const all = series.flatMap(s => s.points)
  const dates = [...new Set(all.map(p => p.date))].sort()
  const vs = all.map(p => p.value), ts = ticks(min ?? Math.min(...vs), max ?? Math.max(...vs))
  const H = 170, L = 34, R = 14, T = 16, B = 24, lo = ts[0], hi = ts.at(-1)!
  const span = Math.max(1, diffDays(dates.at(-1)!, dates[0]))
  const x = (d: string) => dates.length === 1 ? (L + w - R) / 2 : L + (diffDays(d, dates[0]) / span) * (w - L - R)
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B)
  const pick = (e: PointerEvent) => { const px = e.clientX - ref.current!.getBoundingClientRect().left; setHover(dates.reduce((a, b) => Math.abs(x(b) - px) < Math.abs(x(a) - px) ? b : a)) }
  if (dates.length === 1) return <div className="tight"><div className="row wrap" style={{ alignItems: 'baseline', gap: 18 }}>{series.filter(s => s.points.length).map(s => <span key={s.name}><b className="num" style={{ fontSize: 30 }}>{fmt(s.points[0].value)}</b> {unit}{series.length > 1 ? ` ${s.name.toLowerCase()}` : ''}</span>)}</div><p className="small muted">{pretty(dates[0])}. Your line starts with the next one.</p></div>
  return <div className="tight">
    {series.length > 1 && <div className="legend">{series.map(s => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}</div>}
    <div className="chart" ref={ref} onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHover(null)}>
      <svg height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={label} tabIndex={0} onBlur={() => setHover(null)}
        onKeyDown={e => { const i = hover ? dates.indexOf(hover) : dates.length - 1; if (e.key === 'ArrowLeft') setHover(dates[Math.max(0, i - 1)]); if (e.key === 'ArrowRight') setHover(dates[Math.min(dates.length - 1, i + 1)]) }}>
        {ts.map(t => <g key={t}><line x1={L} x2={w - R} y1={y(t)} y2={y(t)} stroke="var(--grid)" /><text x={L - 8} y={y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
        <text x={x(dates[0])} y={H - 4} textAnchor={dates.length === 1 ? 'middle' : 'start'}>{pretty(dates[0])}</text>{dates.length > 1 && <text x={w - R} y={H - 4} textAnchor="end">{pretty(dates.at(-1)!)}</text>}
        {hover && <line x1={x(hover)} x2={x(hover)} y1={T} y2={H - B} stroke="var(--muted)" />}
        {series.map(s => { const z = s.points.at(-1); return <g key={s.name}><polyline points={s.points.map(p => `${x(p.date)},${y(p.value)}`).join(' ')} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {s.points.filter((p, i) => i === s.points.length - 1 || p.date === hover).map(p => <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={4.5} fill={s.color} stroke="var(--surface)" strokeWidth={2} />)}
          {z && series.length === 1 && !hover && <text x={x(z.date)} y={y(z.value) - 10} textAnchor={dates.length === 1 ? 'middle' : 'end'} style={{ fill: 'var(--ink)', fontWeight: 600, stroke: 'var(--surface)', strokeWidth: 5, paintOrder: 'stroke' }}>{fmt(z.value)} {unit}</text>}</g> })}
      </svg>
      {hover && <div className="tip" style={x(hover) > w / 2 ? { right: w - x(hover) + 8 } : { left: x(hover) + 8 }}>{series.map(s => { const p = s.points.find(q => q.date === hover); return p && <div key={s.name}><strong>{fmt(p.value)} {unit}</strong>{series.length > 1 ? ` ${s.name}` : ''}</div> })}<div>{pretty(hover)}</div></div>}
    </div>
    <details><summary>Show as table</summary><table className="data"><thead><tr><th>Date</th>{series.map(s => <th key={s.name}>{s.name} ({unit})</th>)}</tr></thead><tbody>{[...dates].reverse().map(d => <tr key={d}><td>{pretty(d)}</td>{series.map(s => <td key={s.name}>{(p => p ? fmt(p.value) : '–')(s.points.find(p => p.date === d))}</td>)}</tr>)}</tbody></table></details>
  </div>
}

export function Columns({ data, unit, label }: { data: { label: string; value: number }[]; unit: string; label: string }) {
  const [ref, w] = useWidth(), [hover, setHover] = useState<number | null>(null)
  const ts = ticks(0, Math.max(1, ...data.map(d => d.value))), hi = ts.at(-1)!
  const H = 170, L = 34, T = 16, B = 24, band = (w - L) / data.length, bw = Math.min(24, band - 6)
  const y = (v: number) => T + (1 - v / hi) * (H - T - B)
  return <div className="tight"><div className="chart" ref={ref} onPointerLeave={() => setHover(null)}>
    <svg height={H} viewBox={`0 0 ${w} ${H}`} role="img" aria-label={label}>
      {ts.map(t => <g key={t}><line x1={L} x2={w} y1={y(t)} y2={y(t)} stroke="var(--grid)" /><text x={L - 8} y={y(t) + 4} textAnchor="end">{fmt(t)}</text></g>)}
      {data.map((d, i) => { const cx = L + band * (i + 0.5), h = H - B - y(d.value), r = Math.min(4, h); return <g key={d.label} onPointerEnter={() => setHover(i)} onPointerDown={() => setHover(i)}>
        <rect x={L + band * i} y={T} width={band} height={H - T} fill="transparent" />
        {d.value > 0 && <path d={`M${cx - bw / 2},${H - B}v${-(h - r)}q0,${-r} ${r},${-r}h${bw - 2 * r}q${r},0 ${r},${r}v${h - r}z`} fill="var(--s1)" opacity={hover == null || hover === i ? 1 : 0.55} />}
        {(i === 0 || i === data.length - 1) && <text x={cx} y={H - 4} textAnchor="middle">{d.label}</text>}
        {i === data.length - 1 && d.value > 0 && hover == null && <text x={cx} y={y(d.value) - 6} textAnchor="middle" style={{ fill: 'var(--ink)', fontWeight: 600 }}>{fmt(d.value)}</text>}</g> })}
    </svg>
    {hover != null && <div className="tip" style={hover > data.length / 2 ? { right: w - (L + band * hover) } : { left: L + band * (hover + 1) }}><strong>{fmt(data[hover].value)} {unit}</strong><div>{data[hover].label}</div></div>}
  </div>
    <details><summary>Show as table</summary><table className="data"><tbody>{[...data].reverse().map(d => <tr key={d.label}><td>{d.label}</td><td>{fmt(d.value)} {unit}</td></tr>)}</tbody></table></details></div>
}

/** Horizontal bars, every value labelled, with a named reference line. */
export function Bars({ data, mark, markLabel }: { data: { label: string; value: number }[]; mark: number; markLabel: string }) {
  const hi = Math.max(mark * 1.15, ...data.map(d => d.value))
  return <div className="tight"><div style={{ position: 'relative', display: 'grid', gap: 9 }}>
    {data.map(d => <div key={d.label} className="small" style={{ display: 'grid', gridTemplateColumns: '86px 1fr 34px', alignItems: 'center', gap: 8 }}><span>{d.label}</span><span style={{ position: 'relative', height: 14 }}><i style={{ position: 'absolute', inset: '0 auto 0 0', width: `${(d.value / hi) * 100}%`, background: 'var(--s1)', borderRadius: '0 4px 4px 0' }} /><i style={{ position: 'absolute', left: `${(mark / hi) * 100}%`, top: -5, bottom: -5, borderLeft: '1.5px dashed var(--muted)' }} /></span><strong className="num">{fmt(d.value)}</strong></div>)}
  </div><span className="small muted">Dashed line: {markLabel}</span></div>
}
