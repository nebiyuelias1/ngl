export type Area = 'back' | 'neck' | 'shoulder' | 'elbow' | 'wrist' | 'hip' | 'knee' | 'ankle'
export type Focus = 'mobility' | 'strength' | 'cardio' | 'nutrition' | 'recovery'
export type Goal = 'stronger' | 'fitter' | 'looser'
export type Muscle = 'quads' | 'hamstrings' | 'glutes' | 'calves' | 'chest' | 'back' | 'shoulders' | 'biceps' | 'triceps' | 'adductors' | 'core'
export type Pattern =
  | 'squat' | 'lunge' | 'hinge' | 'hpush' | 'vpush' | 'hpull' | 'vpull'
  | 'curl' | 'triceps' | 'hip' | 'calf' | 'core' | 'carry' | 'stretch' | 'mobility' | 'cardio'

/** Local calendar day, YYYY-MM-DD. Stored when logged, so later time zone changes never move it. */
export type Day = string

export interface Video { id: string; by: string }

export interface Exercise {
  id: string
  name: string
  pattern: Pattern
  equip: string
  muscles: Muscle[]
  also?: Muscle[]
  /** The part of the muscle it leans on, in plain words. */
  part?: string
  /** Other names to search by. */
  aka?: string
  /** How much this asks of a body area: 1 = some, 2 = a lot. Missing = little. */
  stress: Partial<Record<Area, 1 | 2>>
  unit: 'reps' | 'time' | 'distance'
  perSide?: boolean
  loaded?: boolean
  /** Smallest sensible weight jump, in kg. */
  step?: number
  perHand?: boolean
  rest: number
  cues: string[]
  easier?: string
  harder?: string
  evidence: string[]
  videos: [Video, Video]
}

export interface RoutineItem { ex: string; sets: number; lo: number; hi: number; group: string }
export interface Routine { id: string; name: string; focus: string; items: RoutineItem[] }

export interface Ache { area: Area; level: number }
export interface CheckIn { date: Day; aches: Ache[]; energy: number; sleep: number; redFlag: boolean }

export type SetKind = 'warmup' | 'normal' | 'drop'
export interface SetLog { kind: SetKind; weight: number | null; reps: number | null; rir?: number; done: boolean }
export interface Entry {
  ex: string
  group: string
  lo: number
  hi: number
  sets: SetLog[]
  /** Load or sets were lowered for aches or tiredness, so this does not count for progression. */
  eased?: boolean
  why?: string
}
export type SessionType = 'gym' | 'mobility' | 'circuit' | 'recovery'
export interface Session {
  id?: number
  date: Day
  type: SessionType
  ref: string
  name: string
  status: 'active' | 'done'
  startedAt: number
  finishedAt?: number
  seconds: number
  entries: Entry[]
  /** Stretch seconds completed per exercise, both sides added together. */
  holds?: Record<string, number>
  restUntil?: number
}
export type RunKind = 'easy' | 'faster' | 'walk'
export interface Run { id?: number; date: Day; minutes: number; km: number | null; effort: number; kind: RunKind }
/** Fingertip-to-floor and knee-to-wall in cm; 2 km timed run in minutes. */
export interface Test { id?: number; date: Day; floor?: number; wallL?: number; wallR?: number; run2k?: number; rating?: number }
export interface HabitLog { key: string; date: Day; habit: string; done: boolean }
export interface LessonLog { lesson: string; date: Day; score: number; total: number }
export interface QuestionState { q: string; box: number; due: Day; right: number; wrong: number }
export interface GameLog { id?: number; date: Day; game: 'myth' | 'match' | 'quiz'; score: number; total: number }

export interface RunPlan { minutes: number; faster: boolean }
export interface Plan {
  /** Which version of the gym program the sessions come from. Missing = 1. */
  program?: number
  block: number
  blockStart: Day
  goal: Goal
  focus: Focus
  second: Focus
  focusPinned: boolean
  gymDays: number[]
  runDays: number[]
  routines: Routine[]
  trunk: 'full' | 'maintain'
  trunkLevel: 1 | 2
  stretches: string[]
  extraAreas: Area[]
  baseWeeks: number
  run: RunPlan
  habit: string
  habitLevel: 0 | 1 | 2
  habitSince: Day
}
export interface PlanVersion { id?: number; date: Day; at: number; plan: Plan; notes: string[] }
export interface Note { ex: string; text: string }
export interface ReviewLog { id?: number; date: Day; kind: 'week' | 'block'; accepted: string[]; declined: string[] }

export interface Settings {
  /** Guided sessions stop at each new exercise so you can watch the demo. */
  demos?: 'wait' | 'auto'
  id: 'me'
  weight: 'kg' | 'lb'
  distance: 'km' | 'mi'
  theme: 'auto' | 'light' | 'dark'
  started: Day
  sound: boolean
  lastBackup?: Day
}

/** Everything the rules may look at. */
export interface History {
  today: Day
  checkins: CheckIn[]
  sessions: Session[]
  runs: Run[]
  tests: Test[]
  habits: HabitLog[]
  lessons: LessonLog[]
  questions: QuestionState[]
  games: GameLog[]
  reviews: ReviewLog[]
}

export interface Change {
  id: string
  title: string
  reason: string
  /** Fields to replace in the plan. Missing for information-only notes. */
  patch?: Partial<Plan>
  tone?: 'good' | 'care' | 'info'
}
