import { ex } from '../data/exercises'
import type { Entry, History, Muscle, Session, Plan } from '../types'
import { addDays } from './dates'
import { gymSessions } from './progression'

/** Epley estimate; only used up to 12 reps, where it is reasonable. */
export const e1rm = (w: number, r: number) => r === 1 ? w : w * (1 + r / 30)
const done = (e: Entry) => e.sets.filter(s => s.done && s.kind !== 'warmup' && s.reps != null)

export function bestE1rm(e: Entry) {
  if (ex(e.ex).unit !== 'reps') return 0
  return Math.max(0, ...done(e).filter(s => s.weight && s.reps! > 0 && s.reps! <= 12).map(s => e1rm(s.weight!, s.reps!)))
}
/** Dumbbell lifts count both hands; one-sided work counts both sides. */
export function volume(s: Session) {
  let v = 0
  for (const e of s.entries) {
    const x = ex(e.ex)
    if (x.unit !== 'reps') continue
    for (const k of done(e)) v += (k.weight ?? 0) * k.reps! * (x.perHand ? 2 : 1) * (x.perSide ? 2 : 1)
  }
  return Math.round(v)
}
export const setCount = (s: Session) => s.entries.reduce((n, e) => n + done(e).length, 0)

export interface Rec { ex: string; kind: 'weight' | 'strength'; value: number }
export function records(s: Session, h: History): Rec[] {
  const before = gymSessions(h).filter(x => x.id !== s.id && x.startedAt < s.startedAt)
  const out: Rec[] = []
  for (const e of s.entries) {
    const past = before.flatMap(b => b.entries.filter(x => x.ex === e.ex))
    if (!past.some(p => done(p).length)) continue
    const top = (x: Entry) => Math.max(0, ...done(x).map(k => k.weight ?? 0))
    const est = bestE1rm(e), old = Math.max(0, ...past.map(bestE1rm))
    if (top(e) > Math.max(0, ...past.map(top))) out.push({ ex: e.ex, kind: 'weight', value: top(e) })
    else if (est > old * 1.005 && old > 0) out.push({ ex: e.ex, kind: 'strength', value: est })
  }
  return out
}

export function lifts(h: History, id: string) {
  return gymSessions(h).flatMap(s => s.entries.filter(e => e.ex === id && !e.eased).map(e => ({ date: s.date, value: bestE1rm(e) }))).filter(p => p.value > 0)
}

/** Sets per muscle the plan gives in a normal week. Helping muscles count as half a set. */
export function plannedSets(p: Plan): Record<Muscle, number> {
  const out = { quads: 0, hamstrings: 0, glutes: 0, calves: 0, chest: 0, back: 0, shoulders: 0, biceps: 0, triceps: 0, adductors: 0, core: 0 } as Record<Muscle, number>
  const times = p.gymDays.length / p.routines.length
  for (const r of p.routines) for (const i of r.items) {
    const x = ex(i.ex)
    x.muscles.forEach(m => { out[m] += i.sets * times })
    x.also?.forEach(m => { out[m] += (i.sets * times) / 2 })
  }
  return out
}

/** Sets per muscle in the 7 days from `from`. Helping muscles count as half a set. */
export function weeklySets(h: History, from: string): Record<Muscle, number> {
  const out = { quads: 0, hamstrings: 0, glutes: 0, calves: 0, chest: 0, back: 0, shoulders: 0, biceps: 0, triceps: 0, adductors: 0, core: 0 } as Record<Muscle, number>
  const to = addDays(from, 7)
  for (const s of gymSessions(h)) if (s.date >= from && s.date < to) for (const e of s.entries) {
    const x = ex(e.ex), n = done(e).length
    x.muscles.forEach(m => { out[m] += n })
    x.also?.forEach(m => { out[m] += n / 2 })
  }
  return out
}
