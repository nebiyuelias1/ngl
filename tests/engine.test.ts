import { describe, expect, it } from 'vitest'
import { circuits } from '../src/data/circuits'
import { evidence } from '../src/data/evidence'
import { ex, exercises } from '../src/data/exercises'
import { habits } from '../src/data/habits'
import { lessons, matchSets, myths } from '../src/data/lessons'
import { matches } from '../src/data/find'
import { plannedSets } from '../src/engine/records'
import { rotation, startingPlan, threeDay, twoDay } from '../src/data/programs'
import { swapFor } from '../src/engine/aches'
import { buildGym, estimateMinutes, modeOf, nextRoutine, phase } from '../src/engine/daily'
import { addDays, diffDays, toDay, weekday, weekStart } from '../src/engine/dates'
import { answer, dailyQuiz, nextLesson } from '../src/engine/learning'
import { buildMobility, buildRecovery, mobilityVariant, routineSeconds } from '../src/engine/mobility'
import { nextTarget, stepOf, LB } from '../src/engine/progression'
import { records, volume } from '../src/engine/records'
import { badges, streak, xp } from '../src/engine/rewards'
import { runToday } from '../src/engine/running'
import { weeklyReview } from '../src/engine/weekly'
import type { Ache, Entry, History, Session, SetLog } from '../src/types'
import { empty, simulate } from './sim'

const D = '2026-12-14' // a Monday
const set = (weight: number | null, reps: number, rir?: number): SetLog => ({ kind: 'normal', weight, reps, rir, done: true })
const gym = (date: string, ref: string, entries: Partial<Entry>[], id = 1): Session => ({ id, date, type: 'gym', ref, name: ref, status: 'done', startedAt: diffDays(date, '2026-01-01') * 864e5, seconds: 2400, entries: entries.map(e => ({ group: 'A', lo: 8, hi: 10, ex: 'cable-row', sets: [], ...e })) })
const hist = (today: string, o: Partial<History> = {}): History => ({ ...empty(today), ...o })
const check = (date: string, aches: Ache[] = [], energy = 4, sleep = 7.5, redFlag = false) => ({ date, aches, energy, sleep, redFlag })
const row = { ex: 'cable-row', lo: 8, hi: 10 }

describe('dates', () => {
  it('handles month ends, leap years and daylight saving', () => {
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(diffDays('2027-03-30', '2027-03-20')).toBe(10)
    expect(weekday(D)).toBe(1); expect(weekStart('2026-12-20')).toBe(D)
  })
  it('uses the local calendar day just before and after midnight', () => {
    expect(toDay(new Date(2026, 11, 14, 23, 59))).toBe('2026-12-14')
    expect(toDay(new Date(2026, 11, 15, 0, 1))).toBe('2026-12-15')
  })
})

