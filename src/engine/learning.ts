import { lessons, questionsOf, type Lesson, type Question, allQuestions } from '../data/lessons'
import type { Day, Focus, History, Plan, QuestionState } from '../types'
import { acheAverage } from './aches'
import { addDays, diffDays } from './dates'
import { sleepAverage } from './focus'
import { isStalled } from './progression'

export const BOXES = [1, 3, 7, 14]

/** Missed questions come back after 1, 3, 7 and 14 days. A question answered right first time never enters the queue. */
export function answer(prev: QuestionState | undefined, q: string, right: boolean, today: Day): QuestionState | null {
  if (!prev) return right ? null : { q, box: 0, due: addDays(today, BOXES[0]), right: 0, wrong: 1 }
  if (!right) return { ...prev, box: 0, due: addDays(today, BOXES[0]), wrong: prev.wrong + 1 }
  if (prev.due > today) return { ...prev, right: prev.right + 1 }
  const box = prev.box + 1
  return { ...prev, box, right: prev.right + 1, due: box >= BOXES.length ? '9999-12-31' : addDays(today, BOXES[box]) }
}
export const dueQuestions = (h: History) => h.questions.filter(q => q.due <= h.today).sort((a, b) => a.due.localeCompare(b.due))

/** Things that happened recently and make a lesson timely. */
export function events(p: Plan, h: History): { tag: string; why: string }[] {
  const out: { tag: string; why: string }[] = []
  if (acheAverage(h, 'back', 0, 3).avg >= 3) out.push({ tag: 'back', why: 'Your back has been talking' })
  if (acheAverage(h, 'knee', 0, 5).avg >= 3 || acheAverage(h, 'ankle', 0, 5).avg >= 3) out.push({ tag: 'run-load', why: 'Your legs ache' })
  if (p.routines.some(r => r.items.some(i => isStalled(h, i.ex)))) out.push({ tag: 'progress', why: 'One of your lifts is stuck' })
  const s = sleepAverage(h, 7); if (s != null && s < 6.5) out.push({ tag: 'sleep', why: 'Your sleep has been short' })
  if (h.runs.some(r => diffDays(h.today, r.date) <= 1 && r.effort >= 8)) out.push({ tag: 'easy-run', why: 'Your last run was hard' })
  if (p.habit === 'protein') out.push({ tag: 'protein', why: 'It fits your habit' })
  return out
}

export function nextLesson(p: Plan, h: History): { lesson: Lesson; why: string } | null {
  const done = new Set(h.lessons.map(l => l.lesson))
  const left = lessons.filter(l => !done.has(l.id))
  if (!left.length) return null
  for (const e of events(p, h)) { const l = left.find(x => x.tags.includes(e.tag)); if (l) return { lesson: l, why: e.why } }
  const order: Focus[] = [p.focus, p.second]
  const turn = h.lessons.length % 3
  if (turn < 2) { const l = left.find(x => x.area === order[turn]); if (l) return { lesson: l, why: turn ? 'From your second focus' : 'From your main focus' } }
  const seen = (a: Focus) => lessons.filter(l => l.area === a && done.has(l.id)).length
  const l = [...left].sort((a, b) => seen(a.area) - seen(b.area))[0]
  return { lesson: l, why: 'Something different' }
}

export function rng(seed: string) {
  let x = 2166136261
  for (const c of seed) x = Math.imul(x ^ c.charCodeAt(0), 16777619)
  return () => { x = Math.imul(x ^ (x >>> 15), 2246822507) ^ Math.imul(x ^ (x >>> 13), 3266489909); return ((x ^= x >>> 16) >>> 0) / 4294967296 }
}
export function shuffle<T>(xs: readonly T[], r: () => number): T[] {
  const a = [...xs]
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] }
  return a
}

/** Share of questions right on the first try, by area. */
export function mastery(h: History): Record<Focus, number | null> {
  const out = {} as Record<Focus, number | null>
  for (const a of ['mobility', 'strength', 'cardio', 'nutrition', 'recovery'] as Focus[]) {
    const xs = h.lessons.filter(l => lessons.find(x => x.id === l.lesson)?.area === a)
    const t = xs.reduce((n, l) => n + l.total, 0)
    out[a] = t ? xs.reduce((n, l) => n + l.score, 0) / t : null
  }
  return out
}

/** Five questions: due ones first, then weaker areas; areas you have mastered get unseen material. */
export function dailyQuiz(h: History, n = 5): Question[] {
  const r = rng('quiz' + h.today), all = allQuestions()
  const picked = dueQuestions(h).map(s => all.find(q => q.id === s.q)).filter((q): q is Question => !!q).slice(0, n)
  const done = new Set(h.lessons.map(l => l.lesson)), m = mastery(h)
  const seen = shuffle(lessons.filter(l => done.has(l.id)).flatMap(questionsOf), r)
    .sort((a, b) => (m[a.area] ?? 1) - (m[b.area] ?? 1)).filter(q => (m[q.area] ?? 0) < 0.85)
  const fresh = shuffle(lessons.filter(l => !done.has(l.id)).flatMap(questionsOf), r)
  for (const q of [...seen.slice(0, Math.max(0, n - picked.length - 1)), ...fresh, ...seen]) {
    if (picked.length >= n) break
    if (!picked.some(x => x.id === q.id)) picked.push(q)
  }
  return shuffle(picked, r)
}
export const dailyGame = (today: Day): 'myth' | 'match' | 'quiz' => (['quiz', 'myth', 'match'] as const)[Math.abs(diffDays(today, '2026-01-01')) % 3]
