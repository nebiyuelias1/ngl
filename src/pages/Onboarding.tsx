import { useState } from 'react'
import { importData, setUp } from '../db'
import { routinesFor } from '../data/programs'
import { dayNames } from '../engine/dates'
import type { Goal, Settings } from '../types'
import { Art } from '../ui/Art'
import { NumInput, Seg } from '../ui/common'

export const DayPicker = ({ value, onChange, label }: { value: number[]; onChange: (d: number[]) => void; label: string }) =>
  <div className="week" role="group" aria-label={label}>{[1, 2, 3, 4, 5, 6, 0].map(d => <button key={d} className="chip" style={{ padding: 0, justifyContent: 'center', fontSize: 14 }} aria-pressed={value.includes(d)} onClick={() => onChange(value.includes(d) ? value.filter(x => x !== d) : [...value, d].sort())}>{dayNames[d]}</button>)}</div>

export function Onboarding() {
  const [step, setStep] = useState(0), [goal, setGoal] = useState<Goal>('looser'), [weight, setW] = useState<Settings['weight']>('kg'), [distance, setD] = useState<Settings['distance']>('km')
  const [gym, setGym] = useState([1, 3, 5]), [run, setRun] = useState([2, 4, 6]), [long, setLong] = useState<number | null>(25), [err, setErr] = useState(''), [busy, setBusy] = useState(false)
  const start = async () => { setBusy(true); await setUp({ weight, distance }, { goal, gymDays: gym, runDays: run, routines: routinesFor(gym.length), run: { minutes: run.length ? Math.round(long ?? 0) : 0, faster: false } }) }
  if (step === 0) return <main className="app full stack" style={{ minHeight: '100dvh', alignContent: 'space-between' }}>
    <p className="mark">ngl<b>.</b></p>
    <section className="hero t-gym" style={{ minHeight: 400, alignContent: 'end' }}><Art t="gym" /><h1 style={{ fontSize: 52 }}>No gains lost.</h1><p>An honest trainer for your whole body. It tells you what to do today, changes as you change, and shows you why.</p></section>
    <div className="stack"><button className="btn wide" onClick={() => setStep(1)}>Let’s go</button>
      <label className="btn ghost wide">Restore a backup<input type="file" accept="application/json,.json" className="sr" onChange={async e => { const f = e.target.files?.[0]; if (f) try { await importData(await f.text()) } catch (x) { setErr((x as Error).message) } }} /></label>{err && <p role="alert" className="card stop">{err}</p>}</div>
  </main>
  if (step === 1) return <main className="app full stack"><h1>Safety first</h1><p>This app gives general training advice. It cannot examine you.</p>
    <div className="card stop"><h3>Get medical care first if you have back pain with:</h3><ul className="cues"><li>pain, tingling, weakness or numbness in both legs, or new weakness in one</li><li>numbness around the genitals or anus</li><li>new bladder or bowel changes</li><li>chest pain, fever, or a recent serious accident</li></ul></div>
    <p className="small muted">If you have a heart condition, are pregnant, or have not exercised for a long time, check with a doctor before starting.</p>
    <button className="btn wide" onClick={() => setStep(2)}>None of these apply</button><button className="btn quiet wide" onClick={() => setStep(0)}>Go back</button></main>
  return <main className="app full stack"><h1>Set your week</h1>
    <section className="card"><h3>What do you want most right now?</h3><Seg label="Goal" value={goal} onChange={setGoal} options={[['looser', 'Looser'], ['stronger', 'Stronger'], ['fitter', 'Fitter']]} /><p className="small muted">You can change this every 6 weeks. Your back comes first until it settles.</p></section>
    <section className="card"><h3>Gym days</h3><DayPicker label="Gym days" value={gym} onChange={setGym} /><h3>Running days</h3><DayPicker label="Running days" value={run} onChange={setRun} />
      {run.length > 0 && <label className="label">Longest run in the past month, in minutes<NumInput label="Longest run in minutes" value={long == null ? '' : String(long)} onChange={setLong} /></label>}</section>
    <section className="card"><h3>Units</h3><Seg label="Weight unit" value={weight} onChange={setW} options={[['kg', 'kg'], ['lb', 'lb']]} /><Seg label="Distance unit" value={distance} onChange={setD} options={[['km', 'km'], ['mi', 'miles']]} /></section>
    <button className="btn wide" disabled={busy || !gym.length || gym.length > 5} onClick={start}>Build my plan</button>{!gym.length && <p className="small muted">Choose at least one gym day.</p>}
  </main>
}