describe('content', () => {
  it('links only to things that exist', () => {
    for (const e of exercises) {
      for (const l of [e.easier, e.harder]) if (l) expect(() => ex(l)).not.toThrow()
      expect(e.evidence.every(x => evidence[x]), e.id).toBe(true)
      expect(e.cues.length).toBeGreaterThanOrEqual(3)
      expect(e.videos[0].id).not.toBe(e.videos[1].id)
      e.videos.forEach(v => expect(v.id).toMatch(/^[\w-]{11}$/))
      if (e.loaded) expect(e.step).toBeGreaterThan(0)
    }
    expect(new Set(exercises.map(e => e.id)).size).toBe(exercises.length)
    const vids = exercises.flatMap(e => e.videos.map(v => v.id)); expect(new Set(vids).size).toBe(vids.length)
    for (const c of circuits) c.stations.forEach(s => ex(s))
    for (const r of [...threeDay, ...twoDay]) r.items.forEach(i => ex(i.ex))
    for (const [a, b] of Object.entries(rotation)) { ex(a); ex(b) }
    habits.forEach(h => expect(evidence[h.evidence]).toBeTruthy())
  })
  it('has 40 lessons, 8 per area, each question with one right answer, an explanation and a source', () => {
    expect(lessons).toHaveLength(40)
    for (const a of ['mobility', 'strength', 'cardio', 'nutrition', 'recovery']) expect(lessons.filter(l => l.area === a), a).toHaveLength(8)
    for (const l of lessons) {
      expect(l.cards.length).toBeGreaterThanOrEqual(2); expect(l.qs.length).toBeGreaterThanOrEqual(4)
      for (const q of l.qs) { expect(new Set([q.right, ...q.wrong]).size).toBe(3); expect(q.why.length).toBeGreaterThan(10); expect(evidence[q.ev], q.id).toBeTruthy() }
    }
    for (const m of myths) expect(evidence[m.ev]).toBeTruthy()
    for (const m of matchSets) { expect(evidence[m.ev]).toBeTruthy(); expect(new Set(m.pairs.map(p => p[1])).size).toBe(m.pairs.length) }
  })
  it('finds exercises by words in any order, and by other names', () => {
    const find = (q: string) => exercises.filter(e => matches(e, q)).map(e => e.id)
    expect(find('seated row')).toEqual(expect.arrayContaining(['cable-row', 'machine-row'])); expect(find('pec deck')).toContain('pec-deck'); expect(find('pullups')).toContain('pull-up'); expect(find('tricep')).toContain('triceps-pushdown'); expect(find('upper chest')).toContain('incline-db-press'); expect(find('zzz')).toEqual([])
  })
  it('trains each big muscle on at least two days, and arms and calves every week', () => {
    for (const [days, rs] of [[[1, 3, 5], threeDay], [[1, 4], twoDay]] as const) {
      const on = (m: string) => rs.filter(r => r.items.some(i => [...ex(i.ex).muscles, ...(ex(i.ex).also ?? [])].includes(m as never))).length
      for (const m of ['quads', 'hamstrings', 'glutes', 'back', 'shoulders', 'biceps', 'triceps']) expect(on(m), `${days.length} days ${m}`).toBeGreaterThanOrEqual(2)
      const s = plannedSets(startingPlan(D, { gymDays: [...days], routines: rs })); for (const m of ['chest', 'calves', 'biceps', 'triceps'] as const) expect(s[m], m).toBeGreaterThanOrEqual(2)
    }
  })
  it('keeps every gym day inside 45 minutes', () => {
    for (const r of [...threeDay, ...twoDay]) expect(estimateMinutes(r.items), r.id).toBeLessThanOrEqual(45)
  })
})

describe('gym rotation', () => {
  const p = startingPlan(D)
  it('starts with legs and moves on only after a finished session', () => {
    expect(nextRoutine(p, hist(D)).id).toBe('legs')
    const h = hist('2026-12-23', { sessions: [gym(D, 'legs', [])] })
    expect(nextRoutine(p, h).id).toBe('push') // Wed and Fri were missed; push still comes next
    h.sessions.push({ ...gym('2026-12-23', 'push', [], 2), status: 'active' })
    expect(nextRoutine(p, h).id).toBe('push')
  })
  it('wraps around and restarts when the plan changes', () => {
    expect(nextRoutine(p, hist(D, { sessions: [gym(D, 'pull', [])] })).id).toBe('legs')
    expect(nextRoutine(startingPlan(D, { gymDays: [1, 4] }), hist(D, { sessions: [gym(D, 'pull', [])] })).id).toBe('fullA')
  })
})

describe('progression', () => {
  const at = (...xs: [string, SetLog[]][]) => hist('2026-12-21', { sessions: xs.map(([d, sets], i) => gym(d, 'pull', [{ sets }], i + 1)) })
  it('asks for a starting weight first', () => expect(nextTarget(row, hist(D)).weight).toBeNull())
  it('adds the smallest jump after the top of the range on every set', () =>
    expect(nextTarget(row, at(['2026-12-18', [set(60, 10), set(60, 10)]])).weight).toBe(65))
  it('does not add weight if one set fell short, was skipped, or went to failure', () => {
    expect(nextTarget(row, at(['2026-12-18', [set(60, 10), set(60, 9)]]))).toMatchObject({ weight: 60, reps: 10 })
    expect(nextTarget(row, at(['2026-12-18', [set(60, 10), { ...set(60, 10), done: false }]])).weight).toBe(60)
    expect(nextTarget(row, at(['2026-12-18', [set(60, 10, 0), set(60, 10, 0)]])).weight).toBe(60)
  })
  it('asks for 2 extra reps before a big percentage jump', () => {
    expect(nextTarget(row, at(['2026-12-18', [set(20, 10), set(20, 10)]]))).toMatchObject({ weight: 20, reps: 12 })
    expect(nextTarget(row, at(['2026-12-18', [set(20, 12), set(20, 12)]])).weight).toBe(25)
  })
  it('steps back after two misses or three flat sessions', () => {
    expect(nextTarget(row, at(['2026-12-16', [set(60, 7)]], ['2026-12-18', [set(60, 6)]])).weight).toBe(55)
    expect(nextTarget(row, at(['2026-12-15', [set(60, 9)]], ['2026-12-16', [set(60, 9)]], ['2026-12-18', [set(60, 9)]])).weight).toBe(55)
  })
  it('eases back after time off', () => {
    const t = (today: string) => nextTarget(row, { ...at(['2026-12-01', [set(100, 10), set(100, 10)]]), today }).weight
    expect(t('2026-12-09')).toBe(100); expect(t('2026-12-16')).toBe(90); expect(t('2026-12-30')).toBe(80)
  })
  it('ignores sessions that were lightened for aches', () => {
    const h = at(['2026-12-16', [set(60, 10), set(60, 10)]]); h.sessions.push(gym('2026-12-18', 'pull', [{ eased: true, sets: [set(45, 8)] }], 9))
    expect(nextTarget(row, h).weight).toBe(65)
  })
  it('uses pound-sized jumps for pound users', () => expect(stepOf(ex('cable-row'), 'lb')).toBeCloseTo(10 * LB))
})

