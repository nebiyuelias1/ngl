import { blockReview, applyChanges } from '../src/engine/block'
import { buildGym, dayKind, modeOf, nextRoutine } from '../src/engine/daily'
import { addDays, diffDays } from '../src/engine/dates'
import { buildMobility, routineSeconds } from '../src/engine/mobility'
import { runToday, longest30 } from '../src/engine/running'
import { blockDue, weeklyDue, weeklyReview } from '../src/engine/weekly'
import { startingPlan } from '../src/data/programs'
import { ex } from '../src/data/exercises'
import { isAllowed } from '../src/engine/aches'
import type { Ache, Change, Goal, History, Plan, Session } from '../src/types'

export const empty = (today: string): History => ({ today, checkins: [], sessions: [], runs: [], tests: [], habits: [], lessons: [], questions: [], games: [], reviews: [] })
export interface Persona { aches: (d: number) => Ache[]; gym: (d: number, weekGym: number) => boolean; run: (d: number) => boolean; gain: number; goal?: Goal; away?: (d: number) => boolean; tests?: (d: number) => { floor: number; wallL: number; wallR: number } }
export interface Trace { plan: Plan; h: History; changes: { day: number; c: Change }[]; problems: string[]; maxMinutes: number; jumps: string[] }

export function simulate(p: Persona, days = 182, start = '2026-12-14'): Trace {
  let plan = startingPlan(start, { goal: p.goal ?? 'looser', run: { minutes: 25, faster: false } })
  const h = empty(start)
  const t: Trace = { plan, h, changes: [], problems: [], maxMinutes: 0, jumps: [] }
  const strength = new Map<string, number>()
  let id = 1, weekGym = 0
  for (let d = 0; d < days; d++) {
    const today = addDays(start, d); h.today = today
    if (d % 7 === 0) weekGym = 0
    if (p.away?.(d)) continue
    const aches = p.aches(d)
    h.checkins.push({ date: today, aches, energy: 4, sleep: 7.5, redFlag: false })
    if (p.tests && d % 14 === 0) h.tests.push({ date: today, ...p.tests(d) })
    if (blockDue(plan, h)) {
      const cs = blockReview(plan, h, plan.goal); plan = applyChanges(plan, cs); cs.forEach(c => t.changes.push({ day: d, c }))
      h.reviews.push({ date: today, kind: 'block', accepted: cs.map(c => c.id), declined: [] })
    } else if (weeklyDue(h, start)) {
      const cs = weeklyReview(plan, h, start); plan = applyChanges(plan, cs); cs.forEach(c => t.changes.push({ day: d, c }))
      h.reviews.push({ date: today, kind: 'week', accepted: cs.map(c => c.id), declined: [] })
    }
    const steps = buildMobility(plan, h), min = routineSeconds(steps) / 60
    if (min > 15.01 || (modeOf(h) === 'normal' && min < 9)) t.problems.push(`mobility ${min.toFixed(1)} min on day ${d}`)
    for (const s of steps) if (!isAllowed(ex(s.ex), aches)) t.problems.push(`mobility ${s.ex} day ${d}`)
    h.sessions.push({ id: id++, date: today, type: 'mobility', ref: 'A', name: '', status: 'done', startedAt: d * 1000, seconds: min * 60, entries: [] })
    const kind = dayKind(plan, today)
    if (kind === 'gym' && p.gym(d, weekGym)) {
      const r = nextRoutine(plan, h), g = buildGym(r, plan, h)
      if (g.mode === 'gentle') continue
      weekGym++
      t.maxMinutes = Math.max(t.maxMinutes, g.minutes)
      for (const e of g.entries) {
        const x = ex(e.ex)
        if (!isAllowed(x, aches)) t.problems.push(`${e.ex} with aches day ${d}`)
        const cap = strength.get(e.ex) ?? (x.perHand ? 14 : 30)
        for (const s of e.sets) {
          if (x.loaded && s.weight == null) s.weight = x.perHand ? 10 : 20
          const prev = h.sessions.flatMap(q => q.entries.filter(q2 => q2.ex === e.ex && !q2.eased)).at(-1)?.sets[0].weight
          if (prev && s.weight && s.weight > prev * 1.1 + 1e-6 && s.weight - prev > (x.step ?? 2.5) + 1e-6) t.jumps.push(`${e.ex} ${prev}->${s.weight} day ${d}`)
          s.reps = !x.loaded ? e.hi : s.weight! <= cap ? e.hi + 2 : Math.max(e.lo - 2, e.hi - Math.ceil((s.weight! - cap) / (x.step ?? 2.5)))
          s.done = true
        }
        strength.set(e.ex, cap * (1 + p.gain))
      }
      h.sessions.push({ id: id++, date: today, type: 'gym', ref: r.id, name: r.name, status: 'done', startedAt: d * 1000 + 1, seconds: 2400, entries: g.entries } as Session)
    }
    if (kind === 'run' && p.run(d)) {
      const r = runToday(plan, h), long = longest30(h)
      if (r.kind === 'none') continue
      const m = r.minutes || 25
      if (r.kind !== 'walk' && long && m > long * 1.1 + 0.01) t.problems.push(`run ${m} after ${long} day ${d}`)
      h.runs.push({ date: today, minutes: m, km: null, effort: 4, kind: r.kind })
    }
  }
  t.plan = plan
  return t
}
export { diffDays }
