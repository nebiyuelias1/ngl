import { useState } from 'react'
import { db } from '../db'
import { ex } from '../data/exercises'
import { worst } from '../engine/aches'
import { addDays, diffDays, pretty, weekStart } from '../engine/dates'
import { gymSessions } from '../engine/progression'
import { lifts, records, weeklySets } from '../engine/records'
import { activeDays } from '../engine/rewards'
import { sleepAverage } from '../engine/focus'
import type { Muscle } from '../types'
import { Bars, Columns, LineChart } from '../ui/Charts'
import { NumInput, Seg, Sheet, showW, useAppState } from '../ui/common'

export function Progress() {
  const { h, plan, settings: { weight: u } } = useAppState(), [days, setDays] = useState(42), [lift, setLift] = useState(''), [sheet, setSheet] = useState(false)
  const from = addDays(h.today, -days + 1), inR = <T extends { date: string }>(xs: T[]) => xs.filter(x => x.date >= from).sort((a, b) => a.date.localeCompare(b.date))
  const weeks = Math.min(12, Math.round(days / 7)), starts = Array.from({ length: weeks }, (_, i) => addDays(weekStart(h.today), -7 * (weeks - 1 - i)))
  const logged = [...new Set(gymSessions(h).flatMap(s => s.entries.map(e => e.ex)))].filter(id => lifts(h, id).length), id = logged.includes(lift) ? lift : logged[0]
  const checks = inR(h.checkins), tests = inR(h.tests), sets = weeklySets(h, addDays(h.today, -6)), gym = inR(gymSessions(h)), runs = inR(h.runs), on = activeDays(h), recs = gym.flatMap(s => records(s, h)), sleep = sleepAverage(h, days), pts = id ? [...new Map(lifts(h, id).filter(p => p.date >= from).map(p => [p.date, { date: p.date, value: Number(showW(p.value, u)) }])).values()] : []
  const calStart = addDays(weekStart(h.today), -35), mob = (d: string) => h.sessions.some(s => s.date === d && s.type === 'mobility' && s.status === 'done')
  const count = (d: string) => on.has(d) ? h.sessions.some(s => s.date === d && (s.type === 'gym' || s.type === 'circuit') && s.status === 'done') || h.runs.some(r => r.date === d) ? 2 : 1 : 0
  const hold = Object.entries(h.sessions.filter(s => diffDays(h.today, s.date) < 7).reduce((a, s) => { for (const [k, v] of Object.entries(s.holds ?? {})) a[k] = (a[k] ?? 0) + v / (ex(k).perSide ? 2 : 1); return a }, {} as Record<string, number>))
  const none = (t: string) => <p className="muted small">{t}</p>
  const habitDays = h.habits.filter(x => x.habit === plan.habit && x.done && x.date >= from).length
  return <main className="app stack"><h1>Progress</h1><Seg label="Time range" value={days} onChange={setDays} options={[[14, '2 weeks'], [42, '6 weeks'], [84, '12 weeks']]} />
    <div className="tiles"><div className="tile"><b>{gym.length}</b><span className="small muted">gym sessions</span></div><div className="tile"><b>{Math.round(runs.filter(r => r.kind !== 'walk').reduce((n, r) => n + r.minutes, 0))}</b><span className="small muted">minutes running</span></div><div className="tile"><b>{recs.length}</b><span className="small muted">records</span></div><div className="tile"><b>{sleep == null ? '–' : sleep.toFixed(1)}</b><span className="small muted">hours of sleep a night</span></div></div>
    <section className="card"><h3>Aches</h3>{checks.length ? <LineChart label="Daily ache level" unit="/10" min={0} max={10} series={[{ name: 'Worst ache', color: 'var(--s1)', points: checks.map(c => ({ date: c.date, value: worst(c) })) }]} /> : none('Your daily check-ins draw this line. Lower is better.')}</section>
    <section className="card"><h3>Strength</h3>{id ? <><select className="field" aria-label="Choose a lift" value={id} onChange={e => setLift(e.target.value)}>{logged.map(x => <option key={x} value={x}>{ex(x).name}</option>)}</select>{pts.length ? <LineChart label={`Estimated one-rep max for ${ex(id).name}`} unit={u} series={[{ name: 'Estimated one-rep max', color: 'var(--s1)', points: pts }]} /> : none('No sets in this time range.')}<p className="small muted">Estimated one-rep max, worked out from your sets.</p></> : none('Finish a gym session to see each lift here.')}</section>
    <section className="card"><h3>Sets per muscle, last 7 days</h3><Bars mark={10} markLabel="10 sets, where muscle growth was enhanced (ACSM 2026)" data={(Object.entries(sets) as [Muscle, number][]).filter(([m, v]) => v > 0 || m !== 'adductors').map(([m, v]) => ({ label: m[0].toUpperCase() + m.slice(1), value: v }))} /><p className="small muted">With 2–3 sessions of 45 minutes some muscles will stay below the line. That still builds strength.</p></section>
    <section className="card"><h3>Running minutes per week</h3>{h.runs.some(r => r.kind !== 'walk') ? <Columns label="Running minutes per week" unit="min" data={starts.map(s => ({ label: pretty(s), value: h.runs.filter(r => r.kind !== 'walk' && r.date >= s && r.date < addDays(s, 7)).reduce((n, r) => n + r.minutes, 0) }))} /> : none('Log a run to start this chart.')}</section>
    <section className="card"><h3>Last 6 weeks</h3><div className="cal">{Array.from({ length: 42 }, (_, i) => addDays(calStart, i)).map(d => <i key={d} className={['', 'one', 'two'][count(d)]} style={{ fontStyle: 'normal', opacity: d > h.today ? 0.35 : 1 }} aria-label={`${pretty(d)}: ${['nothing logged', 'mobility or learning', 'trained'][count(d)]}`}>{mob(d) ? '•' : ''}</i>)}</div><p className="small muted">Solid: gym, run or circuit. Pale: mobility or learning. Dot: mobility done. Your habit happened on {habitDays} {habitDays === 1 ? 'day' : 'days'} in this range.</p></section>
    <section className="card"><div className="row between"><h3>Flexibility</h3><button className="btn quiet sm" onClick={() => setSheet(true)}>Take tests</button></div>
      {tests.some(t => t.floor != null) ? <><p className="small">Fingertips to floor, lower is better</p><LineChart label="Fingertip to floor distance" unit="cm" series={[{ name: 'Distance', color: 'var(--s1)', points: tests.filter(t => t.floor != null).map(t => ({ date: t.date, value: t.floor! })) }]} /></> : none('Test every 2 weeks. Changes under 2 cm may only be measuring noise.')}
      {tests.some(t => t.wallL != null && t.wallR != null) && <><p className="small">Knee to wall, higher is better</p><LineChart label="Knee to wall distance" unit="cm" series={[{ name: 'Left', color: 'var(--s1)', points: tests.filter(t => t.wallL != null).map(t => ({ date: t.date, value: t.wallL! })) }, { name: 'Right', color: 'var(--s2)', points: tests.filter(t => t.wallR != null).map(t => ({ date: t.date, value: t.wallR! })) }]} /></>}
      {hold.length > 0 && <><p className="small">Stretching this week, minutes per side</p><Bars mark={5} markLabel="5 min, the suggested weekly minimum" data={hold.map(([k, v]) => ({ label: ex(k).name.replace(/^(Half-kneeling|Lying|Wall|Standing|Figure-4) /, '').replace(/ stretch$/, ''), value: v / 60 }))} /></>}</section>
    {tests.some(t => t.run2k != null) && <section className="card"><h3>2 km run</h3><LineChart label="2 km time" unit="min" series={[{ name: 'Time', color: 'var(--s1)', points: tests.filter(t => t.run2k != null).map(t => ({ date: t.date, value: t.run2k! })) }]} /></section>}
    {checks.some(c => c.sleep) && <section className="card"><h3>Sleep</h3><LineChart label="Hours of sleep" unit="h" series={[{ name: 'Hours', color: 'var(--s1)', points: checks.filter(c => c.sleep).map(c => ({ date: c.date, value: c.sleep })) }]} /></section>}
    <MonthReport />
    {sheet && <TestSheet onClose={() => setSheet(false)} />}</main>
}

