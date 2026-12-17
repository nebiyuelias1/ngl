import { useEffect, useMemo, useRef, useState } from 'react'
import { db } from '../db'
import { ex, exercises } from '../data/exercises'
import { matches, muscleGroups, rank } from '../data/find'
import { isAllowed, todayCheckin } from '../engine/aches'
import { nextRoutine } from '../engine/daily'
import { nextTarget, pastEntries, round, stepOf } from '../engine/progression'
import { records, setCount, volume } from '../engine/records'
import { streak, XP } from '../engine/rewards'
import type { Entry, Exercise, Session, SetLog } from '../types'
import { Art } from '../ui/Art'
import { clock, go, Icon, NumInput, plural, Sheet, showW, toKg, Top, useAppState, useNow } from '../ui/common'
import { beep, buzz, unlockSound, useWakeLock } from '../ui/device'
import { Video } from '../ui/Video'

const unitOf = (e: Exercise) => e.unit === 'time' ? 'Sec' : e.unit === 'distance' ? 'Metres' : 'Reps'
const nextKind = { normal: 'warmup', warmup: 'drop', drop: 'normal' } as const

export function Gym() {
  const { active, h } = useAppState(), [finished, setFinished] = useState<number | null>(null)
  const done = finished != null ? h.sessions.find(s => s.id === finished) : null
  if (done?.status === 'done') return <Finish s={done} />
  if (!active) return <main className="app full stack"><Top title="Workout" to="/" /><p>No workout is running.</p><button className="btn" onClick={() => go('/')}>Go to Today</button></main>
  return <Live s={active} onDone={() => setFinished(active.id!)} />
}

