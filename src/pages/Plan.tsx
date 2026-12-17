import { useRef, useState, type PointerEvent } from 'react'
import { savePlan, undoPlan } from '../db'
import { circuits } from '../data/circuits'
import { ex } from '../data/exercises'
import { isAllowed, todayCheckin } from '../engine/aches'
import { blockWeek, dayKind, effortCue, estimateMinutes, GYM_LIMIT, nextRoutine, phase } from '../engine/daily'
import { addDays, dayNames, pretty, weekday, weekStart } from '../engine/dates'
import { focusNames, goalNames } from '../engine/focus'
import { activeMinutes } from '../engine/weekly'
import type { Focus, Muscle, Routine, RoutineItem } from '../types'
import { go, Icon, Sheet, Source, useAppState } from '../ui/common'
import { PROGRAM, routinesFor } from '../data/programs'
import { plannedSets } from '../engine/records'
import { Bars } from '../ui/Charts'
import { ExercisePicker } from './Gym'
import { TestSheet } from './Progress'
import type { Tone } from '../ui/Art'

const phaseName = { base: 'Technique weeks', build: 'Building weeks', easier: 'Easier week' }
export function PlanPage() {
  const { plan, h, previous, version } = useAppState(), [edit, setEdit] = useState<string | null>(null), [sheet, setSheet] = useState<'focus' | 'test' | 'undo' | null>(null)
  const wk = blockWeek(plan, h.today), start = weekStart(h.today), ph = phase(plan, h.today), mins = activeMinutes(h)
  let idx = plan.routines.findIndex(r => r.id === nextRoutine(plan, h).id)
  const week = Array.from({ length: 7 }, (_, i) => { const d = addDays(start, i), g = h.sessions.find(s => s.date === d && s.type === 'gym' && s.status === 'done'), r = h.runs.find(x => x.date === d), k = dayKind(plan, d), done = !!(g || r || (d < h.today && h.sessions.some(s => s.date === d && s.status === 'done')))
    let name = k === 'run' ? 'Run' : k === 'rest' ? 'Rest' : d < h.today ? 'Gym' : plan.routines[idx++ % plan.routines.length].name.replace(/ day$/, '').replace('Full body', 'Full'); if (g) { name = g.name.replace(/ day$/, '').replace('Full body', 'Full'); if (d === h.today && k === 'gym') idx-- } else if (r) name = r.kind === 'walk' ? 'Walk' : 'Run'
    const tone: Tone = g ? 'gym' : r ? 'run' : done ? 'move' : k === 'gym' ? 'gym' : k === 'run' ? 'run' : 'rest'; return { d, name, done, tone } })
  return <main className="app stack"><h1>Plan</h1>
    <div className="week">{week.map(x => <div key={x.d} className={`day t-${x.tone} ${x.done ? 'done' : ''} ${x.d === h.today ? 'now' : ''}`}><span className="muted">{dayNames[weekday(x.d)]}</span><i style={{ fontStyle: 'normal', ...(x.done ? {} : { border: `2px solid ${x.tone === 'rest' ? 'var(--line)' : 'var(--c)'}` }) }}>{x.done && <Icon n="check" size={18} />}</i><strong>{x.name}</strong></div>)}</div>
    <section className="card"><div className="row between"><h3>Block {plan.block}: {goalNames[plan.goal]}</h3><span className="muted small">{wk > 6 ? 'Review due' : `Week ${wk} of 6`}</span></div><div className="weeks" aria-hidden>{Array.from({ length: 6 }, (_, i) => <i key={i} className={i < wk ? 'on' : ''} />)}</div><p><strong>{phaseName[ph]}.</strong> {effortCue[ph]}</p>{wk >= 6 && <button className="btn" onClick={() => go('/review/block')}>Open 6-week review</button>}</section>
    <section className="card"><div className="row"><span className="grow"><h3>Focus: {focusNames[plan.focus]}</h3><span className="muted small">Then {focusNames[plan.second].toLowerCase()}. Everything else is maintained.</span></span><button className="btn quiet sm" onClick={() => setSheet('focus')}>Change</button></div>
      <div className="row between small"><span>Activity this week</span><span className="num">{mins.equivalent} of 150 min</span></div><div className="bar"><i style={{ width: `${Math.min(100, mins.equivalent / 1.5)}%`, background: 'var(--run)' }} /></div><p className="small muted">Moderate minutes. Running counts double because it is usually vigorous.</p></section>

    <h2 className="section">Gym sessions</h2><UpgradeCard />
    <section className="card"><h3>Sets per muscle in a planned week</h3><Bars mark={10} markLabel="10 sets, where muscle growth was enhanced (ACSM 2026)" data={(Object.entries(plannedSets(plan)) as [Muscle, number][]).filter(([m, v]) => v > 0 || m !== 'adductors').map(([m, v]) => ({ label: m[0].toUpperCase() + m.slice(1), value: v }))} /><details><summary>Why not one muscle per day?</summary><div className="stack" style={{ paddingTop: 8 }}><p className="small">What counts most is the work each muscle gets in a week. With 2 or 3 gym days, training a muscle on only one of them means missing that day skips it for the whole week. So each day has its own emphasis and the big muscles come up more than once.</p><Source id="split" /><Source id="vary" /></div></details></section>{plan.routines.map(r => <section className="card" key={r.id}><div className="row"><span className="grow"><h3>{r.name}</h3><span className="muted small">{r.focus}, about {estimateMinutes(r.items)} min</span></span><button className="btn quiet sm" onClick={() => setEdit(r.id)}>Edit</button></div><p className="small">{r.items.map(i => ex(i.ex).name).join(', ')}</p></section>)}

    <h2 className="section">Circuits</h2><p className="muted small" style={{ marginTop: -8 }}>For busy days, variety or a finisher. They add to your lifting rather than replace it.</p><div className="tiles">{circuits.map(c => <button key={c.id} className="tile tight" onClick={() => go(`/circuit/${c.id}`)}><span className={`blob t-${c.type === 'Recovery' ? 'move' : c.type === 'Strength' ? 'gym' : 'run'}`}><Icon n="play" /></span><h3>{c.name}</h3><span className="small muted">{Math.round((c.stations.length * c.rounds * (c.work + c.rest)) / 60)} min, {c.type.toLowerCase()}{c.gym ? '' : ', no gym'}</span></button>)}</div>

    <h2 className="section">Tools</h2><section className="card list" style={{ gap: 0 }}>{([['Exercise library', 'Every demo, with easier and harder versions', () => go('/library')], ['Test yourself', 'Flexibility and a 2 km run, every 2 weeks', () => setSheet('test')], ['Training days and units', 'Change your week', () => go('/settings')], ...(previous ? [['Undo the last plan change', version.notes[0], () => setSheet('undo')] as const] : [])] as const).map(([t, s, f]) => <button key={t} className="row" onClick={f}><span className="grow"><strong>{t}</strong><br /><span className="small muted">{s}</span></span><Icon n="arrow" size={20} /></button>)}</section>

    {edit && <RoutineEditor r={plan.routines.find(r => r.id === edit)!} onClose={() => setEdit(null)} />}{sheet === 'test' && <TestSheet onClose={() => setSheet(null)} />}
    {sheet === 'undo' && <Sheet title="Undo this change?" onClose={() => setSheet(null)}><ul className="cues">{version.notes.map(n => <li key={n}>{n}</li>)}</ul><p className="muted small">Made on {pretty(version.date)}. Your logged training stays.</p><button className="btn wide" onClick={async () => { await undoPlan(); setSheet(null) }}>Undo</button></Sheet>}
    {sheet === 'focus' && <Sheet title="Choose your focus" onClose={() => setSheet(null)}>{(Object.keys(focusNames) as Focus[]).map(f => <button key={f} className={`opt ${f === plan.focus ? 'right' : ''}`} onClick={async () => { await savePlan({ ...plan, focus: f, second: f === plan.second ? plan.focus : plan.second, focusPinned: true }, [`Focus set to ${focusNames[f]}`]); setSheet(null) }}><strong>{focusNames[f]}</strong><br /><span className="small">{{ mobility: 'Trunk control and stretching come first.', strength: 'Extra sets on main lifts in building weeks.', cardio: 'Longer runs, and faster minutes when you are ready.', nutrition: 'Food lessons and habits come first.', recovery: 'Sleep and stress lessons and habits come first.' }[f]}</span></button>)}{plan.focusPinned ? <button className="btn quiet wide" onClick={async () => { await savePlan({ ...plan, focusPinned: false }, ['Focus follows your progress again']); setSheet(null) }}>Let the app choose again</button> : <p className="small muted">The app will keep your choice until you hand it back.</p>}</Sheet>}
  </main>
}

