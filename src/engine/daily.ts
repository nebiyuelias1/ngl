import { ex } from '../data/exercises'
import type { Ache, Change, Entry, History, Plan, Routine, RoutineItem, Settings } from '../types'
import { GENTLE, LIGHTER, needsEasing, swapFor, todayCheckin, worst } from './aches'
import { diffDays, weekday } from './dates'
import { daysSinceGym, gymSessions, nextTarget, round, stepOf } from './progression'
import { areaNames } from '../data/exercises'

export type Mode = 'normal' | 'lighter' | 'gentle' | 'stop'
export type Phase = 'base' | 'build' | 'easier'
export const GYM_LIMIT = 45

export const blockWeek = (p: Plan, today: string) => Math.max(1, Math.floor(diffDays(today, p.blockStart) / 7) + 1)
export function phase(p: Plan, today: string): Phase {
  const w = blockWeek(p, today)
  return w === 6 ? 'easier' : w > 6 || w <= p.baseWeeks ? 'base' : 'build'
}

export function modeOf(h: History): Mode {
  const c = todayCheckin(h)
  if (!c) return 'normal'
  if (c.redFlag) return 'stop'
  if (worst(c) >= GENTLE) return 'gentle'
  if (worst(c) >= LIGHTER || isTired(h)) return 'lighter'
  return 'normal'
}
export function isTired(h: History) {
  const c = todayCheckin(h)
  return !!c && (c.energy <= 2 || (c.sleep > 0 && c.sleep < 5.5))
}

/** The session after the last one you finished, so a missed day is never skipped. */
export function nextRoutine(p: Plan, h: History): Routine {
  const last = gymSessions(h).filter(s => p.routines.some(r => r.id === s.ref)).at(-1)
  const i = last ? p.routines.findIndex(r => r.id === last.ref) : -1
  return p.routines[(i + 1) % p.routines.length]
}

/** Rough minutes: warm-up, set-up, work, and rest shared between paired exercises. */
export function estimateMinutes(items: { ex: string; group: string; sets: number }[]) {
  const groups = new Map<string, typeof items>()
  for (const i of items) groups.set(i.group, [...(groups.get(i.group) ?? []), i])
  let sec = 5 * 60 + items.length * 75
  for (const g of groups.values()) {
    const work = g.reduce((n, i) => n + i.sets * ((ex(i.ex).perSide ? 75 : 45) + 15), 0)
    sec += work + Math.max(...g.map(i => i.sets)) * Math.max(...g.map(i => ex(i.ex).rest))
  }
  return Math.round(sec / 60)
}

const rangeFor = (id: string, i: RoutineItem) => {
  const u = ex(id).unit
  return u === ex(i.ex).unit ? { lo: i.lo, hi: i.hi } : u === 'time' ? { lo: 20, hi: 40 } : u === 'distance' ? { lo: 20, hi: 30 } : { lo: 8, hi: 12 }
}

export interface GymDay { mode: Mode; entries: Entry[]; changes: Change[]; minutes: number }

export function buildGym(routine: Routine, p: Plan, h: History, o: { unit?: Settings['weight']; ignoreTired?: boolean } = {}): GymDay {
  const c = todayCheckin(h)
  const mode = modeOf(h)
  if (mode === 'stop' || mode === 'gentle') return { mode, entries: [], changes: [], minutes: 0 }
  const aches: Ache[] = c?.aches ?? []
  const ph = phase(p, h.today)
  const gap = daysSinceGym(h) ?? 0
  const changes: Change[] = []
  const used = new Set(routine.items.map(i => i.ex))
  const tired = isTired(h) && !o.ignoreTired
  const grow = ph === 'build' && (p.focus === 'strength' || p.second === 'strength')

  const picked = routine.items.flatMap(item => {
    const to = swapFor(item.ex, aches, used)
    if (!to) { changes.push({ id: `skip-${item.ex}`, title: `${ex(item.ex).name} skipped`, reason: 'Nothing similar suits today’s aches.', tone: 'care' }); return [] }
    if (to !== item.ex) {
      used.add(to)
      const a = aches.filter(x => x.level >= LIGHTER && (ex(item.ex).stress[x.area] ?? 0) > 1).map(x => areaNames[x.area].toLowerCase()).join(' and ')
      changes.push({ id: `swap-${item.ex}`, title: `${ex(item.ex).name} → ${ex(to).name}`, reason: `Easier on your ${a} today.`, tone: 'care' })
    }
    let sets = item.sets
    if (grow && item.group === 'A') sets++
    if (ph === 'easier' || gap >= 7) sets = Math.max(1, sets - 1)
    if (tired && sets > 2) sets--
    return [{ ...item, ex: to, ...rangeFor(to, item), sets }]
  })
  while (estimateMinutes(picked) > GYM_LIMIT && picked.some(i => i.sets > 1)) {
    const last = [...picked].reverse().find(i => i.sets === Math.max(...picked.map(x => x.sets)))!
    last.sets--
  }
  if (ph === 'easier') changes.push({ id: 'easier', title: 'Easier week', reason: 'Week 6 has fewer sets so you recover before the next block.', tone: 'info' })
  else if (gap >= 7) changes.push({ id: 'return', title: 'Easing back in', reason: `${gap} days since your last gym session, so one set fewer each.`, tone: 'info' })
  if (tired) changes.push({ id: 'tired', title: 'Fewer sets today', reason: 'You reported low energy or short sleep.', tone: 'care' })
  let eased = false

  const entries = picked.map((i): Entry => {
    const e = ex(i.ex), t = nextTarget(i, h, { hold: ph === 'easier', unit: o.unit })
    const ease = needsEasing(e, aches)
    let weight = t.weight, why = t.why
    if (ease) {
      eased = true
      if (weight != null) { const s = stepOf(e, o.unit); weight = round(Math.max(s, Math.floor((weight * 0.8) / s + 1e-6) * s)) }
      why = 'About 20% lighter today because of your aches.'
    }
    return { ex: i.ex, group: i.group, lo: i.lo, hi: i.hi, eased: ease || undefined, why, sets: Array.from({ length: i.sets }, () => ({ kind: 'normal', weight, reps: ease ? i.lo : t.reps, done: false })) }
  })
  if (eased) changes.push({ id: 'eased', title: 'Lighter weights today', reason: 'Exercises that use the aching area are about 20% lighter. This will not count against your progress.', tone: 'care' })
  return { mode, entries, changes, minutes: estimateMinutes(picked) }
}

export type DayKind = 'gym' | 'run' | 'rest'
export const dayKind = (p: Plan, day: string): DayKind =>
  p.gymDays.includes(weekday(day)) ? 'gym' : p.runDays.includes(weekday(day)) ? 'run' : 'rest'

/** Reps-left guidance by training phase. */
export const effortCue: Record<Phase, string> = {
  base: 'Stop each set with about 3 reps left. Focus on clean technique.',
  build: 'Stop each set with about 2 reps left.',
  easier: 'Easier week: stop with 3 or 4 reps left.',
}
