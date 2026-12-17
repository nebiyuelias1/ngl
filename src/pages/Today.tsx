import { useState } from 'react'
import { db, toggleHabit } from '../db'
import { areaNames, ex } from '../data/exercises'
import { habit } from '../data/habits'
import { GENTLE, LIGHTER, todayCheckin } from '../engine/aches'
import { buildGym, dayKind, effortCue, modeOf, nextRoutine, phase } from '../engine/daily'
import { addDays, pretty, toDay, weekday } from '../engine/dates'
import { dailyGame, nextLesson } from '../engine/learning'
import { buildMobility, mobilityVariant, routineSeconds } from '../engine/mobility'
import { runToday } from '../engine/running'
import { streak } from '../engine/rewards'
import { blockDue, weeklyDue } from '../engine/weekly'
import type { Ache, Area, CheckIn, Run } from '../types'
import { Art } from '../ui/Art'
import { Changes, go, Icon, NumInput, plural, Seg, Sheet, useAppState, MI } from '../ui/common'
import { unlockSound } from '../ui/device'
import { gameNames } from './Games'
import { UpgradeCard } from './Plan'
import type { Routine } from '../types'

export function Today() {
  const { plan, h, settings, active } = useAppState()
  const [sheet, setSheet] = useState<'check' | 'run' | 'other' | null>(null), [ignoreTired, setIgnore] = useState(false), [choice, setChoice] = useState<'gym' | 'run' | null>(null), [routineId, setRoutine] = useState<string | null>(null)
  const c = todayCheckin(h), mode = modeOf(h), s = streak(h)
  const gymDone = h.sessions.find(x => x.date === h.today && x.type === 'gym' && x.status === 'done'), runDone = h.runs.find(r => r.date === h.today), mobDone = h.sessions.some(x => x.date === h.today && x.type === 'mobility' && x.status === 'done')
  const kind = choice ?? dayKind(plan, h.today)
  const routine = plan.routines.find(r => r.id === routineId) ?? nextRoutine(plan, h)
  const day = buildGym(routine, plan, h, { unit: settings.weight, ignoreTired }), run = runToday(plan, h)
  const steps = buildMobility(plan, h), hb = habit(plan.habit), habitOn = h.habits.some(x => x.date === h.today && x.habit === plan.habit && x.done)
  const lesson = nextLesson(plan, h), lessonDone = h.lessons.some(l => l.date === h.today), game = dailyGame(h.today), gameDone = h.games.some(g => g.date === h.today)
  const hello = new Date().getHours(), greet = hello < 12 ? 'Morning' : hello < 18 ? 'Afternoon' : 'Evening'

  const start = async (r: Routine) => {
    unlockSound()
    const g = buildGym(r, plan, h, { unit: settings.weight, ignoreTired })
    await db.sessions.add({ date: toDay(new Date()), type: 'gym', ref: r.id, name: r.name, status: 'active', startedAt: Date.now(), seconds: 0, entries: g.entries })
    go('/gym')
  }
  const other = <button className="btn ghost sm" style={{ justifySelf: 'start' }} onClick={() => setSheet('other')}>Do something else</button>

  let hero
  if (active) hero = <section className="hero t-gym"><Art t="gym" /><div className="tight"><p className="muted">Workout in progress</p><h1>{active.name}</h1></div><button className="btn" onClick={() => { unlockSound(); go('/gym') }}>Carry on</button></section>
  else if (mode === 'stop') hero = <section className="card stop"><h1>No training today</h1><p>You reported a warning sign. Get medical care before you exercise. Go to emergency care for symptoms in both legs, numbness around the genitals or anus, bladder or bowel changes, chest pain, or after a serious accident.</p><button className="btn danger" onClick={() => setSheet('check')}>Change today’s check-in</button></section>
  else if (mode === 'gentle') hero = <section className="hero t-rest"><Art t="rest" /><div className="tight"><p className="muted">Strong ache today</p><h1>Keep it gentle</h1></div><p>No lifting or running. An easy 10 minutes on the mat, or a slow walk, only if it feels fine. Your workout waits for you.</p><div className="row wrap"><button className="btn" onClick={() => { unlockSound(); go('/recovery/10') }}>Gentle 10 min</button><button className="btn quiet" onClick={() => setSheet('run')}>Log a walk</button></div></section>
  else if (kind === 'gym' && gymDone && !choice) hero = <section className="hero t-gym"><Art t="gym" /><div className="tight"><p className="muted">{gymDone.name}</p><h1>Done. Nice work.</h1></div><p>Next time: {nextRoutine(plan, h).name.toLowerCase()}.</p>{other}</section>
  else if (kind === 'gym') hero = <section className="hero t-gym"><Art t="gym" />
    <div className="tight"><p className="muted">About {day.minutes} min, {plural(day.entries.length, 'exercise')}</p><h1>{routine.name}</h1><p>{routine.focus}</p></div>
    <ul className="list" style={{ listStyle: 'none', padding: 0, '--line': 'color-mix(in srgb, currentColor 22%, transparent)' } as React.CSSProperties}>{day.entries.map(e => <li key={e.ex} style={{ padding: '4px 0' }}><a href={`#/exercise/${e.ex}`} className="row" style={{ color: 'inherit', textDecoration: 'none', minHeight: 40 }}><span className="grow">{ex(e.ex).name}{ex(e.ex).part && <span className="small muted">{ex(e.ex).part}</span>}</span><span className="num">{e.sets.length} × {e.lo === e.hi ? e.hi : `${e.lo}–${e.hi}`}{ex(e.ex).unit === 'time' ? ' s' : ex(e.ex).unit === 'distance' ? ' m' : ''}</span></a></li>)}</ul>
    <p className="small">{effortCue[phase(plan, h.today)]}</p>
    <div className="row wrap"><button className="btn" onClick={() => start(routine)}>Start workout</button>{other}</div></section>
  else if (kind === 'run' && runDone && !choice) hero = <section className="hero t-run"><Art t="run" /><div className="tight"><p>{runDone.minutes} min logged</p><h1>{runDone.kind === 'walk' ? 'Walk done.' : 'Run done.'}</h1></div><p>That counts towards your week.</p>{other}</section>
  else if (kind === 'run') hero = <section className="hero t-run"><Art t="run" /><div className="tight"><p>{run.kind === 'walk' ? 'No-impact day' : 'Run day'}</p><h1>{run.title}</h1></div><p>{run.how}</p><p className="small">{run.why}</p><div className="row wrap"><button className="btn" onClick={() => setSheet('run')}>Log it</button>{other}</div></section>
  else hero = <section className="hero t-rest"><Art t="rest" /><div className="tight"><p className="muted">Nothing to prove today</p><h1>Rest day</h1></div><p>Mobility and a short lesson are enough. Rest is when training turns into fitness.</p><div className="row wrap"><button className="btn" onClick={() => { unlockSound(); go('/recovery/20') }}>Easy 20 min</button>{other}</div></section>

  return <main className="app stack">
    <header className="row between"><div><p className="mark">ngl<b>.</b></p><p className="muted small">{greet}. {['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][weekday(h.today)]}, {pretty(h.today)}</p></div>
      <div className="row gap6"><a href="#/learn" className="chip num" style={{ color: 'inherit', textDecoration: 'none', gap: 4, background: 'var(--surface)', fontWeight: 700 }} aria-label={`${s.days}-day streak, ${s.freezes} freezes`}><span style={{ color: 'var(--run)', display: 'grid' }}><Icon n="flame" size={20} /></span>{s.days}</a><a className="icon" href="#/settings" aria-label="Settings" style={{ color: 'inherit' }}><Icon n="settings" /></a></div></header>

    {blockDue(plan, h) ? <button className="card row" style={{ display: 'flex' }} onClick={() => go('/review/block')}><span className="grow"><h3>Your 6-week review is ready</h3><span className="muted small">See what changed and pick the next goal.</span></span><Icon n="arrow" /></button>
      : weeklyDue(h, settings.started) && <button className="card row" style={{ display: 'flex' }} onClick={() => go('/review/week')}><span className="grow"><h3>Your coach’s note is ready</h3><span className="muted small">A look at your week and what should change.</span></span><Icon n="arrow" /></button>}

    {!c ? <button className="card row" style={{ display: 'flex' }} onClick={() => setSheet('check')}><span className="grow"><h3>How’s the body, honestly?</h3><span className="muted small">15 seconds. Today’s plan adjusts to it.</span></span><span className="btn sm">Check in</span></button>
      : <button className="row between small" style={{ padding: '2px 6px', minHeight: 40 }} onClick={() => setSheet('check')}><span>{c.aches.length ? c.aches.map(a => `${areaNames[a.area]} ${a.level}/10`).join(', ') : 'Nothing aches'}. Energy {c.energy}/5{c.sleep ? `, slept ${c.sleep} h` : ''}</span><u>Edit</u></button>}

    {!active && <UpgradeCard />}
    {hero}
    {!active && kind === 'gym' && !(gymDone && !choice) && day.changes.length > 0 && <section className="card"><h3>What changed today, and why</h3><Changes items={day.changes} />
      {day.changes.some(x => x.id === 'tired') && <button className="btn quiet sm" onClick={() => setIgnore(true)}>I feel fine, keep all sets</button>}{day.changes.some(x => x.id.startsWith('swap')) && <p className="small muted">You can swap any exercise during the workout.</p>}</section>}

    {kind === 'gym' && plan.runDays.includes(weekday(h.today)) && !runDone && (mode === 'normal' || mode === 'lighter') && <button className="card row" style={{ display: 'flex' }} onClick={() => setSheet('run')}><span className="blob t-run"><Icon n="arrow" /></span><span className="grow"><h3>{run.title}</h3><span className="muted small">Also a run day. Lift first, then run. Tap to log it.</span></span></button>}

    {mode !== 'stop' && mode !== 'gentle' && <button className="card row" style={{ display: 'flex' }} onClick={() => { unlockSound(); go('/mobility') }}><span className="blob t-move"><Icon n={mobDone ? 'check' : 'play'} /></span><span className="grow"><h3>{mobDone ? 'Mobility done' : `Mobility ${mobilityVariant(h)}`}</h3><span className="muted small">{mobDone ? 'Go again if you like.' : `${Math.round(routineSeconds(steps) / 60)} min: ${[...new Set(steps.filter(x => x.part === 'Stretch').map(x => ex(x.ex).name.toLowerCase()))].slice(0, 2).join(', ')} and trunk control`}</span></span></button>}

    <button className="card row" style={{ display: 'flex' }} role="checkbox" aria-checked={habitOn} onClick={() => toggleHabit(plan.habit, h.today, !habitOn)}><span className="blob" style={{ background: habitOn ? 'var(--ink)' : 'var(--sunk)', color: habitOn ? 'var(--bg)' : 'var(--muted)' }}><Icon n="check" /></span><span className="grow"><h3>{hb.levels[plan.habitLevel]}</h3><span className="muted small">{hb.why}</span></span></button>

    <div className="tiles">
      {lesson && <button className="tile tight" onClick={() => go(`/lesson/${lesson.lesson.id}`)}><span className="blob t-learn"><Icon n={lessonDone ? 'check' : 'learn'} /></span><h3>{lesson.lesson.title}</h3><span className="muted small">{lessonDone ? 'One more lesson?' : lesson.why}</span></button>}
      <button className="tile tight" onClick={() => go(`/game/${game}`)}><span className="blob t-run"><Icon n={gameDone ? 'check' : 'play'} /></span><h3>{gameNames[game]}</h3><span className="muted small">{gameDone ? 'Played today' : 'Today’s 1-minute game'}</span></button>
    </div>
    {s.usedFreeze && !s.doneToday && <p className="small muted">A streak freeze covered a missed day. Any activity today keeps it going.</p>}

    {sheet === 'check' && <CheckSheet now={c} last={h.checkins.filter(x => x.date < h.today && x.date >= addDays(h.today, -3)).sort((a, b) => a.date.localeCompare(b.date)).at(-1)} today={h.today} onClose={() => setSheet(null)} />}
    {sheet === 'run' && <RunSheet suggested={run.minutes || 20} walk={run.kind === 'walk' || mode === 'gentle'} onClose={() => { setSheet(null); setChoice(null) }} />}
    {sheet === 'other' && <Sheet title="Do something else" onClose={() => setSheet(null)}>
      <h3>Gym</h3><div className="row wrap gap6">{plan.routines.map(r => <button className="chip" key={r.id} onClick={() => { setChoice('gym'); setRoutine(r.id); setSheet(null) }}>{r.name}</button>)}</div>
      <h3>Run or walk</h3><div className="row wrap gap6"><button className="chip" onClick={() => { setChoice('run'); setSheet(null) }}>Today’s run idea</button><button className="chip" onClick={() => setSheet('run')}>Log one</button></div>
      <h3>Short on time</h3><div className="row wrap gap6"><button className="chip" onClick={() => go('/circuit/keystone')}>9 min finisher</button><button className="chip" onClick={() => go('/circuit/doorstep')}>20 min at home</button><button className="chip" onClick={() => go('/plan')}>All circuits</button></div>
      <h3>Sore or tired</h3><div className="row wrap gap6">{[10, 20, 30].map(m => <button className="chip" key={m} onClick={() => { unlockSound(); go(`/recovery/${m}`) }}>{m} min recovery</button>)}</div>
    </Sheet>}
  </main>
}

function CheckSheet({ now, last, today, onClose }: { now?: CheckIn; last?: CheckIn; today: string; onClose: () => void }) {
  const [aches, setAches] = useState<Ache[]>(now?.aches ?? last?.aches ?? []), [energy, setEnergy] = useState(now?.energy ?? 3), [sleep, setSleep] = useState<number | null>(now?.sleep || last?.sleep || 7), [flag, setFlag] = useState(now?.redFlag ?? false)
  const toggle = (area: Area) => setAches(a => a.some(x => x.area === area) ? a.filter(x => x.area !== area) : [...a, { area, level: 3 }])
  const top = Math.max(0, ...aches.map(a => a.level))
  return <Sheet title="How’s the body, honestly?" onClose={onClose}>
    <div className="card"><h3>Does anything ache?</h3><div className="row wrap gap6"><button className="chip" aria-pressed={!aches.length} onClick={() => setAches([])}>Nothing</button>{(Object.keys(areaNames) as Area[]).map(a => <button key={a} className="chip" aria-pressed={aches.some(x => x.area === a)} onClick={() => toggle(a)}>{areaNames[a]}</button>)}</div>
      {aches.map(a => <label key={a.area} className="label"><span className="row between"><span>{areaNames[a.area]}</span><span className="num">{a.level} out of 10</span></span><input type="range" min={1} max={10} value={a.level} onChange={e => setAches(xs => xs.map(x => x.area === a.area ? { ...x, level: +e.target.value } : x))} /></label>)}
      {top >= LIGHTER && <p className="small muted">{top >= GENTLE ? '6 or more: gentle movement only today.' : '4 or 5: lighter weights and easier swaps.'} These cut-offs are cautious coaching rules, not exact science.</p>}</div>
    <div className="card"><h3>Energy</h3><Seg label="Energy from 1 to 5" value={energy} onChange={setEnergy} options={[[1, 'Empty'], [2, 'Low'], [3, 'OK'], [4, 'Good'], [5, 'Great']]} /><label className="label">Hours slept<NumInput label="Hours slept" value={sleep == null ? '' : String(sleep)} onChange={setSleep} /></label></div>
    <label className="card row" style={{ display: 'flex', alignItems: 'flex-start' }}><input type="checkbox" checked={flag} onChange={e => setFlag(e.target.checked)} style={{ width: 24, height: 24, flex: 'none' }} /><span className="tight"><strong>I have a warning sign</strong><span className="small muted">New leg weakness or numbness, numbness around the genitals or anus, bladder or bowel changes, chest pain, fainting, fever, or a recent serious accident.</span></span></label>
    <button className="btn wide" onClick={async () => { await db.checkins.put({ date: today, aches, energy, sleep: Math.min(24, Math.max(0, sleep ?? 0)), redFlag: flag }); onClose() }}>Save</button>
  </Sheet>
}

export function RunSheet({ suggested, walk, onClose }: { suggested: number; walk: boolean; onClose: () => void }) {
  const { settings, h } = useAppState()
  const [kind, setKind] = useState<Run['kind']>(walk ? 'walk' : 'easy'), [min, setMin] = useState<number | null>(suggested), [dist, setDist] = useState<number | null>(null), [effort, setEffort] = useState(3), [date, setDate] = useState(h.today)
  const ok = min != null && min > 0 && min <= 600 && date <= h.today
  return <Sheet title="Log a run or walk" onClose={onClose}>
    <Seg label="Type" value={kind} onChange={setKind} options={[['easy', 'Easy run'], ['faster', 'Faster run'], ['walk', 'Walk or bike']]} />
    <div className="tiles"><label className="label">Minutes<NumInput label="Minutes" value={min == null ? '' : String(min)} onChange={setMin} /></label><label className="label">Distance, optional ({settings.distance})<NumInput label="Distance" value={dist == null ? '' : String(dist)} onChange={setDist} /></label></div>
    <label className="label"><span className="row between"><span>Effort</span><span className="num">{effort} of 10, {effort <= 3 ? 'easy chat' : effort <= 6 ? 'short sentences' : 'few words'}</span></span><input type="range" min={1} max={10} value={effort} onChange={e => setEffort(+e.target.value)} /></label>
    <label className="label">Day<input className="field" type="date" max={h.today} value={date} onChange={e => e.target.value && setDate(e.target.value)} /></label>
    <button className="btn wide" disabled={!ok} onClick={async () => { await db.runs.add({ date, minutes: min!, km: dist ? (settings.distance === 'km' ? dist : dist * MI) : null, effort, kind }); onClose() }}>Save</button>
  </Sheet>
}
