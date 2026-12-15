import { useMemo, useRef, useState } from 'react'
import { db } from '../db'
import { evidence } from '../data/evidence'
import { matchSets, myths } from '../data/lessons'
import { dailyQuiz, rng, shuffle } from '../engine/learning'
import { diffDays } from '../engine/dates'
import { XP } from '../engine/rewards'
import type { GameLog } from '../types'
import { Art } from '../ui/Art'
import { go, Top, useAppState } from '../ui/common'
import { beep, buzz } from '../ui/device'
import { Quiz } from './Learn'

export const gameNames: Record<GameLog['game'], string> = { quiz: 'Daily Quiz', myth: 'Myth or Fact', match: 'Match Up' }
export function GamePage({ game }: { game: string }) {
  const g = (game in gameNames ? game : 'quiz') as GameLog['game'], { h } = useAppState(), [res, setRes] = useState<[number, number] | null>(null), [first] = useState(() => !h.games.some(x => x.date === h.today)), [qs] = useState(() => dailyQuiz(h))
  const end = async (score: number, total: number) => { await db.games.add({ date: h.today, game: g, score, total }); setRes([score, total]) }
  if (res) return <main className="app full stack"><section className="hero t-run" style={{ minHeight: 340, alignContent: 'end' }}><Art t="learn" /><h1>{res[0] === res[1] ? 'Clean sweep.' : `${res[0]} of ${res[1]}.`}</h1><p>{first ? `+${XP.game} XP. Today counts towards your streak.` : 'Extra practice. XP counts once a day.'}</p></section><button className="btn wide" onClick={() => go('/')}>Done</button><button className="btn quiet wide" onClick={() => go('/learn')}>More to learn</button></main>
  return <main className="app full stack"><Top title={gameNames[g]} to="/learn" />{g === 'quiz' ? <Quiz qs={qs} onDone={r => end(r, qs.length)} /> : g === 'myth' ? <Myth onDone={end} /> : <Match onDone={end} />}</main>
}

function Myth({ onDone }: { onDone: (s: number, t: number) => void }) {
  const { h, settings } = useAppState(), items = useMemo(() => shuffle(myths, rng('myth' + h.today)).slice(0, 6), [h.today]), [i, setI] = useState(0), [said, setSaid] = useState<boolean | null>(null), [score, setScore] = useState(0), [dx, setDx] = useState(0), from = useRef<number | null>(null)
  const m = items[i], say = (f: boolean) => { if (said != null) return; setSaid(f); setDx(0); const ok = f === m.fact; if (ok) setScore(s => s + 1); beep(ok ? 1100 : 300, 0.15, settings.sound); if (!ok) buzz(120) }
  const drop = () => { if (from.current == null) return; from.current = null; if (Math.abs(dx) > 80) say(dx > 0); else setDx(0) }
  return <div className="stack"><p className="muted">{i + 1} of {items.length}. Swipe left for myth, right for fact.</p>
    <section className="hero t-learn" style={{ minHeight: 280, alignContent: 'center', touchAction: 'pan-y', transform: `translateX(${dx}px) rotate(${dx / 25}deg)`, transition: from.current == null ? 'transform .2s' : 'none' }} onPointerDown={e => { if (said == null) { from.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) } }} onPointerMove={e => { if (from.current != null) setDx(e.clientX - from.current) }} onPointerUp={drop} onPointerCancel={() => { from.current = null; setDx(0) }}><Art t="learn" /><h2 style={{ fontSize: 28 }}>{m.text}</h2></section>
    {said == null ? <div className="tiles"><button className="btn quiet" onClick={() => say(false)}>Myth</button><button className="btn quiet" onClick={() => say(true)}>Fact</button></div>
      : <><div className="card" aria-live="polite"><h3>{said === m.fact ? 'Right' : 'Not quite'}: it’s a {m.fact ? 'fact' : 'myth'}.</h3><p>{m.why}</p><p className="small muted">Source: <a href={evidence[m.ev].url} target="_blank" rel="noreferrer">{evidence[m.ev].by}</a></p></div><button className="btn wide" onClick={() => { if (i + 1 === items.length) onDone(score, items.length); else { setI(i + 1); setSaid(null) } }}>{i + 1 === items.length ? 'Finish' : 'Next'}</button></>}</div>
}

function Match({ onDone }: { onDone: (s: number, t: number) => void }) {
  const { h, settings } = useAppState(), set = matchSets[Math.floor(Math.abs(diffDays(h.today, '2026-01-01')) / 3) % matchSets.length], right = useMemo(() => shuffle(set.pairs.map(p => p[1]), rng('match' + h.today)), [set])
  const [a, setA] = useState<string | null>(null), [got, setGot] = useState<string[]>([]), [miss, setMiss] = useState<string[]>([]), [bad, setBad] = useState<string | null>(null)
  const tap = (b: string) => { if (!a) return; if (set.pairs.some(p => p[0] === a && p[1] === b)) { setGot([...got, a]); setA(null); beep(1100, 0.12, settings.sound) } else { setMiss(m => m.includes(a) ? m : [...m, a]); setBad(b); beep(300, 0.15, settings.sound); buzz(120); setTimeout(() => setBad(null), 500) } }
  const n = set.pairs.length, e = evidence[set.ev]
  return <div className="stack"><h2>{set.title}</h2><p className="muted">Tap one on the left, then its match on the right.</p><div className="tiles"><div className="stack" style={{ gap: 8 }}>{set.pairs.map(([l]) => <button key={l} className={`opt ${got.includes(l) ? 'right' : a === l ? 'picked' : ''}`} aria-pressed={a === l} disabled={got.includes(l)} style={{ minHeight: 70 }} onClick={() => setA(l)}>{l}</button>)}</div><div className="stack" style={{ gap: 8 }}>{right.map(r => { const ok = set.pairs.some(p => p[1] === r && got.includes(p[0])); return <button key={r} className={`opt ${ok ? 'right' : bad === r ? 'wrong' : ''}`} disabled={ok} style={{ minHeight: 70 }} onClick={() => tap(r)}>{r}</button> })}</div></div>
    {got.length === n && <><p className="small muted">Source: <a href={e.url} target="_blank" rel="noreferrer">{e.by}</a></p><button className="btn wide" onClick={() => onDone(n - miss.length, n)}>Finish</button></>}</div>
}
