import { useState } from 'react'
import { areaNames, ex, exercises } from '../data/exercises'
import { pastEntries } from '../engine/progression'
import { lifts } from '../engine/records'
import { pretty } from '../engine/dates'
import type { Area } from '../types'
import { LineChart } from '../ui/Charts'
import { showW, Source, Top, useAppState } from '../ui/common'
import { Video } from '../ui/Video'

const groups: [string, string[]][] = [['Legs', ['squat', 'lunge', 'hinge', 'calf']], ['Push', ['hpush', 'vpush']], ['Pull', ['hpull', 'vpull']], ['Core', ['core', 'carry']], ['Stretch', ['stretch', 'mobility']], ['Cardio', ['cardio']]]
export function Library() {
  const [q, setQ] = useState(''), [g, setG] = useState('Legs')
  const find = q.trim().toLowerCase(), list = exercises.filter(e => find ? `${e.name} ${e.muscles.join(' ')} ${e.equip}`.toLowerCase().includes(find) : groups.find(x => x[0] === g)![1].includes(e.pattern))
  return <main className="app full stack"><Top title="Exercise library" to="/plan" /><input className="field" type="search" aria-label="Search exercises" placeholder="Search by name, muscle or equipment" value={q} onChange={e => setQ(e.target.value)} />
    {!find && <div className="row wrap gap6">{groups.map(([n]) => <button key={n} className="chip" aria-pressed={g === n} onClick={() => setG(n)}>{n}</button>)}</div>}
    <div className="stack" style={{ gap: 10 }}>{list.map(e => <a key={e.id} href={`#/exercise/${e.id}`} className="card row" style={{ display: 'flex', padding: 10, color: 'inherit', textDecoration: 'none' }}><img src={`https://i.ytimg.com/vi/${e.videos[0].id}/mqdefault.jpg`} alt="" loading="lazy" width={104} height={62} style={{ borderRadius: 14, objectFit: 'cover', background: 'var(--sunk)', color: 'transparent' }} /><span className="grow"><h3>{e.name}</h3><span className="small muted">{e.equip}, {e.muscles.join(' and ')}</span></span></a>)}{!list.length && <p className="muted">No exercise matches “{q}”.</p>}</div></main>
}
export function ExercisePage({ id }: { id: string }) {
  const { h, settings: { weight: u }, notes } = useAppState()
  if (!exercises.some(e => e.id === id)) return <main className="app full"><Top title="Exercise not found" to="/library" /></main>
  const e = ex(id), past = pastEntries(h, id, true), best = lifts(h, id).map(p => ({ date: p.date, value: Number(showW(p.value, u)) })), stress = (Object.entries(e.stress) as [Area, number][]).filter(x => x[1] === 2).map(x => areaNames[x[0]].toLowerCase())
  return <main className="app full stack"><Top title={e.name} /><Video id={id} />
    <section className="card"><h3>How to do it</h3><ul className="cues">{e.cues.map(c => <li key={c}>{c}</li>)}</ul>{notes[id] && <p className="tag" style={{ justifySelf: 'start' }}>{notes[id]}</p>}<p className="small muted">{e.equip}. Works {[...e.muscles, ...(e.also ?? [])].join(', ')}.{stress.length ? ` Asks a lot of your ${stress.join(' and ')}, so the app swaps it when that aches.` : ''}</p></section>
    {(e.easier || e.harder) && <section className="card"><h3>Too hard or too easy?</h3>{e.easier && <a href={`#/exercise/${e.easier}`}>Easier: {ex(e.easier).name}</a>}{e.harder && <a href={`#/exercise/${e.harder}`}>Next step: {ex(e.harder).name}</a>}</section>}
    {best.length > 0 && <section className="card"><h3>Estimated one-rep max</h3><LineChart label={`Estimated one-rep max for ${e.name}`} unit={u} series={[{ name: 'Estimate', color: 'var(--s1)', points: [...new Map(best.map(b => [b.date, b])).values()] }]} /></section>}
    {past.length > 0 && <section className="card"><h3>Your last sessions</h3>{past.slice(-6).reverse().map((p, i) => <div key={i} className="row between small"><span>{pretty(p.date)}{p.entry.eased ? ', lighter day' : ''}</span><span className="num">{p.entry.sets.filter(s => s.done && s.kind !== 'warmup').map(s => `${s.weight != null ? `${showW(s.weight, u)}×` : ''}${s.reps}`).join(', ')}</span></div>)}</section>}
    <section className="card"><h3>Why this?</h3>{e.evidence.map(x => <Source key={x} id={x} />)}</section></main>
}
