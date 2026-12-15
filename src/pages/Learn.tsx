import { useMemo, useState } from 'react'
import { db, logAnswer } from '../db'
import { lesson as find, lessons, type Question } from '../data/lessons'
import { dueQuestions, mastery, nextLesson, shuffle } from '../engine/learning'
import { badges, levelAt, streak, xp, xpForLevel, XP } from '../engine/rewards'
import { focusNames } from '../engine/focus'
import type { Focus } from '../types'
import { Art } from '../ui/Art'
import { evidence } from '../data/evidence'
import { go, Icon, plural, Top, useAppState } from '../ui/common'
import { beep, buzz, unlockSound } from '../ui/device'
import { gameNames } from './Games'

export function Learn() {
  const { h, plan } = useAppState(), points = xp(h), lv = levelAt(points), lo = xpForLevel(lv), hi = xpForLevel(lv + 1), st = streak(h), next = nextLesson(plan, h), done = new Map(h.lessons.map(l => [l.lesson, l])), m = mastery(h), due = dueQuestions(h).length
  const areas = [...new Set([plan.focus, plan.second, 'mobility', 'strength', 'cardio', 'nutrition', 'recovery'])] as Focus[]
  return <main className="app stack"><h1>Learn</h1>
    <section className="hero t-learn"><Art t="learn" />{next ? <><div className="tight"><p>{next.why}</p><h1>{next.lesson.title}</h1></div><button className="btn" style={{ justifySelf: 'start' }} onClick={() => { unlockSound(); go(`/lesson/${next.lesson.id}`) }}>Start, 3 min</button></> : <><h1>All 40 done. Respect.</h1><p>The daily quiz keeps the tricky ones fresh.</p></>}</section>
    <section className="card"><div className="row between"><h3>Level {lv}</h3><span className="num muted small">{points - lo} of {hi - lo} XP</span></div><div className="bar"><i style={{ width: `${((points - lo) / (hi - lo)) * 100}%`, background: 'var(--learn)' }} /></div><p className="small muted">{st.days ? `${st.days}-day streak, best ${st.best}.` : 'Do anything today to start a streak.'} {plural(st.freezes, 'freeze')} saved. Rest days count if you do a lesson, a game or mobility.</p></section>
    <section className="card"><h3>Games</h3><div className="row wrap gap6">{(['quiz', 'myth', 'match'] as const).map(g => <button key={g} className="chip" onClick={() => go(`/game/${g}`)}>{gameNames[g]}{g === 'quiz' && due ? `, ${due} to review` : ''}</button>)}</div></section>
    {areas.map(a => <section className="card" key={a}><div className="row between"><h3>{focusNames[a]}</h3><span className="small muted">{a === plan.focus ? 'Your focus. ' : ''}{m[a] != null ? `${Math.round(m[a]! * 100)}% right` : ''}</span></div><div className="path">{lessons.filter(l => l.area === a).map((l, i) => <button key={l.id} className={`node ${done.has(l.id) ? 'done' : next?.lesson.id === l.id ? 'next' : ''}`} onClick={() => { unlockSound(); go(`/lesson/${l.id}`) }}><i style={{ fontStyle: 'normal' }}>{done.has(l.id) ? <Icon n="check" /> : i + 1}</i>{l.title}</button>)}</div></section>)}
    <section className="card"><h3>Badges</h3><div className="path" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>{badges(h).map(b => <div key={b.id} className={`node ${b.got ? 'done' : ''}`}><i style={{ fontStyle: 'normal', borderRadius: 18 }}><Icon n={b.got ? 'check' : 'flame'} /></i><strong>{b.name}</strong><span className="muted">{b.got ? 'Earned' : b.how}</span></div>)}</div></section>
  </main>
}

