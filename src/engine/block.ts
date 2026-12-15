import { ex } from '../data/exercises'
import { rotation } from '../data/programs'
import type { Change, Goal, History, Plan } from '../types'
import { acheAverage } from './aches'
import { focusNames, goalNames, pickFocus } from './focus'
import { lifts } from './records'

/** The plan for the next 6 weeks. Main lifts stay so progress is comparable; accessories rotate. */
export function blockReview(p: Plan, h: History, goal: Goal): Change[] {
  const f = pickFocus(goal, h)
  const out: Change[] = [{
    id: 'block', title: `Block ${p.block + 1}: ${goalNames[goal]}`, reason: 'Two technique weeks, three building weeks, then an easier week.', tone: 'good',
    patch: { block: p.block + 1, blockStart: h.today, goal, baseWeeks: 2 },
  }]
  if (!p.focusPinned && (f.focus !== p.focus || f.second !== p.second))
    out.push({ id: 'focus', title: `Focus: ${focusNames[f.focus]}, then ${focusNames[f.second]}`, reason: f.reason, tone: 'info', patch: { focus: f.focus, second: f.second } })

  const back = acheAverage(h, 'back', 0, 14), shoulder = acheAverage(h, 'shoulder', 0, 14)
  const names: string[] = []
  const routines = structuredClone(p.routines)
  for (const r of routines) for (const i of r.items) {
    i.sets = Math.min(i.sets, 3)
    const to = rotation[i.ex]
    if (to && !r.items.some(x => x.ex === to)) {
      names.push(`${ex(i.ex).name} → ${ex(to).name}`)
      i.ex = to
      const u = ex(to).unit
      if (u === 'time') { i.lo = 20; i.hi = 40 } else if (u === 'distance') { i.lo = 20; i.hi = 30 } else if (i.hi > 15) { i.lo = 8; i.hi = 10 }
    } else if (i.ex === 'db-rdl' && back.n >= 4 && back.avg <= 2 && lifts(h, 'db-rdl').length >= 5) {
      names.push('Dumbbell → barbell Romanian deadlift'); i.ex = 'barbell-rdl'
    } else if (i.ex === 'incline-push-up' && shoulder.avg <= 2 && h.sessions.some(s => s.entries.some(e => e.ex === 'incline-push-up' && e.sets.length && e.sets.every(k => k.done && (k.reps ?? 0) >= e.hi)))) {
      names.push('Incline push-up → push-up'); i.ex = 'push-up'; i.lo = 5; i.hi = 10
    }
  }
  if (names.length) out.push({ id: 'refresh', title: 'Refresh supporting exercises', reason: [...new Set(names)].join('; ') + '. Your main lifts stay the same so you can compare.', tone: 'info', patch: { routines } })
  return out
}

/** Patches are applied in order, so later ones win on the same field. */
export const applyChanges = (p: Plan, cs: Change[]): Plan => cs.reduce((x, c) => ({ ...x, ...c.patch }), p)

export interface Compare { label: string; from: string; to: string; better: boolean | null }
export function blockResults(p: Plan, h: History): Compare[] {
  const out: Compare[] = []
  const ts = h.tests.filter(t => t.date >= p.blockStart).sort((a, b) => a.date.localeCompare(b.date))
  const pair = (k: 'floor' | 'wallL' | 'wallR' | 'run2k', label: string, unit: string, lower: boolean, noise: number) => {
    const xs = ts.filter(t => t[k] != null)
    if (xs.length < 2) return
    const a = xs[0][k]!, b = xs.at(-1)![k]!
    const r = (n: number) => Math.round(n * 10) / 10
    out.push({ label, from: `${r(a)} ${unit}`, to: `${r(b)} ${unit}`, better: Math.abs(a - b) < noise ? null : lower ? b < a : b > a })
  }
  pair('floor', 'Fingertips to floor', 'cm', true, 2); pair('wallL', 'Left ankle', 'cm', false, 2); pair('wallR', 'Right ankle', 'cm', false, 2); pair('run2k', '2 km run', 'min', true, 0.2)
  return out
}