/** Offers the newer built-in sessions to anyone whose plan was made before them. */
export function UpgradeCard() {
  const { plan } = useAppState(), [open, setOpen] = useState(false), next = routinesFor(plan.gymDays.length)
  if ((plan.program ?? 1) >= PROGRAM) return null
  return <><button className="card row" style={{ display: 'flex' }} onClick={() => setOpen(true)}><span className="blob t-gym"><Icon n="plus" /></span><span className="grow"><h3>Fuller gym sessions are ready</h3><span className="muted small">More muscles in each session, including arms and side shoulders.</span></span><Icon n="arrow" /></button>
    {open && <Sheet title="Fuller gym sessions" onClose={() => setOpen(false)}>{next.map(r => <section className="card" key={r.id}><h3>{r.name}</h3><p className="small muted">{r.focus}, about {estimateMinutes(r.items)} min</p><p className="small">{r.items.map(i => ex(i.ex).name).join(', ')}</p></section>)}<p className="small muted">This replaces your current gym sessions, including any edits. Your logged training stays, and you can undo it from Plan.</p>
      <button className="btn wide" onClick={async () => { await savePlan({ ...plan, routines: next, program: PROGRAM }, ['Switched to the fuller gym sessions']); setOpen(false) }}>Use these sessions</button><button className="btn quiet wide" onClick={async () => { await savePlan({ ...plan, program: PROGRAM }, ['Kept your own gym sessions']); setOpen(false) }}>Keep mine</button></Sheet>}</>
}