function Live({ s, onDone }: { s: Session; onDone: () => void }) {
  const { h, settings, notes } = useAppState(), now = useNow(500), u = settings.weight
  const [open, setOpen] = useState<string | null>(null), [menu, setMenu] = useState<number | null>(null), [pick, setPick] = useState<{ at: number | null } | null>(null), [calc, setCalc] = useState<number | null>(null), [ending, setEnding] = useState(false), [pr, setPr] = useState<string | null>(null)
  useWakeLock(true)
  const edit = (f: (s: Session) => void) => db.sessions.where('id').equals(s.id!).modify(f)
  const aches = todayCheckin(h)?.aches ?? []
  const left = s.restUntil ? (s.restUntil - now) / 1000 : 0, rang = useRef(s.restUntil && s.restUntil < Date.now() ? s.restUntil : 0)
  useEffect(() => { if (s.restUntil && left <= 0 && rang.current !== s.restUntil) { rang.current = s.restUntil; beep(990, 0.3, settings.sound); buzz([200, 80, 200]) } }, [left <= 0, s.restUntil])
  useEffect(() => { if (!pr) return; const t = setTimeout(() => setPr(null), 4000); return () => clearTimeout(t) }, [pr])

  const tick = (ei: number, si: number) => {
    unlockSound()
    const e = s.entries[ei], x = ex(e.ex), set = e.sets[si], on = !set.done
    if (on && x.loaded && set.weight == null) { document.getElementById(`w-${ei}-${si}`)?.focus(); return }
    if (on && set.reps == null) { document.getElementById(`r-${ei}-${si}`)?.focus(); return }
    const partner = s.entries.some((p, i) => i !== ei && p.group === e.group && p.sets.some((q, j) => !q.done && j <= si))
    void edit(d => { d.entries[ei].sets[si].done = on; if (on) d.restUntil = Date.now() + (set.kind === 'warmup' ? 30 : partner ? 20 : x.rest) * 1000; else delete d.restUntil })
    if (on && set.kind !== 'warmup') {
      const after = structuredClone(s); after.entries[ei].sets[si].done = true
      const had = records(s, h).some(r => r.ex === e.ex), got = records(after, h).find(r => r.ex === e.ex)
      if (got && !had) { setPr(`New ${got.kind === 'weight' ? 'top weight' : 'strength best'}: ${x.name}, ${showW(got.value, u)} ${u}`); buzz([60, 40, 60, 40, 120]) }
    }
  }
  const setWeight = (ei: number, si: number, kg: number | null) => void edit(d => {
    const sets = d.entries[ei].sets, old = sets[si].weight
    sets.forEach((q, j) => { if (j === si || (j > si && !q.done && q.kind === sets[si].kind && q.weight === old)) q.weight = kg })
  })
  const fresh = (id: string, like?: Entry): Entry => {
    const x = ex(id), lo = like && ex(like.ex).unit === x.unit ? like.lo : x.unit === 'reps' ? 8 : 20, hi = like && ex(like.ex).unit === x.unit ? like.hi : x.unit === 'reps' ? 10 : x.unit === 'time' ? 40 : 30
    const t = nextTarget({ ex: id, lo, hi }, h, { unit: u })
    return { ex: id, group: like?.group ?? `x${Date.now()}`, lo, hi, why: t.why, sets: Array.from({ length: like?.sets.length ?? 3 }, () => ({ kind: 'normal', weight: t.weight, reps: t.reps, done: false })) }
  }
  const total = s.entries.reduce((n, e) => n + e.sets.length, 0), did = s.entries.reduce((n, e) => n + e.sets.filter(q => q.done).length, 0)
  const groups = useMemo(() => [...new Set(s.entries.map(e => e.group))], [s.entries])
  const finish = async () => { await edit(d => { d.status = 'done'; d.finishedAt = Date.now(); d.seconds = Math.min(3 * 3600, Math.round((Date.now() - d.startedAt) / 1000)); d.entries = d.entries.filter(e => e.sets.some(q => q.done)); delete d.restUntil }); onDone() }

  return <main className="app full stack" style={{ paddingBottom: 130 }}>
    <header className="row" style={{ position: 'sticky', top: 0, zIndex: 4, background: 'var(--bg)', margin: '0 -16px', padding: '8px 16px' }}><button className="icon" aria-label="Back to Today" onClick={() => go('/')}><Icon n="back" /></button><div className="grow"><h3>{s.name}</h3><span className="num muted small">{clock((now - s.startedAt) / 1000)}, {did} of {total} sets</span></div><button className="btn sm" onClick={() => setEnding(true)}>Finish</button></header>
    <div className="bar" role="progressbar" aria-label="Sets done" aria-valuenow={did} aria-valuemin={0} aria-valuemax={total}><i style={{ width: `${total ? did / total * 100 : 0}%`, background: 'var(--gym)' }} /></div>
    {did === 0 && <section className="card"><h3>Warm up for 5 minutes</h3><p className="small muted">Easy cardio, then one or two light sets of your first lift. The calculator on each weight exercise suggests them.</p></section>}

    {groups.map(g => { const members = s.entries.map((e, i) => ({ e, i })).filter(x => x.e.group === g); return <section key={g} className="stack" style={{ gap: 6 }}>
      {members.length > 1 && <p className="small muted" style={{ padding: '4px 6px 0' }}>Pair: one set of each, then rest</p>}
      {members.map(({ e, i }) => { const x = ex(e.ex), prev = pastEntries(h, e.ex, true).at(-1)?.entry.sets.filter(q => q.kind === 'normal' && q.done); let n = 0
        return <div className="card" key={`${e.ex}-${i}`}>
          <div className="row"><button className="grow tight" style={{ gap: 2 }} aria-expanded={open === e.ex} onClick={() => setOpen(open === e.ex ? null : e.ex)}><h3>{x.name}{x.perSide ? ', each side' : ''}</h3><span className="small" style={{ color: 'var(--link)' }}>{open === e.ex ? 'Hide demo' : 'Show me how'}</span>{x.part && <span className="small muted">{x.part}</span>}</button>{x.loaded && <button className="btn quiet sm" onClick={() => setCalc(i)}>Calc</button>}<button className="icon" style={{ marginRight: -10 }} aria-label={`Options for ${x.name}`} onClick={() => setMenu(i)}><Icon n="more" /></button></div>
          {open === e.ex && <div className="stack"><Video id={e.ex} /><ul className="cues small">{x.cues.map(q => <li key={q}>{q}</li>)}</ul></div>}
          {e.why && <p className="small muted">{e.why}</p>}{notes[e.ex] && <p className="tag" style={{ justifySelf: 'start' }}>{notes[e.ex]}</p>}
          <table className="sets"><thead><tr><th style={{ width: 40 }}>Set</th><th>Last</th>{x.loaded && <th>{u}{x.perHand ? ' each' : ''}</th>}<th>{unitOf(x)}</th><th style={{ width: 52 }}>Left</th><th style={{ width: 54 }}><span className="sr">Done</span></th></tr></thead><tbody>
            {e.sets.map((q, j) => { if (q.kind === 'normal') n++; const p = q.kind === 'normal' ? prev?.[n - 1] : undefined; return <tr key={j} className={q.done ? 'done' : ''}>
              <td><button className={`kind ${q.kind[0]}`} aria-label={`Set type: ${q.kind}. Tap to change`} onClick={() => edit(d => { const k = d.entries[i].sets[j]; k.kind = nextKind[k.kind] })}>{q.kind === 'normal' ? n : q.kind === 'warmup' ? 'W' : 'D'}</button></td>
              <td className="small muted num">{p ? `${p.weight != null ? `${showW(p.weight, u)}×` : ''}${p.reps}` : '–'}</td>
              {x.loaded && <td><NumInput id={`w-${i}-${j}`} className={`in ${q.weight == null ? 'need' : ''}`} label={`Weight for set ${j + 1} of ${x.name}`} value={q.weight == null ? '' : showW(q.weight, u)} onChange={v => setWeight(i, j, v == null || v < 0 || v > 2000 ? null : toKg(v, u))} /></td>}
              <td><NumInput id={`r-${i}-${j}`} className="in" label={`${unitOf(x)} for set ${j + 1} of ${x.name}`} value={q.reps == null ? '' : String(q.reps)} onChange={v => edit(d => { d.entries[i].sets[j].reps = v == null ? null : Math.min(999, Math.max(0, Math.round(v))) })} /></td>
              <td><select className="in" style={{ appearance: 'none', minWidth: 0, textAlignLast: 'center', fontWeight: 500 }} aria-label={`Reps left in set ${j + 1}, optional`} value={q.rir ?? ''} onChange={v => { const r = v.target.value; void edit(d => { if (r === '') delete d.entries[i].sets[j].rir; else d.entries[i].sets[j].rir = +r }) }}><option value="">–</option>{[0, 1, 2, 3, 4].map(r => <option key={r} value={r}>{r === 4 ? '4+' : r}</option>)}</select></td>
              <td><button className="tick" aria-pressed={q.done} aria-label={`Set ${j + 1} of ${x.name} done`} onClick={() => tick(i, j)}><Icon n="check" /></button></td></tr> })}
          </tbody></table>
          <div className="row between"><button className="btn ghost sm" onClick={() => edit(d => { const l = d.entries[i].sets.at(-1); d.entries[i].sets.push({ kind: 'normal', weight: l?.weight ?? null, reps: l?.reps ?? e.lo, done: false }) })}>Add set</button>{e.sets.length > 1 && !e.sets.at(-1)!.done && <button className="btn ghost sm" onClick={() => edit(d => { d.entries[i].sets.pop() })}>Remove last set</button>}</div>
        </div> })}
    </section> })}
    <button className="btn quiet wide" onClick={() => setPick({ at: null })}>Add exercise</button>

    <div aria-live="polite">{pr && <div className="rest" style={{ top: 'calc(70px + env(safe-area-inset-top))', bottom: 'auto', height: 56, background: 'var(--learn)', color: 'var(--on-learn)' }}><strong>{pr}</strong></div>}</div>
    {left > 0 && <div className="rest" role="timer" aria-label="Rest"><span className="small">Rest</span><span className="num">{clock(left)}</span><button className="btn sm" onClick={() => edit(d => { if (d.restUntil) d.restUntil += 15000 })}>+15</button><button className="btn sm" onClick={() => edit(d => { delete d.restUntil })}>Skip</button></div>}

    {menu != null && s.entries[menu] && <Menu s={s} i={menu} onClose={() => setMenu(null)} edit={edit} onSwap={() => { setPick({ at: menu }); setMenu(null) }} note={notes[s.entries[menu].ex] ?? ''} />}
    {pick && <Sheet title={pick.at == null ? 'Add exercise' : `Swap ${ex(s.entries[pick.at].ex).name}`} onClose={() => setPick(null)}><ExercisePicker like={pick.at == null ? undefined : s.entries[pick.at].ex} allow={x => isAllowed(x, aches) && !s.entries.some(e => e.ex === x.id)} onPick={id => { void edit(d => { if (pick.at == null) d.entries.push(fresh(id)); else d.entries[pick.at] = fresh(id, d.entries[pick.at]) }); setPick(null) }} /></Sheet>}
    {calc != null && s.entries[calc] && <Calc e={s.entries[calc]} onClose={() => setCalc(null)} onWarm={sets => { void edit(d => { d.entries[calc].sets = [...sets, ...d.entries[calc].sets.filter(q => q.kind !== 'warmup' || q.done)] }); setCalc(null) }} />}
    {ending && <Sheet title={did ? 'Finish workout?' : 'Nothing ticked yet'} onClose={() => setEnding(false)}>{did > 0 ? <><p>{did < total ? `${plural(total - did, 'set')} left. Only finished sets are saved.` : 'All sets done.'}</p><button className="btn wide" onClick={finish}>Save workout</button></> : <p>Tick at least one set to save this workout.</p>}
      <button className="btn danger wide" onClick={async () => { await db.sessions.delete(s.id!); go('/') }}>Discard workout</button></Sheet>}
  </main>
}

