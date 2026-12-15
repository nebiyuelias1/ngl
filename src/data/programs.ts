import type { Day, Plan, Routine, RoutineItem } from '../types'

const it = (group: string, ex: string, sets: number, lo: number, hi: number): RoutineItem => ({ group, ex, sets, lo, hi })

export const threeDay: Routine[] = [
  { id: 'legs', name: 'Leg day', focus: 'Legs first, plus back and chest', items: [
    it('A', 'goblet-squat', 3, 8, 10), it('A', 'chest-supported-row', 2, 10, 12),
    it('B', 'db-rdl', 3, 8, 10), it('B', 'incline-push-up', 2, 8, 12),
    it('C', 'calf-raise', 2, 10, 15),
  ] },
  { id: 'push', name: 'Push day', focus: 'Chest and shoulders, plus legs and back', items: [
    it('A', 'db-bench', 3, 8, 10), it('A', 'leg-press', 3, 8, 10),
    it('B', 'db-shoulder-press', 2, 8, 10), it('B', 'lat-pulldown', 2, 10, 12),
    it('C', 'pallof-press', 2, 8, 10),
  ] },
  { id: 'pull', name: 'Pull day', focus: 'Back and glutes, plus legs and core', items: [
    it('A', 'lat-pulldown', 3, 8, 10), it('A', 'hip-thrust', 3, 8, 10),
    it('B', 'cable-row', 3, 8, 10), it('B', 'split-squat', 2, 8, 10),
    it('C', 'suitcase-carry', 2, 20, 30),
  ] },
]

export const twoDay: Routine[] = [
  { id: 'fullA', name: 'Full body A', focus: 'Squat, row, press and glutes', items: [
    it('A', 'goblet-squat', 3, 8, 10), it('A', 'cable-row', 3, 8, 10),
    it('B', 'db-bench', 3, 8, 10), it('B', 'hip-thrust', 3, 8, 10),
    it('C', 'calf-raise', 2, 10, 15),
  ] },
  { id: 'fullB', name: 'Full body B', focus: 'Hinge, pull, shoulders and core', items: [
    it('A', 'db-rdl', 3, 8, 10), it('A', 'lat-pulldown', 3, 8, 10),
    it('B', 'split-squat', 2, 8, 10), it('B', 'db-shoulder-press', 3, 8, 10),
    it('C', 'pallof-press', 2, 8, 10),
  ] },
]

export const routinesFor = (gymDays: number): Routine[] => structuredClone(gymDays <= 2 ? twoDay : threeDay)

export function startingPlan(today: Day, o: Partial<Plan> = {}): Plan {
  const gymDays = o.gymDays ?? [1, 3, 5]
  return {
    block: 1, blockStart: today, goal: 'looser', focus: 'mobility', second: 'strength', focusPinned: false,
    gymDays, runDays: [2, 4, 6], routines: routinesFor(gymDays.length),
    trunk: 'full', trunkLevel: 1,
    stretches: ['hip-flexor-stretch', 'hamstring-stretch', 'figure-4-stretch', 'calf-stretch'],
    extraAreas: [], baseWeeks: 2, run: { minutes: 0, faster: false },
    habit: 'walk', habitLevel: 1, habitSince: today, ...o,
  }
}

/** Accessory exercises that trade places at the start of a new block. */
export const rotation: Record<string, string> = {
  'chest-supported-row': 'face-pull', 'face-pull': 'chest-supported-row',
  'db-shoulder-press': 'landmine-press', 'landmine-press': 'db-shoulder-press',
  'split-squat': 'reverse-lunge', 'reverse-lunge': 'split-squat',
  'suitcase-carry': 'farmer-carry', 'farmer-carry': 'suitcase-carry',
  'pallof-press': 'plank', 'plank': 'pallof-press',
}
