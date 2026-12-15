import type { History, Plan, Run } from '../types'
import { allowedStress, levelOf, todayCheckin, worst, GENTLE, LIGHTER } from './aches'
import { diffDays, weekday } from './dates'

export const SPIKE = 1.1
const real = (r: Run) => r.kind !== 'walk'
export const longest30 = (h: History) => Math.max(0, ...h.runs.filter(r => real(r) && diffDays(h.today, r.date) <= 30 && diffDays(h.today, r.date) >= 0).map(r => r.minutes))
/** The longest run we will suggest: 10% more than your longest in the past 30 days. */
export const runCap = (h: History) => Math.floor(longest30(h) * SPIKE)

export interface RunDay { kind: 'easy' | 'faster' | 'walk' | 'none'; minutes: number; title: string; how: string; why: string }

export function runToday(p: Plan, h: History): RunDay {
  const c = todayCheckin(h)
  if (c?.redFlag) return { kind: 'none', minutes: 0, title: 'No run today', how: 'Get medical advice first.', why: 'You reported a warning sign.' }
  if (worst(c) >= GENTLE) return { kind: 'walk', minutes: 10, title: 'Gentle walk, if it feels fine', how: 'Flat and slow. Stop if it makes the ache worse.', why: 'A strong ache today, so no running.' }
  const legs = Math.max(levelOf(c, 'knee'), levelOf(c, 'ankle'), levelOf(c, 'hip'))
  if (allowedStress(legs) < 2) return { kind: 'walk', minutes: 20, title: '20 min walk or bike', how: 'Easy effort with no impact.', why: 'Running loads your hips, knees and ankles most, and one of them aches.' }

  const sore = levelOf(c, 'back') >= LIGHTER
  const long = longest30(h), ever = h.runs.some(real)
  if (sore && !long) return { kind: 'easy', minutes: 15, title: '15 min run-walk', how: 'Alternate 2 min running with 1 min walking, on flat ground.', why: 'Short today because of your back.' }
  if (!ever && p.run.minutes === 0) return { kind: 'easy', minutes: 0, title: 'Your usual easy run', how: 'Run what you normally would, at a pace where you can talk.', why: 'We start from what you already do, so log your first few runs.' }
  if (!long) {
    const m = ever ? 15 : p.run.minutes
    return { kind: 'easy', minutes: m, title: `${m} min ${ever ? 'run-walk' : 'easy run'}`, how: ever ? 'Alternate 2 min running with 1 min walking.' : 'A pace where you can talk.', why: ever ? 'No runs in the last 30 days, so restart short.' : 'Based on the longest recent run you told us about.' }
  }
  const order = [...p.runDays].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
  const pos = order.indexOf(weekday(h.today))
  const isLong = pos === order.length - 1 || order.length < 2
  let m = Math.min(p.run.minutes || long, runCap(h))
  if (!isLong) m = Math.round(m * 0.75)
  if (sore) return { kind: 'easy', minutes: Math.max(10, Math.round(m * 0.7)), title: `${Math.max(10, Math.round(m * 0.7))} min run-walk`, how: 'Alternate 2 min running with 1 min walking, on flat ground.', why: 'Shorter today because of your back.' }
  if (p.run.faster && pos === 0 && order.length > 1) return { kind: 'faster', minutes: m, title: `${m} min with faster minutes`, how: 'After 10 easy minutes: 6 × 1 min quicker, 1–2 min easy between. Finish easy.', why: 'Your easy running is steady, so one quicker session a week is fine.' }
  return { kind: 'easy', minutes: m, title: `${m} min ${isLong ? 'longer ' : ''}easy run`, how: 'Keep a pace where you can talk in sentences.', why: isLong ? `At most 10% longer than your longest in 30 days (${long} min).` : 'Easy running builds your base and lets you recover.' }
}