function Menu({ s, i, onClose, edit, onSwap, note }: { s: Session; i: number; onClose: () => void; edit: (f: (s: Session) => void) => unknown; onSwap: () => void; note: string }) {
  const e = s.entries[i], [text, setText] = useState(note)
  const save = async () => { if (text.trim()) await db.notes.put({ ex: e.ex, text: text.trim() }); else await db.notes.delete(e.ex); onClose() }
  return <Sheet title={ex(e.ex).name} onClose={onClose}>
    <label className="label">Pinned note<input className="field" maxLength={80} placeholder="Seat height 4" value={text} onChange={v => setText(v.target.value)} /></label><button className="btn wide" onClick={save}>Save note</button>
    <button className="btn quiet wide" onClick={onSwap}>Swap exercise</button><button className="btn quiet wide" onClick={() => go(`/exercise/${e.ex}`)}>History and details</button>
    {s.entries.length > 1 && <button className="btn danger wide" onClick={() => { edit(d => { d.entries.splice(i, 1) }); onClose() }}>Remove from this workout</button>}
  </Sheet>
}

export function ExercisePicker({ like, allow, onPick }: { like?: string; allow: (x: Exercise) => boolean; onPick: (id: string) => void }) {
  const [q, setQ] = useState(''), [g, setG] = useState(''), base = like ? ex(like) : null
  const score = (x: Exercise) => base ? (x.pattern === base.pattern ? 2 : 0) + (x.muscles[0] === base.muscles[0] ? 1 : 0) : 0
  const list = exercises.filter(x => !['stretch', 'mobility', 'cardio'].includes(x.pattern) && allow(x) && x.id !== like && (q.trim() ? matches(x, q) : !g || muscleGroups.find(m => m[0] === g)![1](x))).sort((a, b) => (q.trim() ? rank(b, q) - rank(a, q) : 0) || score(b) - score(a) || a.name.localeCompare(b.name))
  return <><input className="field" type="search" aria-label="Search exercises" placeholder="Search exercises" value={q}  onChange={e => setQ(e.target.value)} />{!q.trim() && <div className="scroll">{muscleGroups.map(([n]) => <button key={n} className="chip" aria-pressed={g === n} onClick={() => setG(g === n ? '' : n)}>{n}</button>)}</div>}<div className="card list" style={{ gap: 0 }}>{list.map(x => <button key={x.id} onClick={() => onPick(x.id)} className="row"><span className="grow"><strong>{x.name}</strong><br /><span className="small muted">{x.equip}, {(x.part ?? x.muscles.join(' and ')).toLowerCase()}</span></span>{base && score(x) === 3 && <span className="tag">Similar</span>}</button>)}{!list.length && <p className="muted">Nothing matches.</p>}</div></>
}