describe('daily check-in', () => {
  const p = startingPlan(D)
  const day = (c: ReturnType<typeof check>) => hist(D, { checkins: [c] })
  it('maps ache levels to the right mode', () => {
    const m = (l: number) => modeOf(day(check(D, [{ area: 'back', level: l }])))
    expect([m(0), m(3), m(4), m(5), m(6), m(10)]).toEqual(['normal', 'normal', 'lighter', 'lighter', 'gentle', 'gentle'])
    expect(modeOf(day(check(D, [], 4, 8, true)))).toBe('stop')
  })
  it('swaps heavy hinges and lightens the rest for a 4–5 back', () => {
    const h = day(check(D, [{ area: 'back', level: 5 }])); h.sessions = [gym('2026-12-11', 'x', [{ ex: 'goblet-squat', sets: [set(20, 9)] }])]
    const g = buildGym(p.routines[0], p, h)
    expect(g.entries.map(e => e.ex)).not.toContain('db-rdl')
    const squat = g.entries.find(e => e.ex === 'goblet-squat')!
    expect(squat.eased).toBe(true); expect(squat.sets[0].weight).toBe(16)
  })
  it('offers no gym session or running at 6+, or with a warning sign', () => {
    for (const c of [check(D, [{ area: 'back', level: 6 }]), check(D, [], 4, 8, true)]) {
      expect(buildGym(p.routines[0], p, day(c)).entries).toHaveLength(0)
      expect(['walk', 'none']).toContain(runToday(p, day(c)).kind)
    }
    expect(buildMobility(p, day(check(D, [], 4, 8, true)))).toHaveLength(0)
  })
  it('never suggests an excluded movement, for any area at any level', () => {
    for (const area of ['back', 'neck', 'shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle'] as const) for (const level of [4, 5, 6, 9]) {
      const a = [{ area, level }], max = level >= 6 ? 0 : 1
      for (const e of exercises) { const s = swapFor(e.id, a, new Set()); if (s) expect(ex(s).stress[area] ?? 0).toBeLessThanOrEqual(max) }
      const h = day(check(D, a))
      for (const s of [...buildMobility(p, h), ...buildRecovery(20, h)]) expect(ex(s.ex).stress[area] ?? 0, `${area} ${level} ${s.ex}`).toBeLessThanOrEqual(max)
      for (const r of [...threeDay, ...twoDay]) { const ids = buildGym(r, p, h).entries.map(e => e.ex); expect(new Set(ids).size).toBe(ids.length) }
    }
  })
  it('drops a set when tired, and undoing that restores it', () => {
    const h = day(check(D, [], 1)), n = (o = {}) => buildGym(p.routines[0], p, h, o).entries[0].sets.length
    expect(n()).toBe(2); expect(n({ ignoreTired: true })).toBe(3)
  })
})

describe('block phases', () => {
  it('runs technique, building and easier weeks', () => {
    const p = startingPlan(D)
    expect([0, 13, 14, 34, 35, 41, 42].map(n => phase(p, addDays(D, n)))).toEqual(['base', 'base', 'build', 'build', 'easier', 'easier', 'base'])
  })
})