/** Asks questions one at a time, explains each answer, and queues the ones you miss. */
export function Quiz({ qs, onDone }: { qs: Question[]; onDone: (right: number) => void }) {
  const { settings } = useAppState(), [i, setI] = useState(0), [pick, setPick] = useState<string | null>(null), [right, setRight] = useState(0)
  const q = qs[i], opts = useMemo(() => shuffle([q.right, ...q.wrong], Math.random), [q])
  const choose = (o: string) => { if (pick) return; const ok = o === q.right; setPick(o); if (ok) setRight(r => r + 1); beep(ok ? 1100 : 300, 0.15, settings.sound); if (!ok) buzz(120); void logAnswer(q.id, ok) }
  const e = evidence[q.ev]
  return <div className="stack"><div className="bar" role="progressbar" aria-label="Questions" aria-valuemin={0} aria-valuemax={qs.length} aria-valuenow={i + (pick ? 1 : 0)}><i style={{ width: `${((i + (pick ? 1 : 0)) / qs.length) * 100}%`, background: 'var(--learn)' }} /></div><h2 style={{ padding: '14px 0' }}>{q.q}</h2>
    {opts.map(o => <button key={o} className={`opt ${pick ? o === q.right ? 'right' : o === pick ? 'wrong' : '' : ''}`} aria-disabled={!!pick} onClick={() => choose(o)}>{o}</button>)}
    <div aria-live="polite">{pick && <div className="card"><h3>{pick === q.right ? 'Right.' : 'Not quite.'}</h3><p>{q.why}</p><p className="small muted">Source: <a href={e.url} target="_blank" rel="noreferrer">{e.by}</a>{pick !== q.right ? '. This one comes back tomorrow.' : ''}</p></div>}</div>
    {pick && <button className="btn wide" onClick={() => { if (i + 1 === qs.length) onDone(right); else { setI(i + 1); setPick(null) } }}>{i + 1 === qs.length ? 'Finish' : 'Next'}</button>}</div>
}

export function LessonPage({ id }: { id: string }) {
  const l = find(id), { h, plan } = useAppState(), [card, setCard] = useState(0), [score, setScore] = useState<number | null>(null), first = useState(() => !h.lessons.some(x => x.lesson === id))[0]
  if (!l) return <main className="app full"><Top title="Lesson not found" to="/learn" /></main>
  if (score != null) { const n = nextLesson(plan, h); return <main className="app full stack"><section className="hero t-learn" style={{ minHeight: 340, alignContent: 'end' }}><Art t="learn" /><h1>{score === l.qs.length ? 'Nailed it.' : `${score} of ${l.qs.length}.`}</h1><p>{first ? `+${XP.lesson + (score === l.qs.length ? XP.perfect : 0)} XP. ` : 'Already counted, but good practice. '}{score < l.qs.length ? 'The ones you missed come back tomorrow.' : ''}</p></section>{n && <button className="btn wide" onClick={() => go(`/lesson/${n.lesson.id}`)}>Next: {n.lesson.title}</button>}<button className="btn quiet wide" onClick={() => go('/learn')}>Done</button></main> }
  if (card < l.cards.length) return <main className="app full stack" style={{ minHeight: '100dvh', gridTemplateRows: 'auto 1fr auto' }}><Top title={l.title} to="/learn" /><section className="hero t-learn" style={{ alignContent: 'center' }}><Art t="learn" /><p className="small">{card + 1} of {l.cards.length}</p><p style={{ font: '650 25px/1.3 var(--disp)' }}>{l.cards[card]}</p></section><div className="row">{card > 0 && <button className="btn quiet" onClick={() => setCard(card - 1)}>Back</button>}<button className="btn grow" onClick={() => setCard(card + 1)}>{card + 1 === l.cards.length ? 'Test yourself' : 'Next'}</button></div></main>
  return <main className="app full stack"><Top title={l.title} to="/learn" /><Quiz qs={l.qs} onDone={async r => { if (first) await db.lessons.put({ lesson: id, date: h.today, score: r, total: l.qs.length }); setScore(r) }} /></main>
}
