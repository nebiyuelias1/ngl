import Dexie, { type Table } from 'dexie'
import { useLiveQuery } from 'dexie-react-hooks'
import { startingPlan } from './data/programs'
import { toDay } from './engine/dates'
import { answer } from './engine/learning'
import { applyChanges } from './engine/block'
import type { Change, CheckIn, GameLog, HabitLog, History, LessonLog, Note, Plan, PlanVersion, QuestionState, ReviewLog, Run, Session, Settings, Test } from './types'

class NglDB extends Dexie {
  checkins!: Table<CheckIn, string>
  sessions!: Table<Session, number>
  runs!: Table<Run, number>
  tests!: Table<Test, number>
  habits!: Table<HabitLog, string>
  lessons!: Table<LessonLog, string>
  questions!: Table<QuestionState, string>
  games!: Table<GameLog, number>
  reviews!: Table<ReviewLog, number>
  plans!: Table<PlanVersion, number>
  notes!: Table<Note, string>
  settings!: Table<Settings, string>
  constructor() {
    super('ngl')
    this.version(1).stores({
      checkins: 'date', sessions: '++id, date, status', runs: '++id, date', tests: '++id, date', habits: 'key, date', lessons: 'lesson',
      questions: 'q, due', games: '++id, date', reviews: '++id, date', plans: '++id, date', notes: 'ex', settings: 'id',
    })
  }
}
export const db = new NglDB()

export interface AppState { settings: Settings; plan: Plan; version: PlanVersion; previous: PlanVersion | null; h: History; notes: Record<string, string>; active: Session | null }

export function useApp(today: string): AppState | null | undefined {
  return useLiveQuery(async () => {
    const [settings, plans, checkins, sessions, runs, tests, habits, lessons, questions, games, reviews, notes] = await Promise.all([
      db.settings.get('me'), db.plans.orderBy('id').toArray(), db.checkins.toArray(), db.sessions.toArray(), db.runs.toArray(), db.tests.toArray(),
      db.habits.toArray(), db.lessons.toArray(), db.questions.toArray(), db.games.toArray(), db.reviews.toArray(), db.notes.toArray(),
    ])
    const version = plans.at(-1)
    if (!settings || !version) return null
    return {
      settings, version, plan: version.plan, previous: plans.at(-2) ?? null,
      h: { today, checkins, sessions, runs, tests, habits, lessons, questions, games, reviews },
      notes: Object.fromEntries(notes.map(n => [n.ex, n.text])),
      active: sessions.find(s => s.status === 'active') ?? null,
    }
  }, [today])
}

export async function setUp(settings: Partial<Settings>, plan: Partial<Plan>) {
  const today = toDay(new Date())
  await db.transaction('rw', db.settings, db.plans, async () => {
    await db.settings.put({ id: 'me', weight: 'kg', distance: 'km', theme: 'auto', sound: true, started: today, ...settings })
    await db.plans.add({ date: today, at: Date.now(), plan: startingPlan(today, plan), notes: ['Your starting plan'] })
  })
  void navigator.storage?.persist?.()
}
export const savePlan = (plan: Plan, notes: string[]) => db.plans.add({ date: toDay(new Date()), at: Date.now(), plan, notes })
/** Go back one version. Adds nothing new, so undo can be pressed again to go further back. */
export async function undoPlan() {
  const last = await db.plans.orderBy('id').reverse().limit(2).toArray()
  if (last.length === 2) await db.plans.delete(last[0].id!)
}
export async function acceptReview(kind: 'week' | 'block', plan: Plan, all: Change[], chosen: Set<string>) {
  const yes = all.filter(c => chosen.has(c.id))
  await db.transaction('rw', db.plans, db.reviews, async () => {
    if (yes.some(c => c.patch)) await savePlan(applyChanges(plan, yes), yes.filter(c => c.patch).map(c => c.title))
    await db.reviews.add({ date: toDay(new Date()), kind, accepted: yes.map(c => c.id), declined: all.filter(c => !chosen.has(c.id)).map(c => c.id) })
  })
}
export async function logAnswer(q: string, right: boolean) {
  await db.transaction('rw', db.questions, async () => {
    const next = answer(await db.questions.get(q), q, right, toDay(new Date()))
    if (next) await db.questions.put(next)
  })
}
export async function toggleHabit(habit: string, date: string, done: boolean) {
  const key = `${date}:${habit}`
  if (done) await db.habits.put({ key, date, habit, done }); else await db.habits.delete(key)
}

const FORMAT = 'ngl-backup'
export async function exportData() {
  const data: Record<string, unknown[]> = {}
  for (const t of db.tables) data[t.name] = await t.toArray()
  return JSON.stringify({ format: FORMAT, version: 1, exported: new Date().toISOString(), data })
}
/** Checks the file fully before touching anything, then replaces everything in one step. */
export async function importData(text: string) {
  let f: { format?: string; version?: number; data?: Record<string, unknown[]> }
  try { f = JSON.parse(text) } catch { throw new Error('That file is not an NGL backup.') }
  if (f?.format !== FORMAT || f.version !== 1 || !f.data || !Array.isArray(f.data.settings) || !f.data.settings.length || !Array.isArray(f.data.plans) || !f.data.plans.length)
    throw new Error('That file is not an NGL backup.')
  for (const t of db.tables) if (f.data[t.name] != null && !Array.isArray(f.data[t.name])) throw new Error('That backup is damaged.')
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) { await t.clear(); await t.bulkAdd(f.data![t.name] ?? []) }
  })
}
export const wipe = () => db.transaction('rw', db.tables, async () => { for (const t of db.tables) await t.clear() })