function MonthReport() {
  const { h } = useAppState(), m = h.today.slice(0, 7), last = addDays(`${m}-01`, -1).slice(0, 7), on = [...activeDays(h)]
  const of = (k: string): [string, number][] => { const g = gymSessions(h).filter(s => s.date.startsWith(k)), r = h.runs.filter(x => x.date.startsWith(k) && x.kind !== 'walk'); return [['Active days', on.filter(d => d.startsWith(k)).length], ['Gym sessions', g.length], ['Runs', r.length], ['Running minutes', Math.round(r.reduce((n, x) => n + x.minutes, 0))], ['Mobility routines', h.sessions.filter(s => s.type === 'mobility' && s.status === 'done' && s.date.startsWith(k)).length], ['Records', g.flatMap(s => records(s, h)).length], ['Lessons', h.lessons.filter(l => l.date.startsWith(k)).length]] }
  const a = of(m), b = of(last)
  return <section className="card"><h3>Monthly report</h3><table className="data"><thead><tr><th></th><th>This month</th><th>Last month</th></tr></thead><tbody>{a.map(([n, v], i) => <tr key={n}><td>{n}</td><td className="num"><strong>{v}</strong></td><td className="num muted">{b[i][1]}</td></tr>)}</tbody></table></section>
}

export function TestSheet({ onClose }: { onClose: () => void }) {
  const { h } = useAppState(), [v, set] = useState<Record<string, number | null>>({})
  const F = (k: string, t: string) => <label className="label">{t}<NumInput label={t} value={v[k] == null ? '' : String(v[k])} onChange={n => set(x => ({ ...x, [k]: n }))} /></label>
  const clean = Object.fromEntries(Object.entries(v).filter(([, n]) => n != null)) as Record<string, number>
  return <Sheet title="Test yourself" onClose={onClose}><p className="muted small">Same time of day, lightly warmed up. Fill in what you did and skip the rest.</p>
    <section className="card"><h3>Fingertips to floor</h3><p className="small">Feet together, knees straight, bend forward slowly. Measure fingertips to floor. Use 0 if you touch. Skip it if your back hurts.</p>{F('floor', 'Distance in cm')}</section>
    <section className="card"><h3>Knee to wall</h3><p className="small">Foot flat, knee touching the wall. Slide the foot back until your heel is about to lift. Measure big toe to wall.</p><div className="tiles">{F('wallL', 'Left, cm')}{F('wallR', 'Right, cm')}</div></section>
    <section className="card"><h3>2 km run</h3><p className="small">Optional, once per block. A strong but controlled pace. Not on a day with aches of 4 or more.</p>{F('run2k', 'Time in minutes (11.5 = 11:30)')}</section>
    <button className="btn wide" disabled={!Object.keys(clean).length} onClick={async () => { await db.tests.add({ date: h.today, ...clean }); onClose() }}>Save results</button></Sheet>
}
