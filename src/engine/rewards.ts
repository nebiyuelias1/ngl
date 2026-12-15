import { lessons } from '../data/lessons'
import type { Day, History } from '../types'
import { addDays } from './dates'
import { gymSessions } from './progression'

export const XP = { gym: 50, run: 40, walk: 25, circuit: 35, mobility: 20, recovery: 20, lesson: 15, perfect: 5, game: 10, habit: 5 }

/** Days with at least one lesson, game, mobility routine, run or session. */
export function activeDays(h: History): Set<Day> {
  return new Set([...h.sessions.filter(s => s.status === 'done').map(s => s.date), ...h.runs.map(r => r.date), ...h.lessons.map(l => l.date), ...h.games.map(g => g.date)])
}

export interface Streak { days: number; best: number; freezes: number; usedFreeze: boolean; doneToday: boolean }
/** Every 7 active days earn a freeze (2 at most). A missed day spends one, or ends the streak. */
export function streak(h: History): Streak {
  const on = activeDays(h), first = [...on].sort()[0]
  let days = 0, best = 0, freezes = 0, earned = 0, used = false
  if (first) for (let d = first; d <= h.today; d = addDays(d, 1)) {
    if (on.has(d)) { days++; earned++; used = false; if (earned % 7 === 0) freezes = Math.min(2, freezes + 1) }
    else if (d === h.today) break
    else if (freezes > 0) { freezes--; used = true }
    else { days = 0; earned = 0; used = false }
    best = Math.max(best, days)
  }
  return { days, best, freezes, usedFreeze: used, doneToday: on.has(h.today) }
}

/** Once a day per activity, so doing more on a sore day never pays extra. */
export function xp(h: History) {
  const seen = new Set<string>()
  let n = 0
  const once = (d: Day, k: string, v: number) => { if (!seen.has(d + k)) { seen.add(d + k); n += v } }
  for (const s of h.sessions) if (s.status === 'done') once(s.date, s.type, XP[s.type])
  for (const r of h.runs) once(r.date, 'run', r.kind === 'walk' ? XP.walk : XP.run)
  for (const l of h.lessons) n += XP.lesson + (l.score === l.total ? XP.perfect : 0)
  for (const g of h.games) once(g.date, 'game', XP.game)
  for (const b of h.habits) if (b.done) once(b.date, 'habit', XP.habit)
  return n
}
export const levelAt = (points: number) => Math.floor(Math.sqrt(points / 50)) + 1
export const xpForLevel = (level: number) => 50 * (level - 1) ** 2

export interface Badge { id: string; name: string; how: string; got: boolean }
export function badges(h: History): Badge[] {
  const done = new Set(h.lessons.map(l => l.lesson)), s = streak(h), gym = gymSessions(h).length
  const mob = h.sessions.filter(x => x.type === 'mobility' && x.status === 'done').length
  const unit = (a: string, name: string) => ({ id: `unit-${a}`, name, how: `Finish all ${a} lessons`, got: lessons.filter(l => l.area === a).every(l => done.has(l.id)) })
  return [
    { id: 'first', name: 'First step', how: 'Finish any session', got: h.sessions.some(x => x.status === 'done') || h.runs.length > 0 },
    { id: 'streak7', name: 'One week', how: '7-day streak', got: s.best >= 7 },
    { id: 'streak30', name: 'One month', how: '30-day streak', got: s.best >= 30 },
    { id: 'gym10', name: 'Regular', how: '10 gym sessions', got: gym >= 10 },
    { id: 'gym50', name: 'Fixture', how: '50 gym sessions', got: gym >= 50 },
    { id: 'mob30', name: 'Supple', how: '30 mobility routines', got: mob >= 30 },
    { id: 'run20', name: 'Roadworthy', how: '20 runs', got: h.runs.filter(r => r.kind !== 'walk').length >= 20 },
    unit('mobility', 'Back scholar'), unit('strength', 'Strength scholar'), unit('cardio', 'Cardio scholar'), unit('nutrition', 'Food scholar'), unit('recovery', 'Rest scholar'),
  ]
}
