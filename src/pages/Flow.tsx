import { useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../db'
import { circuits } from '../data/circuits'
import { ex } from '../data/exercises'
import { acheAverage, GENTLE, LIGHTER, swapFor, todayCheckin, worst } from '../engine/aches'
import { toDay } from '../engine/dates'
import { buildMobility, buildRecovery, mobilityVariant, readyFor, type Step } from '../engine/mobility'
import { streak, XP } from '../engine/rewards'
import type { SessionType } from '../types'
import { Art, type Tone } from '../ui/Art'
import { clock, go, Icon, Seg, Top, useAppState, useNow } from '../ui/common'
import { beep, buzz, unlockSound, useWakeLock } from '../ui/device'
import { Video } from '../ui/Video'

interface Phase { kind: 'ready' | 'work' | 'rest'; ex: string; side?: string; seconds: number; part: string }
interface Info { type: SessionType; ref: string; name: string; about: string; tone: Tone; notes: string[] }

const fromSteps = (s: Step[]): Phase[] => s.flatMap((x, i) => [{ kind: 'ready', ex: x.ex, side: x.side, seconds: readyFor(s, i), part: x.part }, { kind: 'work', ex: x.ex, side: x.side, seconds: x.seconds, part: x.part }] as Phase[])

export function MobilityFlow() {
  const { plan, h } = useAppState(), [fixed] = useState(() => ({ p: fromSteps(buildMobility(plan, h)), v: mobilityVariant(h) }))
  return <Flow phases={fixed.p} info={{ type: 'mobility', ref: fixed.v, name: `Mobility ${fixed.v}`, about: plan.trunk === 'full' ? 'Trunk control first, then two long stretches.' : 'A short dose of trunk control, then more stretching.', tone: 'move', notes: ['Stretch to a mild pull. Harder is not better.', 'Breathe normally. Switch the bent knee halfway through curl-ups.', 'Stop anything that sends pain down your leg.'] }} />
}
export function RecoveryFlow({ minutes }: { minutes: 10 | 20 | 30 }) {
  const { h } = useAppState(), [phases] = useState(() => fromSteps(buildRecovery(minutes, h)))
  return <Flow phases={phases} info={{ type: 'recovery', ref: String(minutes), name: `${minutes} min recovery`, about: 'Slow, easy movement for sore or rest days.', tone: 'move', notes: ['Nothing here should feel like effort.', 'Skip anything that hurts.'] }} />
}
export function CircuitFlow({ id }: { id: string }) {
  const { h } = useAppState(), c = circuits.find(x => x.id === id), level = worst(todayCheckin(h)), red = todayCheckin(h)?.redFlag
  const [{ phases, notes }] = useState(() => {
    if (!c) return { phases: [] as Phase[], notes: [] as string[] }
    const aches = todayCheckin(h)?.aches ?? [], used = new Set(c.stations), swaps: string[] = []
    const st = c.stations.flatMap(x => { const to = swapFor(x, aches, used); if (to !== x) swaps.push(to ? `${ex(x).name} → ${ex(to).name} for your aches.` : `${ex(x).name} skipped for your aches.`); if (to) used.add(to); return to ? [to] : [] })
    const out: Phase[] = []
    for (let r = 0; r < c.rounds; r++) st.forEach((s, i) => { const part = `Round ${r + 1} of ${c.rounds}`, side = ex(s).perSide ? 'switch sides halfway' : undefined; out.push({ kind: out.length ? 'rest' : 'ready', ex: s, side, seconds: out.length ? c.rest : 10, part: i === 0 && r ? `${part} next` : part }, { kind: 'work', ex: s, side, seconds: c.work, part }) })
    return { phases: out, notes: swaps }
  })
  if (!c) return <main className="app full"><Top title="Circuit not found" to="/plan" /></main>
  const hard = c.type !== 'Recovery' && id !== 'keystone', settled = acheAverage(h, 'worst', 0, 14)
  if (red || (hard && level >= GENTLE)) return <main className="app full stack"><Top title={c.name} /><p>Not today. You reported {red ? 'a warning sign' : 'a strong ache'}, so this circuit is off until that settles.</p>{!red && <button className="btn" onClick={() => go('/recovery/10')}>Gentle 10 min instead</button>}</main>
  if (hard && (level >= LIGHTER || settled.avg > 3)) notes.length || notes.push('Your aches have been up lately. Keep the effort easy, or pick a recovery session.')
  return <Flow phases={phases} info={{ type: c.type === 'Recovery' ? 'recovery' : 'circuit', ref: id, name: c.name, about: c.about, tone: c.type === 'Recovery' ? 'move' : c.type === 'Strength' ? 'gym' : 'run', notes: [...notes, ...(c.gym && c.type !== 'Recovery' ? ['Use light weights you could lift about 20 times, and set them out first.'] : []), 'Clean form beats speed.'] }} />
}

function Flow({ phases, info }: { phases: Phase[]; info: Info }) {
  const { settings, h } = useAppState()
  const [i, setI] = useState(-1), [end, setEnd] = useState(0), [held, setHeld] = useState<number | null>(null), [saved, setSaved] = useState<'full' | 'part' | null>(null), [leaving, setLeaving] = useState(false), [waiting, setWaiting] = useState(false)
  const wait = settings.demos !== 'auto'
  const done = useRef<Set<number>>(new Set()), saving = useRef(false), lastBeep = useRef('')
  const running = i >= 0 && !saved, now = useNow(100, running && held == null), p = phases[i]
  const left = !p ? 0 : held ?? Math.max(0, (end - now) / 1000)
  useWakeLock(running && (held == null || waiting))
  const total = useMemo(() => phases.reduce((n, x) => n + x.seconds, 0), [phases])

  const save = async () => {
    if (saving.current) return
    saving.current = true
    const holds: Record<string, number> = {}; let work = 0
    for (const k of done.current) { const x = phases[k]; work += x.seconds; if (ex(x.ex).pattern === 'stretch') holds[x.ex] = (holds[x.ex] ?? 0) + x.seconds }
    const all = phases.filter(x => x.kind === 'work').reduce((n, x) => n + x.seconds, 0), ok = work >= all / 2
    if (ok) await db.sessions.add({ date: toDay(new Date()), type: info.type, ref: info.ref, name: info.name, status: 'done', startedAt: Date.now() - total * 1000, finishedAt: Date.now(), seconds: Math.round(total * work / all), entries: [], holds })
    setSaved(ok ? 'full' : 'part'); setLeaving(false)
  }
  /* The first time an exercise comes up, the clock stops until you have watched the demo and say you are ready. */
  const isNew = (k: number) => phases[k].kind !== 'work' && phases.findIndex(x => x.ex === phases[k].ex) === k
  const jump = (k: number, from = Date.now()) => {
    if (k >= phases.length) { void save(); return }
    const t = Math.max(0, k); setI(t)
    if (wait && isNew(t)) { setWaiting(true); setHeld(Math.min(5, phases[t].seconds)); return }
    if (held == null || waiting) { setHeld(null); setEnd(from + phases[t].seconds * 1000) } else setHeld(phases[t].seconds)
    setWaiting(false)
  }
  const pause = () => { if (held == null) setHeld(left); else { unlockSound(); setWaiting(false); setEnd(Date.now() + held * 1000); setHeld(null) } }

  /* The next phase starts from when this one should have ended, so small delays never add up. */
  useEffect(() => {
    if (!running || held != null || !p) return
    const ms = end - Date.now()
    if (ms <= 0) { if (p.kind === 'work') done.current.add(i); const on = phases[i + 1]; beep(on?.kind === 'work' ? 1180 : 660, 0.35, settings.sound); buzz(on?.kind === 'work' ? 200 : [80, 60, 80]); jump(i + 1, end); return }
    const s = Math.ceil(ms / 1000)
    if (s <= 3 && lastBeep.current !== `${i}-${s}`) { lastBeep.current = `${i}-${s}`; beep(880, 0.1, settings.sound) }
  }, [now, end, i, held, running])
  /* Leaving the app pauses, so a locked phone does not finish the session for you. */
  const live = useRef({ end, held, running }); live.current = { end, held, running }
  useEffect(() => { const f = () => { const l = live.current; if (document.hidden && l.running && l.held == null) setHeld(Math.max(0, (l.end - Date.now()) / 1000)) }; document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f) }, [])

  if (!phases.length) return <main className="app full stack"><Top title={info.name} to="/" /><p>There is nothing safe to suggest with today’s check-in. Rest, and get advice if you are worried.</p></main>
  if (saved) return <main className="app full stack"><section className={`hero t-${info.tone}`} style={{ minHeight: 340, alignContent: 'end' }}><Art t={info.tone} /><h1>{saved === 'full' ? 'Nice and loose.' : 'Stopped early.'}</h1><p>{saved === 'full' ? `${info.name} is done. +${XP[info.type]} XP, and your streak is ${streak(h).days}.` : 'Less than half was finished, so this one is not counted. No harm done.'}</p></section><button className="btn wide" onClick={() => go('/')}>Done</button></main>
  if (i < 0) { const list = [...new Map(phases.filter(x => x.kind === 'work').map(x => [x.ex, x])).values()]
    return <main className="app full stack"><Top title="" /><section className={`hero t-${info.tone}`}><Art t={info.tone} /><div className="tight"><p>{Math.round(total / 60)} min</p><h1>{info.name}</h1></div><p>{info.about}</p><button className="btn wide" onClick={() => { unlockSound(); jump(0) }}>Start</button></section>
      <section className="card"><h3>Demo videos</h3><Seg label="Demo videos" value={wait ? 'wait' : 'auto'} onChange={demos => db.settings.update('me', { demos })} options={[['wait', 'Wait for me'], ['auto', 'Keep moving']]} /><p className="small muted">{wait ? 'The clock stops at each new exercise until you tap I’m ready. Watching adds to the time above.' : 'Runs hands-free, with a few seconds to get into position.'}</p></section>
      <section className="card"><ul className="cues">{info.notes.map(n => <li key={n}>{n}</li>)}</ul></section>
      <section className="card list" style={{ gap: 0 }}>{list.map(x => <a key={x.ex} href={`#/exercise/${x.ex}`} className="row" style={{ color: 'inherit', textDecoration: 'none' }}><span className="grow">{ex(x.ex).name}</span><span className="muted num">{x.seconds} s{ex(x.ex).perSide && info.type !== 'circuit' ? ' each side' : ''}</span></a>)}</section></main> }

  const e = ex(p.ex), next = phases.slice(i + 1).find(x => x.kind === 'work' && (p.kind === 'work')), before = phases.slice(0, i).reduce((n, x) => n + x.seconds, 0)
  const prevWork = () => { const k = phases.slice(0, i).findLastIndex(x => x.kind !== 'work'); jump(p.kind === 'work' && k > 0 ? Math.max(0, phases.slice(0, k).findLastIndex(x => x.kind !== 'work')) : Math.max(0, k)) }
  return <div className={`flowbg t-${p.kind === 'work' ? info.tone : 'rest'}`}><main className="app full flow">
    <header className="stack" style={{ gap: 10 }}><div className="row between"><button className="icon" aria-label="End session" onClick={() => { if (held == null) pause(); setLeaving(true) }}><Icon n="close" /></button><span>{p.part}</span><span className="num">{clock(total - before - (p.seconds - left))}</span></div><div className="bar"><i style={{ width: `${((before + p.seconds - left) / total) * 100}%` }} /></div></header>
    <Video key={p.ex} id={p.ex} auto />
    <div className="tight" style={{ justifyItems: 'center', textAlign: 'center' }}><p>{waiting ? 'Watch first. The clock is stopped.' : p.kind === 'work' ? 'Go' : p.kind === 'rest' ? 'Rest. Coming up' : 'Get ready'}</p><h1 style={{ maxWidth: 'none', fontSize: 32 }}>{e.name}</h1>{p.side && <p><strong>{p.side === 'Left' || p.side === 'Right' ? `${p.side} side` : p.side}</strong></p>}</div>
    {waiting ? <ul className="cues" style={{ justifySelf: 'center', maxWidth: 330 }}>{e.cues.map(c => <li key={c}>{c}</li>)}</ul> : <div className="clock" role="timer" aria-label="Time left">{Math.ceil(left)}</div>}
    <div className="stack"><p className="small" style={{ textAlign: 'center', minHeight: 42 }}>{waiting ? `Then ${phases[i + 1]?.seconds ?? 0} seconds of work.` : p.kind === 'work' && next ? `Next: ${ex(next.ex).name}${next.side === 'Left' || next.side === 'Right' ? `, ${next.side.toLowerCase()}` : ''}` : e.cues[0]}</p>
      <div className="row" style={{ justifyContent: 'center', gap: 18 }}><button className="icon" aria-label="Previous" onClick={prevWork}><Icon n="prev" size={30} /></button><button className="btn" style={{ width: 150, minHeight: 62 }} onClick={pause}><Icon n={held == null ? 'pause' : 'play'} />{held == null ? 'Pause' : waiting ? 'I’m ready' : 'Go on'}</button><button className="icon" aria-label="Skip" onClick={() => jump(i + 1)}><Icon n="next" size={30} /></button></div></div>
    {leaving && <div className="back"><div className="sheet" role="dialog" aria-modal="true" aria-label="End session" style={{ color: 'var(--ink)' }}><h2>End here?</h2><p>It counts if you finished at least half.</p><button className="btn wide" style={{ background: 'var(--accent)', color: 'var(--on-accent)' }} onClick={() => { setLeaving(false); if (!waiting) pause() }}>Keep going</button><button className="btn quiet wide" style={{ background: 'var(--sunk)', color: 'var(--ink)' }} onClick={save}>End session</button></div></div>}
  </main></div>
}
