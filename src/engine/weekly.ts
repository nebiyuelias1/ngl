import { areaNames, ex } from '../data/exercises'
import { habit, habits } from '../data/habits'
import { PROGRAM, routinesFor } from '../data/programs'
import type { Area, Change, History, Plan } from '../types'
import { acheAverage } from './aches'
import { blockWeek, estimateMinutes, GYM_LIMIT, phase } from './daily'
import { addDays, dayNames, diffDays, weekday, weekStart } from './dates'
import { focusNames, pickFocus, sleepAverage } from './focus'
import { gymSessions, isStalled } from './progression'
import { records } from './records'
import { longest30, runCap, SPIKE } from './running'

const areas: Area[] = ['back', 'neck', 'shoulder', 'elbow', 'wrist', 'hip', 'knee', 'ankle']
const within = (h: History, d: string, days: number) => { const n = diffDays(h.today, d); return n >= 0 && n < days }

export function lastReview(h: History, kind: 'week' | 'block', started: string) {
  return h.reviews.filter(r => r.kind === kind).map(r => r.date).sort().at(-1) ?? started
}
export const weeklyDue = (h: History, started: string) =>
  diffDays(h.today, [lastReview(h, 'week', started), lastReview(h, 'block', started)].sort().at(-1)!) >= 7
export const blockDue = (p: Plan, h: History) => diffDays(h.today, p.blockStart) >= 42