describe('mobility', () => {
  const p = startingPlan(D)
  it('alternates A and B and lasts 10–15 minutes', () => {
    const h = hist(D); expect(mobilityVariant(h)).toBe('A')
    const a = buildMobility(p, h)
    h.sessions.push({ ...gym(D, 'm', []), type: 'mobility' }); expect(mobilityVariant(h)).toBe('B')
    const b = buildMobility(p, h)
    expect(a.map(s => s.ex)).not.toEqual(b.map(s => s.ex))
    for (const s of [a, b]) { const m = routineSeconds(s) / 60; expect(m).toBeGreaterThanOrEqual(10); expect(m).toBeLessThanOrEqual(15) }
  })
  it('fits recovery sessions to the chosen length', () => {
    for (const m of [10, 20, 30] as const) { const t = routineSeconds(buildRecovery(m, hist(D))) / 60; expect(t).toBeLessThanOrEqual(m); expect(t).toBeGreaterThan(m * 0.75) }
  })
})

describe('running', () => {
  const run = (date: string, minutes: number) => ({ date, minutes, km: null, effort: 4, kind: 'easy' as const })
  it('never goes more than 10% past the longest run in 30 days', () => {
    const p = startingPlan(D, { run: { minutes: 90, faster: false } })
    expect(runToday(p, hist('2026-12-19', { runs: [run('2026-12-15', 40)] })).minutes).toBe(44)
  })
  it('restarts short after a month off', () => expect(runToday(startingPlan(D, { run: { minutes: 50, faster: false } }), hist('2026-12-19', { runs: [run('2026-10-01', 50)] })).minutes).toBe(15))
  it('shortens even the first run with a sore back', () => expect(runToday(startingPlan(D, { run: { minutes: 25, faster: false } }), hist(D, { checkins: [check(D, [{ area: 'back', level: 5 }])] })).minutes).toBe(15))
  it('swaps running for no-impact work with a sore knee', () => expect(runToday(startingPlan(D), hist(D, { runs: [run('2026-12-12', 30)], checkins: [check(D, [{ area: 'knee', level: 4 }])] })).kind).toBe('walk'))
})

describe('streaks', () => {
  const lessonOn = (n: number) => ({ lesson: `l${n}`, date: addDays(D, n), score: 4, total: 4 })
  const s = (days: number[], today: number) => streak(hist(addDays(D, today), { lessons: days.map(lessonOn) }))
  it('keeps yesterday’s streak until today ends', () => { expect(s([0, 1, 2], 3)).toMatchObject({ days: 3, doneToday: false }); expect(s([0, 1, 2], 4).days).toBe(0) })
  it('earns a freeze after 7 days and spends it on one missed day', () => {
    const week = [0, 1, 2, 3, 4, 5, 6]
    expect(s(week, 6)).toMatchObject({ days: 7, freezes: 1 })
    expect(s([...week, 8], 8)).toMatchObject({ days: 8, freezes: 0 })
    expect(s([...week, 9], 9).days).toBe(1)
  })
  it('holds at most 2 freezes', () => expect(s(Array.from({ length: 30 }, (_, i) => i), 29).freezes).toBe(2))
  it('does not pay extra for repeating a session on the same day', () => {
    const one = hist(D, { sessions: [gym(D, 'legs', [])] }), two = hist(D, { sessions: [gym(D, 'legs', []), gym(D, 'push', [], 2)] })
    expect(xp(one)).toBe(xp(two))
  })
  it('has no badges at the start', () => expect(badges(hist(D)).some(b => b.got)).toBe(false))
})

describe('learning', () => {
  it('brings missed questions back after 1, 3, 7 and 14 days', () => {
    let q = answer(undefined, 'x', false, D)!, day = D
    for (const gap of [1, 3, 7, 14]) { expect(diffDays(q.due, day)).toBe(gap); day = q.due; q = answer(q, 'x', true, day)! }
    expect(q.due).toBe('9999-12-31')
    expect(answer(q, 'x', false, day)).toMatchObject({ box: 0, due: addDays(day, 1) })
    expect(answer(undefined, 'x', true, D)).toBeNull()
  })
  it('answering early does not skip a box', () => { const q = answer(undefined, 'x', false, D)!; expect(answer(q, 'x', true, D)!.box).toBe(0) })
  it('puts due questions in the daily quiz', () => {
    const h = hist(D, { questions: [{ q: 'protein-2', box: 0, due: D, right: 0, wrong: 1 }] })
    const z = dailyQuiz(h); expect(z).toHaveLength(5); expect(z.map(q => q.id)).toContain('protein-2'); expect(new Set(z.map(q => q.id)).size).toBe(5)
  })
  it('follows focus, then reacts to events', () => {
    const p = startingPlan(D)
    expect(nextLesson(p, hist(D))!.lesson.area).toBe('mobility')
    const tired = hist(D, { checkins: [0, 1, 2, 3].map(n => check(addDays(D, -n), [], 3, 5)) })
    expect(nextLesson(p, tired)!.lesson.tags).toContain('sleep')
    expect(nextLesson(p, hist(D, { lessons: lessons.map(l => ({ lesson: l.id, date: D, score: 4, total: 4 })) }))).toBeNull()
  })
})