/** Warm-up sets and, for barbells, the plates for each side. */
function Calc({ e, onClose, onWarm }: { e: Entry; onClose: () => void; onWarm: (s: SetLog[]) => void }) {
  const { settings: { weight: u } } = useAppState(), x = ex(e.ex), bar = x.equip.startsWith('Barbell'), step = stepOf(x, u)
  const [w, setW] = useState<number | null>(e.sets.find(s => s.kind === 'normal')?.weight ?? null), [barW, setBar] = useState(u === 'kg' ? 20 : 45)
  const warm = w ? [[0.5, 8], [0.75, 4]].map(([p, r]) => ({ weight: round(Math.max(bar ? toKg(barW, u) : step, Math.round(w * p / step) * step)), reps: r })).filter(s => s.weight < w) : []
  const plates: number[] = []; let left = w && bar ? (Number(showW(w, u)) - barW) / 2 : 0
  for (const p of u === 'kg' ? [25, 20, 15, 10, 5, 2.5, 1.25] : [45, 35, 25, 10, 5, 2.5]) while (left >= p - 0.01) { plates.push(p); left -= p }
  return <Sheet title={x.name} onClose={onClose}>
    <label className="label">Working weight ({u}{x.perHand ? ', each hand' : bar ? ', with bar' : ''})<NumInput label="Working weight" value={w == null ? '' : showW(w, u)} onChange={n => setW(n == null || n <= 0 ? null : toKg(Math.min(n, 1000), u))} /></label>
    {bar && <><label className="label">Bar weight ({u})<NumInput label="Bar weight" value={String(barW)} onChange={n => setBar(n ?? 0)} /></label>{w != null && <div className="card"><h3>Plates on each side</h3><p className="num" style={{ fontSize: 22, fontWeight: 700 }}>{plates.length ? plates.join(' + ') : 'Just the bar'}</p>{left > 0.05 && <p className="small muted">{Math.round(left * 100) / 100} {u} per side cannot be made with standard plates.</p>}</div>}</>}
    {warm.length > 0 && <div className="card"><h3>Warm-up sets</h3>{warm.map((s, i) => <p key={i} className="num">{showW(s.weight, u)} {u} × {s.reps}</p>)}<button className="btn" onClick={() => onWarm(warm.map(s => ({ kind: 'warmup', ...s, done: false })))}>Add to workout</button></div>}
  </Sheet>
}