export function weeklyReview(p: Plan, h: History, started: string): Change[] {
  const out: Change[] = []
  const age = diffDays(h.today, started)
  const back = [acheAverage(h, 'back', 0, 7), acheAverage(h, 'back', 7, 14), acheAverage(h, 'back', 14, 21)]

  /* Aches */
  if (back.every(b => b.n >= 3 && b.avg <= 2)) {
    if (p.trunk === 'full') {
      const f = p.focusPinned || p.focus !== 'mobility' ? null : pickFocus(p.goal === 'looser' ? 'stronger' : p.goal, h)
      out.push({ id: 'back-settled', title: `Back work drops to a short daily dose${f ? `; main focus becomes ${focusNames[f.focus]}` : ''}`,
        reason: 'Your back averaged 2 or less for 3 weeks. The spare minutes go to stretching.', tone: 'good',
        patch: { trunk: 'maintain', ...(f ? { focus: f.focus, second: f.second === 'strength' && f.focus === 'strength' ? 'cardio' : f.second } : {}) } })
    }
  } else if (p.trunk === 'maintain' && back[0].n >= 2 && back[0].avg >= 3.5) {
    out.push({ id: 'back-return', title: 'Full back routine returns', reason: `Your back averaged ${back[0].avg.toFixed(1)} this week.`, tone: 'care',
      patch: { trunk: 'full', ...(p.focusPinned ? {} : { focus: 'mobility', second: p.focus === 'mobility' ? p.second : p.focus }) } })
  }
  if (p.trunk === 'full' && blockWeek(p, h.today) >= 2 && p.baseWeeks === 2 && p.block === 1 && back[0].n >= 3 && back[0].avg > 3 && phase(p, h.today) !== 'easier')
    out.push({ id: 'longer-base', title: 'One more week of technique work', reason: `Your back averaged ${back[0].avg.toFixed(1)}, so extra sets can wait.`, tone: 'care', patch: { baseWeeks: 3 } })

  const sore = areas.filter(a => a !== 'back').map(a => ({ a, s: acheAverage(h, a, 0, 7) })).filter(x => x.s.n >= 3 && x.s.avg >= 3).sort((x, y) => y.s.avg - x.s.avg)
  if (sore[0] && !p.extraAreas.includes(sore[0].a))
    out.push({ id: `area-${sore[0].a}`, title: `Add ${areaNames[sore[0].a].toLowerCase()} mobility to your daily routine`, reason: `It averaged ${sore[0].s.avg.toFixed(1)} out of 10 this week.`, tone: 'care', patch: { extraAreas: [sore[0].a] } })
  for (const a of p.extraAreas) {
    const s = acheAverage(h, a, 0, 14)
    if (s.n >= 6 && s.avg < 1 && !sore.length) out.push({ id: `area-off-${a}`, title: `Drop the extra ${areaNames[a].toLowerCase()} work`, reason: 'It has been quiet for two weeks.', tone: 'good', patch: { extraAreas: p.extraAreas.filter(x => x !== a) } })
  }
  for (const a of areas) {
    const now = acheAverage(h, a, 0, 7), then = acheAverage(h, a, 14, 28)
    if (now.n >= 2 && then.n >= 2 && now.avg >= 3 && then.avg >= 3 && now.avg >= then.avg - 0.5)
      out.push({ id: `clinician-${a}`, title: `Get your ${areaNames[a].toLowerCase()} checked`, reason: `It has not improved in about 3 weeks (${then.avg.toFixed(1)} then, ${now.avg.toFixed(1)} now). A doctor or physical therapist can examine it; this app cannot.`, tone: 'care' })
  }

  /* Trunk progression */
  const mob = h.sessions.filter(s => s.type === 'mobility' && s.status === 'done' && within(h, s.date, 14)).length
  if (p.trunkLevel === 1 && mob >= 9 && acheAverage(h, 'worst', 0, 14).avg <= 3)
    out.push({ id: 'side-plank', title: 'Harder side plank: legs straight', reason: `You did your mobility routine ${mob} times in two weeks.`, tone: 'good', patch: { trunkLevel: 2 } })

  /* Stretch mix, from the latest tests */
  const t = [...h.tests].filter(x => x.floor != null || x.wallL != null || x.wallR != null).sort((a, b) => a.date.localeCompare(b.date)).at(-1)
  if (t) {
    const s = [...p.stretches]
    const walls = [t.wallL, t.wallR].filter((x): x is number => x != null)
    const swap = (from: string, to: string) => { const i = s.indexOf(from); if (i >= 0 && !s.includes(to)) { s[i] = to; return true } return false }
    const why: string[] = []
    if (t.floor != null && t.floor <= 0 && swap('hamstring-stretch', 'open-book')) why.push('you can reach the floor, so hamstrings need less')
    if (t.floor != null && t.floor > 5 && swap('open-book', 'hamstring-stretch')) why.push(`your fingertips are ${t.floor} cm from the floor`)
    if (walls.length) {
      const w = Math.min(...walls)
      if (w < 10 && swap('figure-4-stretch', 'ankle-mobility')) why.push(`your stiffer ankle reaches ${w} cm on the wall test`)
      if (w >= 12 && swap('ankle-mobility', 'figure-4-stretch')) why.push('your ankles now move well')
    }
    if (why.length) out.push({ id: 'stretch-mix', title: `New stretch mix: ${s.filter(x => !p.stretches.includes(x)).map(x => ex(x).name.toLowerCase()).join(' and ')}`, reason: `Because ${why.join(', and ')}.`, tone: 'info', patch: { stretches: s } })
  }

  /* Gym days */
  if (p.gymDays.length >= 3 && age >= 21) {
    const weeks = [0, 7, 14].map(o => new Set(gymSessions(h).filter(s => { const n = diffDays(h.today, s.date); return n >= o && n < o + 7 }).map(s => s.date)).size)
    if (weeks.every(n => n < p.gymDays.length) && weeks.reduce((a, b) => a + b, 0) >= 2) {
      const hits = (d: number) => gymSessions(h).filter(s => within(h, s.date, 21) && weekday(s.date) === d).length
      const drop = [...p.gymDays].sort((a, b) => hits(a) - hits(b) || b - a)
      const keep = p.gymDays.filter(d => !drop.slice(0, p.gymDays.length - 2).includes(d))
      out.push({ id: 'two-day', title: `Switch to a 2-day gym plan (${keep.map(d => dayNames[d]).join(' and ')})`, reason: `You made ${weeks[2]}, ${weeks[1]} and ${weeks[0]} sessions in the last 3 weeks. Two full-body days cover everything.`, tone: 'info', patch: { gymDays: keep, routines: routinesFor(2), program: PROGRAM } })
    }
  }

  /* Training volume */
  const planned = p.gymDays.length, did = gymSessions(h).filter(s => within(h, s.date, 7)).length
  if (phase(p, h.today) === 'build' && (p.focus === 'strength' || p.second === 'strength') && did >= planned && acheAverage(h, 'worst', 0, 7).avg <= 3) {
    const r = structuredClone(p.routines)
    let n = 0
    for (const day of r) {
      const i = day.items.find(x => x.group === 'B' && x.sets < 3)
      if (!i) continue
      i.sets++
      const shown = day.items.map(x => ({ ...x, sets: x.sets + (x.group === 'A' ? 1 : 0) }))
      if (estimateMinutes(shown) > GYM_LIMIT) i.sets--; else n++
    }
    if (n) out.push({ id: 'volume', title: `One extra set on ${n === 1 ? 'one day' : `${n} days`}`, reason: `You completed all ${planned} gym sessions and felt fine. It still fits in ${GYM_LIMIT} minutes.`, tone: 'good', patch: { routines: r } })
  }

  /* Running */
  if (age >= 13 && p.runDays.length) {
    const runs = h.runs.filter(r => r.kind !== 'walk')
    const week = runs.filter(r => within(h, r.date, 7)), need = Math.ceil(p.runDays.length * 0.6)
    const legs = Math.max(...(['knee', 'ankle', 'hip', 'back'] as Area[]).map(a => acheAverage(h, a, 0, 7).avg))
    const long = Math.round(longest30(h))
    const cap = p.goal === 'fitter' || p.focus === 'cardio' ? 90 : 60
    if (long > 0) {
      if (p.run.minutes === 0) out.push({ id: 'run-base', title: `Longest weekly run set to ${long} min`, reason: 'That is what you have been running. We build from there.', tone: 'info', patch: { run: { ...p.run, minutes: long } } })
      else if (legs >= 4) { const m = Math.max(10, Math.round(p.run.minutes * 0.85)); if (m < p.run.minutes) out.push({ id: 'run-down', title: `Longest run down to ${m} min`, reason: 'Aches were higher this week.', tone: 'care', patch: { run: { minutes: m, faster: false } } }) }
      else if (week.length >= need && Math.max(0, ...week.map(r => r.minutes)) >= p.run.minutes * 0.95) {
        const m = Math.min(cap, runCap(h), Math.floor(Math.max(p.run.minutes, long) * SPIKE))
        if (m > p.run.minutes) out.push({ id: 'run-up', title: `Longest run up to ${m} min`, reason: `You ran ${week.length} times this week. Runs more than 10% longer than your longest in 30 days were linked with more injuries, so steps stay small.`, tone: 'good', patch: { run: { ...p.run, minutes: m } } })
      }
      const steady = [0, 7, 14, 21].every(o => runs.filter(r => { const n = diffDays(h.today, r.date); return n >= o && n < o + 7 }).length >= 2)
      if (!p.run.faster && steady && legs <= 2 && age >= 28 && (p.goal === 'fitter' || p.focus === 'cardio' || p.second === 'cardio'))
        out.push({ id: 'run-faster', title: 'One run a week gets faster minutes', reason: 'You have run at least twice a week for 4 weeks with few aches.', tone: 'good', patch: { run: { ...(out.find(c => c.id === 'run-up')?.patch?.run ?? p.run), faster: true } } })
    }
  }

  /* Habit */
  const since = diffDays(h.today, p.habitSince)
  const done = (d: number) => h.habits.filter(x => x.habit === p.habit && x.done && within(h, x.date, d) && x.date >= p.habitSince).length
  const hb = habit(p.habit)
  if (since >= 56 && done(28) >= 20) {
    const next = habits.find(x => x.id !== p.habit && (x.area === p.second || x.area === 'nutrition' || x.area === 'recovery') && !h.habits.some(l => l.habit === x.id))
    if (next) out.push({ id: 'habit-next', title: `New habit: ${next.name.toLowerCase()}`, reason: `"${hb.name}" has had 8 weeks and is sticking. Keep it and add the next one.`, tone: 'good', patch: { habit: next.id, habitLevel: 0, habitSince: h.today } })
  } else if (since >= 14 && done(14) >= 11 && p.habitLevel < 2) {
    const l = (p.habitLevel + 1) as 1 | 2
    out.push({ id: 'habit-up', title: `Habit step up: ${hb.levels[l].toLowerCase()}`, reason: `You managed it ${done(14)} of the last 14 days.`, tone: 'good', patch: { habitLevel: l } })
  } else if (since >= 7 && done(7) <= 2 && p.habitLevel > 0) {
    const l = (p.habitLevel - 1) as 0 | 1
    out.push({ id: 'habit-down', title: `Easier habit: ${hb.levels[l].toLowerCase()}`, reason: `It happened ${done(7)} of 7 days. A smaller version is easier to keep.`, tone: 'info', patch: { habitLevel: l } })
  }
  return out
}

