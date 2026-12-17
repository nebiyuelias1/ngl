import { ex, exercises } from '../data/exercises'
import type { Ache, Area, CheckIn, Exercise, History, Pattern } from '../types'
import { diffDays } from './dates'

/** These cut-offs are cautious coaching conventions, not research findings. */
export const LIGHTER = 4
export const GENTLE = 6

export const todayCheckin = (h: History) => h.checkins.find(c => c.date === h.today)
export const worst = (c?: CheckIn) => Math.max(0, ...(c?.aches ?? []).map(a => a.level))
export const levelOf = (c: CheckIn | undefined, a: Area) => c?.aches.find(x => x.area === a)?.level ?? 0

/** Highest stress an exercise may put on an aching area: 2 = anything, 1 = some, 0 = next to none. */
export function allowedStress(level: number): 0 | 1 | 2 {
  return level >= GENTLE ? 0 : level >= LIGHTER ? 1 : 2
}
export const isAllowed = (e: Exercise, aches: Ache[]) => aches.every(a => (e.stress[a.area] ?? 0) <= allowedStress(a.level))
export const needsEasing = (e: Exercise, aches: Ache[]) => aches.some(a => a.level >= LIGHTER && (e.stress[a.area] ?? 0) > 0)

const related: Record<Pattern, Pattern[]> = {
  squat: ['squat', 'lunge', 'hinge'], lunge: ['lunge', 'squat', 'hinge'], hinge: ['hinge', 'core'],
  hpush: ['hpush', 'vpush', 'core'], vpush: ['vpush', 'hpush', 'core'], hpull: ['hpull', 'vpull', 'core'], vpull: ['vpull', 'hpull', 'core'],
  curl: ['curl', 'core'], triceps: ['triceps', 'core'], hip: ['hip', 'core'], calf: ['calf', 'core'], carry: ['carry', 'core'], core: ['core'], stretch: ['stretch', 'mobility'], mobility: ['mobility', 'core'], cardio: ['cardio', 'core'],
}

/** Find the closest exercise that respects today's aches. */
export function swapFor(id: string, aches: Ache[], used: Set<string>): string | null {
  const e = ex(id)
  if (isAllowed(e, aches)) return id
  const load = (x: Exercise) => aches.filter(a => a.level >= LIGHTER).reduce((n, a) => n + (x.stress[a.area] ?? 0), 0)
  for (const p of related[e.pattern]) {
    const options = exercises
      .filter(x => x.pattern === p && x.id !== id && !used.has(x.id) && isAllowed(x, aches))
      .sort((a, b) => load(a) - load(b) || +(b.id === e.easier) - +(a.id === e.easier) || +!!b.loaded - +!!a.loaded)
    if (options.length) return options[0].id
  }
  return null
}

export interface AcheStat { avg: number; n: number }
/** Average ache over days [from, to) before today. Days checked in without an ache count as 0. */
export function acheAverage(h: History, area: Area | 'worst', from: number, to: number): AcheStat {
  const xs = h.checkins.filter(c => { const d = diffDays(h.today, c.date); return d >= from && d < to })
    .map(c => area === 'worst' ? worst(c) : levelOf(c, area))
  return { n: xs.length, avg: xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0 }
}
