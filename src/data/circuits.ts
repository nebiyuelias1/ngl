export interface Circuit { id: string; name: string; type: 'Strength' | 'Cardio' | 'Hybrid' | 'Recovery'; about: string; gym: boolean; work: number; rest: number; rounds: number; stations: string[] }
export const circuits: Circuit[] = [
  { id: 'anchor', name: 'Anchor', type: 'Strength', about: 'Steady full-body strength with light weights.', gym: true, work: 40, rest: 20, rounds: 3, stations: ['goblet-squat', 'chest-supported-row', 'glute-bridge', 'incline-push-up', 'pallof-press'] },
  { id: 'keystone', name: 'Keystone', type: 'Strength', about: 'A trunk-first finisher of about 9 minutes.', gym: true, work: 30, rest: 15, rounds: 3, stations: ['dead-bug', 'farmer-carry', 'plank', 'glute-bridge'] },
  { id: 'tide', name: 'Tide', type: 'Cardio', about: 'Low-impact cardio with longer efforts.', gym: true, work: 60, rest: 30, rounds: 4, stations: ['rowing-machine', 'march-in-place', 'step-up'] },
  { id: 'spark', name: 'Spark', type: 'Cardio', about: 'Short efforts, no equipment.', gym: false, work: 30, rest: 20, rounds: 4, stations: ['march-in-place', 'bodyweight-squat', 'mountain-climber'] },
  { id: 'crossroads', name: 'Crossroads', type: 'Hybrid', about: 'Half lifting, half cardio.', gym: true, work: 40, rest: 20, rounds: 4, stations: ['rowing-machine', 'box-squat', 'push-up', 'kb-swing', 'bird-dog'] },
  { id: 'doorstep', name: 'Doorstep', type: 'Hybrid', about: 'No gym today? All of this fits in a living room.', gym: false, work: 40, rest: 20, rounds: 4, stations: ['bodyweight-squat', 'incline-push-up', 'glute-bridge', 'march-in-place', 'side-plank-knees'] },
  { id: 'unwind', name: 'Unwind', type: 'Recovery', about: 'Easy movement for sore days.', gym: false, work: 50, rest: 10, rounds: 2, stations: ['cat-cow', 'open-book', 'adductor-rockback', 'childs-pose', 'glute-bridge'] },
  { id: 'runners-reset', name: "Runner's Reset", type: 'Recovery', about: 'Hips, calves and ankles after running.', gym: false, work: 50, rest: 10, rounds: 2, stations: ['calf-stretch', 'ankle-mobility', 'hip-flexor-stretch', 'quad-stretch', 'figure-4-stretch'] },
]
