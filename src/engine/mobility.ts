import { ex } from '../data/exercises'
import type { Ache, Area, History, Plan } from '../types'
import { isAllowed, swapFor, todayCheckin } from './aches'

export interface Step { ex: string; side?: 'Left' | 'Right'; seconds: number; part: string }
/** Seconds to get into position: longer when the exercise is new, shorter for another set or side. */
export const readyFor = (s: { ex: string }[], i: number) => i > 0 && s[i - 1].ex === s[i].ex ? 6 : 12
const LIMIT = 15 * 60
export const routineSeconds = (s: Step[]) => s.reduce((n, x, i) => n + x.seconds + readyFor(s, i), 0)

const forArea: Record<Area, string[]> = {
  back: ['knee-to-chest', 'childs-pose'], hip: ['figure-4-stretch', 'adductor-rockback'], knee: ['quad-stretch', 'calf-stretch'],
  ankle: ['ankle-mobility', 'calf-stretch'], shoulder: ['doorway-pec-stretch', 'open-book'], neck: ['open-book'], elbow: ['doorway-pec-stretch'], wrist: ['doorway-pec-stretch'],
}

export function mobilityVariant(h: History): 'A' | 'B' {
  return h.sessions.filter(s => s.type === 'mobility' && s.status === 'done').length % 2 ? 'B' : 'A'
}

function steps(id: string, seconds: number, sets: number, part: string): Step[] {
  const out: Step[] = []
  for (let i = 0; i < sets; i++) {
    if (ex(id).perSide) out.push({ ex: id, side: 'Left', seconds, part }, { ex: id, side: 'Right', seconds, part })
    else out.push({ ex: id, seconds: seconds, part })
  }
  return out
}

export function buildMobility(p: Plan, h: History): Step[] {
  const c = todayCheckin(h)
  if (c?.redFlag) return []
  const aches: Ache[] = c?.aches ?? []
  const v = mobilityVariant(h)
  const used = new Set<string>()
  const pick = (id: string) => {
    let to = swapFor(id, aches, used)
    if (to && used.has(to)) to = null
    if (to) used.add(to)
    return to
  }
  const out: Step[] = []
  const add = (id: string, sec: number, sets: number, part: string) => { const to = pick(id); if (to) out.push(...steps(to, sec, sets, part)) }

  const side = p.trunkLevel === 2 ? 'side-plank' : 'side-plank-knees'
  add('cat-cow', 60, 1, 'Loosen up')
  if (p.trunk === 'full') {
    add('curl-up', 40, 2, 'Trunk control')
    add(side, p.trunkLevel === 2 ? 25 : 20, 2, 'Trunk control')
    add('bird-dog', 40, 2, 'Trunk control')
  } else {
    const n = h.sessions.filter(s => s.type === 'mobility' && s.status === 'done').length
    add(['curl-up', side, 'bird-dog'][n % 3], 30, 2, 'Trunk control')
  }
  const [a, b, d, e] = p.stretches
  const chosen = v === 'A' ? [a, b] : [d, e]
  if (p.trunk === 'maintain') chosen.push(v === 'A' ? d : a)
  for (const id of chosen) if (id) add(id, 45, 2, 'Stretch')
  for (const area of p.extraAreas.slice(0, 1)) {
    const id = forArea[area].find(x => !used.has(x) && isAllowed(ex(x), aches))
    if (id) add(id, 40, 1, `For your ${area}`)
  }
  while (routineSeconds(out) > LIMIT) {
    const i = out.findLastIndex(s => s.part === 'Trunk control')
    if (i < 0) break
    out.splice(out[i].side ? i - 1 : i, out[i].side ? 2 : 1)
  }
  return out
}

/** Longer guided sessions for sore or rest days. */
export function buildRecovery(minutes: 10 | 20 | 30, h: History): Step[] {
  const c = todayCheckin(h)
  if (c?.redFlag) return []
  const aches = c?.aches ?? []
  const order = ['cat-cow', 'childs-pose', 'open-book', 'hip-flexor-stretch', 'figure-4-stretch', 'hamstring-stretch', 'adductor-rockback', 'calf-stretch', 'quad-stretch', 'doorway-pec-stretch', 'knee-to-chest', 'ankle-mobility']
    .filter(id => isAllowed(ex(id), aches))
  const out: Step[] = []
  const limit = minutes * 60
  for (let round = 0; round < 3; round++) for (const id of order) {
    const next = steps(id, 45, 1, round ? 'Second round' : 'Ease in')
    if (routineSeconds([...out, ...next]) > limit) continue
    out.push(...next)
  }
  return out
}
