import type { Focus, Goal, History } from '../types'
import { acheAverage } from './aches'
import { diffDays } from './dates'

export const focusNames: Record<Focus, string> = { mobility: 'Mobility & aches', strength: 'Strength', cardio: 'Cardio', nutrition: 'Nutrition', recovery: 'Recovery' }
export const goalNames: Record<Goal, string> = { stronger: 'Stronger', fitter: 'Fitter', looser: 'Looser' }

export function sleepAverage(h: History, days = 14) {
  const xs = h.checkins.filter(c => diffDays(h.today, c.date) < days && c.sleep > 0)
  return xs.length >= 4 ? xs.reduce((n, c) => n + c.sleep, 0) / xs.length : null
}

/** Aches come first, then your goal. Short sleep becomes the second focus. */
export function pickFocus(goal: Goal, h: History): { focus: Focus; second: Focus; reason: string } {
  const a = acheAverage(h, 'worst', 0, 14), sleep = sleepAverage(h)
  const want: Focus = goal === 'stronger' ? 'strength' : goal === 'fitter' ? 'cardio' : 'mobility'
  const other: Focus = want === 'strength' ? 'cardio' : 'strength'
  if (a.n >= 4 && a.avg > 3) return { focus: 'mobility', second: want === 'mobility' ? 'strength' : want, reason: `Aches averaged ${a.avg.toFixed(1)} out of 10 over two weeks, so they come first.` }
  if (sleep != null && sleep < 6.5) return { focus: want, second: 'recovery', reason: `Your goal leads. Sleep averaged ${sleep.toFixed(1)} hours, so recovery is second.` }
  return { focus: want, second: other, reason: 'Aches are settled, so your goal leads.' }
}