/** Drag by the handle, or focus it and use the arrow keys. */
function RoutineEditor({ r, onClose }: { r: Routine; onClose: () => void }) {
  const { plan, h } = useAppState(), [items, setItems] = useState<RoutineItem[]>(() => structuredClone(r.items)), [swap, setSwap] = useState<number | 'add' | null>(null), [lift, setLift] = useState<number | null>(null), list = useRef<HTMLDivElement>(null)
  const move = (a: number, b: number) => setItems(x => { if (b < 0 || b >= x.length) return x; const g = x.map(i => i.group), y = [...x]; y.splice(b, 0, ...y.splice(a, 1)); return y.map((i, k) => ({ ...i, group: g[k] })) })
  const drag = (e: PointerEvent) => { if (lift == null || !list.current) return; const rows = [...list.current.children], to = rows.findIndex(c => { const b = c.getBoundingClientRect(); return e.clientY >= b.top && e.clientY <= b.bottom }); if (to >= 0 && to !== lift) { move(lift, to); setLift(to) } }
  const mins = estimateMinutes(items), set = (i: number, p: Partial<RoutineItem>) => setItems(x => x.map((y, k) => k === i ? { ...y, ...p } : y))
  const choose = (id: string) => { const u = ex(id).unit, base = u === 'time' ? { lo: 20, hi: 40 } : u === 'distance' ? { lo: 20, hi: 30 } : { lo: 8, hi: 10 }
    if (swap === 'add') setItems(x => [...x, { ex: id, sets: 2, group: String.fromCharCode(Math.max(64, ...x.map(i => i.group.charCodeAt(0))) + 1), ...base }]); else if (swap != null) set(swap, { ex: id, ...(ex(items[swap].ex).unit === u ? {} : base) }); setSwap(null) }
  if (swap != null) return <Sheet title={swap === 'add' ? 'Add exercise' : `Swap ${ex(items[swap].ex).name}`} onClose={() => setSwap(null)}><ExercisePicker like={swap === 'add' ? undefined : items[swap].ex} allow={x => isAllowed(x, todayCheckin(h)?.aches ?? []) && !items.some(i => i.ex === x.id)} onPick={choose} /></Sheet>
  return <Sheet title={r.name} onClose={onClose}><p className="small muted">Drag to reorder. Neighbours with the same letter are done as a pair.</p>
    <div ref={list} className="card list" style={{ gap: 0 }}>{items.map((i, k) => <div key={i.ex} className={`row ${lift === k ? 'lifted' : ''}`}><button className="icon drag" style={{ width: 34, marginLeft: -8 }} aria-label={`Move ${ex(i.ex).name}. Use arrow keys`} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); setLift(k) }} onPointerMove={drag} onPointerUp={() => setLift(null)} onPointerCancel={() => setLift(null)} onKeyDown={e => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') { e.preventDefault(); move(k, k + (e.key === 'ArrowUp' ? -1 : 1)) } }}><Icon n="grip" /></button>
      <div className="grow tight"><strong>{ex(i.ex).name}</strong><div className="row gap6 small"><span className="tag">{i.group}</span><button style={{ width: 36, minHeight: 36, textAlign: 'center' }} aria-label={`Fewer sets of ${ex(i.ex).name}`} disabled={i.sets < 2} onClick={() => set(k, { sets: i.sets - 1 })}>−</button><span className="num" style={{ whiteSpace: 'nowrap' }}>{i.sets} × {i.lo}–{i.hi}</span><button style={{ width: 36, minHeight: 36, textAlign: 'center' }} aria-label={`More sets of ${ex(i.ex).name}`} disabled={i.sets > 4} onClick={() => set(k, { sets: i.sets + 1 })}>+</button></div></div>
      <button className="btn ghost sm" style={{ width: 'auto' }} onClick={() => setSwap(k)}>Swap</button><button className="icon" style={{ width: 34, marginRight: -8 }} aria-label={`Remove ${ex(i.ex).name}`} disabled={items.length < 2} onClick={() => setItems(x => x.filter((_, n) => n !== k))}><Icon n="close" size={18} /></button></div>)}</div>
    <button className="btn quiet wide" onClick={() => setSwap('add')}>Add exercise</button><p className={mins > GYM_LIMIT ? 'tag care' : 'muted small'}>About {mins} min{mins > GYM_LIMIT ? `. Over ${GYM_LIMIT}, so the app will trim sets on the day.` : '.'}</p>
    <button className="btn wide" onClick={async () => { await savePlan({ ...plan, routines: plan.routines.map(x => x.id === r.id ? { ...x, items } : x) }, [`${r.name} edited`]); onClose() }}>Save changes</button></Sheet>
}