export interface CoachNote { good: string[]; watch: string[] }
export function coachNote(p: Plan, h: History): CoachNote {
  const good: string[] = [], watch: string[] = []
  const gym = gymSessions(h).filter(s => within(h, s.date, 7)), plan = p.gymDays.length
  const mob = new Set(h.sessions.filter(s => s.type === 'mobility' && s.status === 'done' && within(h, s.date, 7)).map(s => s.date)).size
  const runs = h.runs.filter(r => within(h, r.date, 7)), mins = Math.round(runs.reduce((n, r) => n + r.minutes, 0))
  if (gym.length >= plan && plan) good.push(`All ${plan} gym sessions done.`)
  else if (gym.length) watch.push(`${gym.length} of ${plan} gym sessions done. The next one picks up where you left off.`)
  else if (plan) watch.push('No gym sessions this week. One is enough to restart.')
  if (mob >= 5) good.push(`Mobility on ${mob} of 7 days.`); else watch.push(`Mobility on ${mob} of 7 days. Try tying it to something you already do each morning.`)
  if (runs.length) good.push(`${runs.length} run${runs.length > 1 ? 's' : ''}, ${mins} minutes.`)
  const recs = gym.flatMap(s => records(s, h))
  if (recs.length) good.push(`${recs.length} new record${recs.length > 1 ? 's' : ''}, including ${ex(recs[0].ex).name.toLowerCase()}.`)
  const a = acheAverage(h, 'worst', 0, 7), b = acheAverage(h, 'worst', 7, 14)
  if (a.n >= 3 && b.n >= 3) { if (a.avg < b.avg - 0.5) good.push(`Aches eased from ${b.avg.toFixed(1)} to ${a.avg.toFixed(1)}.`); else if (a.avg > b.avg + 0.5) watch.push(`Aches rose from ${b.avg.toFixed(1)} to ${a.avg.toFixed(1)}.`) }
  const s = sleepAverage(h, 7); if (s != null) (s >= 7 ? good : watch).push(`Sleep averaged ${s.toFixed(1)} hours.${s < 7 ? ' Adults are advised to get 7 or more.' : ''}`)
  const stuck = [...new Set(p.routines.flatMap(r => r.items.map(i => i.ex)))].filter(id => isStalled(h, id))
  if (stuck.length) watch.push(`${ex(stuck[0]).name} is stuck, so it resets a little lighter.`)
  return { good, watch }
}

/** Minutes of activity in the calendar week, with faster running counted double as vigorous time. */
export function activeMinutes(h: History, start = weekStart(h.today)) {
  const end = addDays(start, 7), inWeek = (d: string) => d >= start && d < end
  let moderate = 0, vigorous = 0
  for (const r of h.runs) if (inWeek(r.date)) { if (r.kind === 'walk') moderate += r.minutes; else vigorous += r.minutes }
  for (const s of h.sessions) if (s.type === 'circuit' && s.status === 'done' && inWeek(s.date)) moderate += s.seconds / 60
  return { moderate: Math.round(moderate), vigorous: Math.round(vigorous), equivalent: Math.round(moderate + vigorous * 2) }
}
