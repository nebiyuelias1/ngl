import { useState } from 'react'
import { acceptReview } from '../db'
import { applyChanges, blockResults, blockReview } from '../engine/block'
import { goalNames } from '../engine/focus'
import { coachNote, weeklyReview } from '../engine/weekly'
import type { Goal } from '../types'
import { Art } from '../ui/Art'
import { go, Icon, Seg, Top, useAppState } from '../ui/common'

export function Review({ kind }: { kind: 'week' | 'block' }) {
  const { plan, h, settings } = useAppState(), [goal, setGoal] = useState<Goal>(plan.goal), [off, setOff] = useState<Set<string>>(new Set()), [saved, setSaved] = useState(false), [busy, setBusy] = useState(false)
  const changes = kind === 'block' ? blockReview(plan, h, goal) : weeklyReview(plan, h, settings.started), note = coachNote(plan, h), results = blockResults(plan, h)
  const on = new Set(changes.filter(c => !off.has(c.id) || c.id === 'block').map(c => c.id)), next = applyChanges(plan, changes.filter(c => on.has(c.id)))
  if (saved) return <main className="app full stack"><section className="hero t-gym" style={{ minHeight: 320, alignContent: 'end' }}><Art t="gym" /><h1>Plan updated.</h1><p>You can undo it any time from Plan.</p></section><button className="btn wide" onClick={() => go('/')}>Back to today</button></main>
  return <main className="app full stack"><Top title={kind === 'block' ? '6-week review' : 'Coach’s note'} to="/" />
    <section className="hero t-rest"><Art t="rest" /><h1>{kind === 'block' ? `Block ${plan.block}, done.` : note.good.length > note.watch.length ? 'Good week, ngl.' : note.good.length ? 'Mixed week. Fine.' : 'Quiet week. Reset.'}</h1>{note.good.length > 0 && <ul className="cues">{note.good.map(g => <li key={g}>{g}</li>)}</ul>}</section>
    {note.watch.length > 0 && <section className="card"><h3>Worth your attention</h3><ul className="cues">{note.watch.map(w => <li key={w}>{w}</li>)}</ul></section>}
    {kind === 'block' && <><section className="card"><h3>Your tests</h3>{results.length ? results.map(r => <div key={r.label} className="row between"><span className="tight" style={{ gap: 0 }}>{r.label}<span className="num small muted">{r.from} → {r.to}</span></span><span><span className="tag">{r.better == null ? 'About the same' : r.better ? 'Better' : 'Worse'}</span></span></div>) : <p className="muted small">Take the tests at the start and end of a block to compare. They are under Plan, Test yourself.</p>}</section><section className="card"><h3>Next 6 weeks: what matters most?</h3><Seg label="Goal" value={goal} onChange={setGoal} options={(['stronger', 'fitter', 'looser'] as Goal[]).map(g => [g, goalNames[g]])} /></section></>}
    <h2 className="section">{changes.length ? 'Suggested changes' : 'No changes needed'}</h2>{!changes.length && <p className="muted">Keep doing what you are doing. The plan still adjusts weights and swaps every day.</p>}
    {changes.map(c => c.patch && c.id !== 'block' ? <button key={c.id} className="card row" style={{ display: 'flex' }} role="checkbox" aria-checked={on.has(c.id)} onClick={() => setOff(s => { const n = new Set(s); if (n.has(c.id)) n.delete(c.id); else n.add(c.id); return n })}><span className="blob" style={{ background: on.has(c.id) ? 'var(--gym)' : 'var(--sunk)', color: on.has(c.id) ? '#fff' : 'var(--muted)' }}><Icon n="check" /></span><span className="grow"><h3>{c.title}</h3><span className="small muted">{c.reason}</span></span></button> : <section key={c.id} className={`card ${c.tone === 'care' ? 'care' : ''}`}><h3>{c.title}</h3><p className="small muted">{c.reason}</p></section>)}
    <p className="small muted">These rules are sensible coaching conventions built on the research in Learn. They are not a medical opinion.</p>
    <button className="btn wide" disabled={busy} onClick={async () => { setBusy(true); await acceptReview(kind, plan, changes, on); if (next !== plan && on.size) setSaved(true); else go('/') }}>{kind === 'block' ? 'Start the next block' : on.size && changes.length ? 'Apply to my plan' : 'Got it'}</button>
  </main>
}
