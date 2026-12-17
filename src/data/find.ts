import type { Exercise } from '../types'

const clean = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
/** Every word must appear somewhere, in any order, so "seated row" finds "Seated cable row". */
export function matches(e: Exercise, q: string) {
  const text = clean(`${e.name} ${e.aka ?? ''} ${e.part ?? ''} ${e.muscles.join(' ')} ${e.equip}`), tight = text.replace(/ /g, '')
  return clean(q).split(' ').every(w => text.includes(w) || tight.includes(w) || (w.length > 3 && w.endsWith('s') && text.includes(w.slice(0, -1))))
}
/** Exercises whose name matches best come first. */
export const rank = (e: Exercise, q: string) => { const w = clean(q).split(' '), n = clean(`${e.name} ${e.aka ?? ''}`); return w.filter(x => n.includes(x)).length }

const stretchy = ['stretch', 'mobility']
const muscle = (...m: string[]) => (e: Exercise) => ![...stretchy, 'cardio'].includes(e.pattern) && e.muscles.some(x => m.includes(x))
export const muscleGroups: [string, (e: Exercise) => boolean][] = [
  ['Chest', muscle('chest')], ['Back', muscle('back')], ['Shoulders', muscle('shoulders')], ['Biceps', muscle('biceps')], ['Triceps', muscle('triceps')],
  ['Front thighs', muscle('quads')], ['Back of thighs', muscle('hamstrings')], ['Glutes', muscle('glutes')], ['Inner thighs', muscle('adductors')], ['Calves', muscle('calves')], ['Core', muscle('core')],
]
export const allGroups: typeof muscleGroups = [...muscleGroups, ['Stretch', e => stretchy.includes(e.pattern)], ['Cardio', e => e.pattern === 'cardio']]
