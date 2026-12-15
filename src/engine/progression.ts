import { ex } from '../data/exercises'
import type { Entry, Exercise, History, RoutineItem, Settings } from '../types'
import { diffDays } from './dates'

export interface Target { weight: number | null; reps: number; why: string; harder?: string }

export const LB = 0.45359237
/** Smallest jump in kg, matched to the plates and dumbbells of the chosen unit. */
export function stepOf(e: Exercise, unit: Settings['weight'] = 'kg') {
  const s = e.step ?? 2.5
  return unit === 'kg' ? s : (s <= 1 ? 2.5 : s < 5 ? 5 : 10) * LB
}
const snap = (w: number, s: number) => Math.max(s, Math.round(w / s) * s)
export const round = (n: number) => Math.round(n * 100) / 100

export const gymSessions = (h: History) =>
  h.sessions.filter(s => s.type === 'gym' && s.status === 'done').sort((a, b) => a.startedAt - b.startedAt)
export function daysSinceGym(h: History) {
  const last = gymSessions(h).at(-1)
  return last ? diffDays(h.today, last.date) : null
}

const working = (e: Entry) => e.sets.filter(s => s.kind === 'normal' && s.done && s.reps != null)
export function pastEntries(h: History, id: string, includeEased = false) {
  return gymSessions(h).flatMap(s => s.entries.filter(e => e.ex === id && (includeEased || !e.eased) && working(e).length > 0).map(entry => ({ date: s.date, entry })))
}

interface Summary { w: number | null; min: number; total: number; hit: boolean; miss: boolean; over: boolean }
function summarize(e: Entry): Summary {
  const sets = working(e)
  const ws = sets.map(s => s.weight).filter((w): w is number => w != null)
  const w = ws.length ? Math.max(...ws) : null
  const top = w == null ? sets : sets.filter(s => s.weight === w)
  const reps = top.map(s => s.reps!)
  const all = top.length >= e.sets.filter(s => s.kind === 'normal').length
  return {
    w, min: Math.min(...reps), total: reps.reduce((a, b) => a + b, 0) / reps.length,
    hit: all && reps.every(r => r >= e.hi) && top.every(s => s.rir !== 0),
    over: all && reps.every(r => r >= e.hi + 2),
    miss: reps.some(r => r < e.lo),
  }
}

/**
 * Double progression: earn the top of the rep range on every set, then take the smallest jump.
 * hold = no increases (easier week).
 */
export function nextTarget(item: Pick<RoutineItem, 'ex' | 'lo' | 'hi'>, h: History, o: { hold?: boolean; unit?: Settings['weight'] } = {}): Target {
  const e = ex(item.ex)
  const past = pastEntries(h, item.ex).map(p => summarize(p.entry))
  const last = past.at(-1)
  const unitWord = e.unit === 'time' ? 'seconds' : e.unit === 'distance' ? 'metres' : 'reps'
  if (!last) return {
    weight: null, reps: item.lo,
    why: e.loaded ? `First time: choose a weight you can control, and stop with about 3 ${e.unit === 'reps' ? 'reps' : 'good steps'} left.` : `First time: aim for ${item.lo}–${item.hi} ${unitWord} with clean form.`,
  }
  const gap = daysSinceGym(h) ?? 0
  if (!e.loaded || last.w == null) {
    if (last.hit) return { weight: last.w, reps: item.hi, why: `You reached ${item.hi} ${unitWord} on every set.`, harder: e.harder }
    return { weight: last.w, reps: Math.min(item.hi, last.min + (e.unit === 'reps' ? 1 : 5)), why: `A little more than last time (${last.min} ${unitWord}).` }
  }
  const s = stepOf(e, o.unit), w = last.w
  if (gap >= 28) return { weight: round(snap(w * 0.8, s)), reps: item.lo, why: 'You have been away 4 weeks or more, so we restart about 20% lighter.' }
  if (gap >= 14) return { weight: round(snap(w * 0.9, s)), reps: item.lo, why: 'You have been away 2 weeks or more, so this is about 10% lighter.' }
  if (gap >= 7) return { weight: w, reps: item.lo, why: 'Back after a week off: same weight, no rush.' }
  if (o.hold) return { weight: w, reps: item.lo, why: 'Easier week: same weight, fewer sets.' }

  const down = () => round(Math.min(w - s > 0 ? w - s : w, snap(w * 0.9, s)))
  if (last.hit) {
    if (s / w <= 0.1 || last.over) return { weight: round(w + s), reps: item.lo, why: `Weight up: you hit ${item.hi} ${unitWord} on every set.` }
    return { weight: w, reps: item.hi + 2, why: `The next weight is a ${Math.round((s / w) * 100)}% jump, so earn ${item.hi + 2} ${unitWord} first.` }
  }
  const [a, b] = [past.at(-3), past.at(-2)]
  if (last.miss && b?.miss && b.w === w) return { weight: down(), reps: item.lo, why: 'Two tough sessions in a row, so a small step back to rebuild.' }
  if (a && b && a.w === w && b.w === w && b.total <= a.total && last.total <= a.total)
    return { weight: down(), reps: item.hi, why: 'No progress for 3 sessions, so reset about 10% and build back up.' }
  if (last.miss) return { weight: w, reps: item.lo, why: `Same weight again: aim for ${item.lo} on every set.` }
  return { weight: w, reps: Math.min(item.hi, last.min + 1), why: 'Same weight, one more rep than last time.' }
}

export const isStalled = (h: History, id: string) => {
  const p = pastEntries(h, id).slice(-3).map(x => summarize(x.entry))
  return p.length === 3 && p.every(x => x.w === p[0].w && !x.hit) && p[1].total <= p[0].total && p[2].total <= p[0].total
}