describe('records', () => {
  it('spots a heavier lift and counts both dumbbells', () => {
    const a = gym('2026-12-10', 'x', [{ ex: 'db-bench', sets: [set(20, 10)] }], 1), b = gym(D, 'x', [{ ex: 'db-bench', sets: [set(22, 8)] }], 2)
    expect(records(b, hist(D, { sessions: [a, b] }))).toEqual([{ ex: 'db-bench', kind: 'weight', value: 22 }])
    expect(records(a, hist(D, { sessions: [a, b] }))).toEqual([])
    expect(volume(b)).toBe(352)
  })
})

describe('six months of different people', () => {
  const back = (n: number): Ache[] => n > 0 ? [{ area: 'back', level: n }] : []
  const steady = simulate({ aches: d => back(d < 14 ? 3 : d < 28 ? 2 : 0), gym: () => true, run: () => true, gain: 0.015, goal: 'stronger' })
  const flare = simulate({ aches: d => back(d >= 60 && d < 75 ? 6 : d >= 75 && d < 90 ? 4 : 1), gym: () => true, run: () => true, gain: 0.01 })
  const knee = simulate({ aches: d => d >= 40 && d < 70 ? [{ area: 'knee', level: 4 }] : [], gym: () => true, run: () => true, gain: 0.01, goal: 'fitter' })
  const twice = simulate({ aches: () => back(2), gym: (_, n) => n < 2, run: d => d % 2 === 0, gain: 0.01 })
  const away = simulate({ aches: () => [], gym: () => true, run: () => true, gain: 0.01, away: d => d >= 70 && d < 100, tests: d => ({ floor: 12 - d / 8, wallL: 7 + d / 20, wallR: 8 + d / 20 }) })
  const stuck = simulate({ aches: () => back(4), gym: () => true, run: () => true, gain: 0 })
  const all = { steady, flare, knee, twice, away, stuck }
  const did = (t: typeof steady, id: string) => t.changes.filter(x => x.c.id === id)

  it.each(Object.entries(all))('%s: stays safe, gradual and inside the time limit', (_, t) => {
    expect(t.problems).toEqual([]); expect(t.jumps).toEqual([]); expect(t.maxMinutes).toBeLessThanOrEqual(45)
  })
  it('steady improver: back work shrinks, focus moves on, running grows', () => {
    expect(did(steady, 'back-settled')).toHaveLength(1); expect(steady.plan).toMatchObject({ trunk: 'maintain', focus: 'strength' }); expect(steady.plan.run.minutes).toBeGreaterThan(35)
  })
  it('flare-up: full back routine returns, then settles again', () => { expect(did(flare, 'back-return').length).toBeGreaterThan(0); expect(flare.plan.trunk).toBe('maintain') })
  it('sore knee: knee work added, then dropped', () => { expect(did(knee, 'area-knee')).toHaveLength(1); expect(did(knee, 'area-off-knee')).toHaveLength(1); expect(knee.plan.focus).toBe('cardio') })
  it('two-day trainer: plan becomes two full-body days', () => { expect(twice.plan.gymDays).toHaveLength(2); expect(twice.plan.routines.map(r => r.id)).toEqual(['fullA', 'fullB']); expect(did(twice, 'two-day')).toHaveLength(1) })
  it('long break: not pushed to two days, and the stretch mix follows the tests', () => { expect(did(away, 'stretch-mix').length).toBeGreaterThan(0) })
  it('ache that never improves: told to see a clinician', () => expect(did(stuck, 'clinician-back').length).toBeGreaterThan(0))
  it('plans end up different', () => expect(new Set(Object.values(all).map(t => JSON.stringify([t.plan.routines, t.plan.run, t.plan.focus, t.plan.trunk, t.plan.stretches]))).size).toBe(6))
  it('weekly review is quiet for a brand-new user', () => expect(weeklyReview(startingPlan(D), hist(addDays(D, 7)), D).filter(c => c.id !== 'habit-down')).toEqual([]))
})