function Finish({ s }: { s: Session }) {
  const { h, settings, plan } = useAppState(), u = settings.weight, recs = records(s, h), st = streak(h)
  return <main className="app full stack">
    <section className="hero t-gym"><Art t="gym" /><div className="tight"><p className="muted">{s.name}</p><h1>{recs.length ? 'Stronger than last time.' : 'That’s in the bank.'}</h1></div>
      <div className="tiles"><div><b className="num" style={{ fontSize: 30 }}>{Math.max(1, Math.round(s.seconds / 60))}</b> min</div><div><b className="num" style={{ fontSize: 30 }}>{setCount(s)}</b> sets</div><div><b className="num" style={{ fontSize: 30 }}>{Math.round(u === 'kg' ? volume(s) : Number(showW(volume(s), u))).toLocaleString()}</b> {u} lifted</div><div><b className="num" style={{ fontSize: 30 }}>{st.days}</b> day streak</div></div></section>
    {recs.length > 0 && <section className="card"><h3>New records</h3>{recs.map(r => <p key={r.ex}><strong>{ex(r.ex).name}</strong><br /><span className="muted small">{r.kind === 'weight' ? 'Heaviest weight' : 'Estimated one-rep max'}: {showW(r.value, u)} {u}</span></p>)}</section>}
    <section className="card"><h3>What changes next time</h3><ul className="list" style={{ listStyle: 'none', padding: 0 }}>{s.entries.map(e => { const t = nextTarget(e, h, { unit: u }); return <li key={e.ex}><div className="row between"><strong>{ex(e.ex).name}</strong><span className="num">{t.weight != null ? `${showW(t.weight, u)} ${u} × ` : ''}{t.reps}{ex(e.ex).unit === 'time' ? ' s' : ex(e.ex).unit === 'distance' ? ' m' : ''}</span></div><span className="small muted">{e.eased ? 'Today was lighter for your aches, so it does not count against you.' : t.why}{t.harder ? ` Ready for ${ex(t.harder).name.toLowerCase()}? You can swap it in from Plan.` : ''}</span></li> })}</ul></section>
    <p className="muted">+{XP.gym} XP. Next gym day: {nextRoutine(plan, h).name.toLowerCase()}.</p>
    <button className="btn wide" onClick={() => go('/')}>Done</button><button className="btn quiet wide" onClick={() => { unlockSound(); go('/circuit/keystone') }}>Add a 9 min trunk finisher</button>
  </main>
}
