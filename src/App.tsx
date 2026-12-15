import { useEffect, useLayoutEffect, useState } from 'react'
import { useApp } from './db'
import { toDay } from './engine/dates'
import { AppCtx, Icon } from './ui/common'
import { CircuitFlow, MobilityFlow, RecoveryFlow } from './pages/Flow'
import { Gym } from './pages/Gym'
import { Learn, LessonPage } from './pages/Learn'
import { GamePage } from './pages/Games'
import { ExercisePage, Library } from './pages/Library'
import { Onboarding } from './pages/Onboarding'
import { PlanPage } from './pages/Plan'
import { Progress } from './pages/Progress'
import { Review } from './pages/Review'
import { SettingsPage } from './pages/Settings'
import { Today } from './pages/Today'
import type { Tone } from './ui/Art'

const useRoute = () => {
  const read = () => location.hash.replace(/^#/, '') || '/'
  const [r, set] = useState(read)
  useEffect(() => { const f = () => set(read()); addEventListener('hashchange', f); return () => removeEventListener('hashchange', f) }, [])
  return r
}
/** Rolls over at midnight and when you come back to the app. */
const useToday = () => {
  const [d, set] = useState(() => toDay(new Date()))
  useEffect(() => { const f = () => set(toDay(new Date())); const t = setInterval(f, 20000); document.addEventListener('visibilitychange', f); return () => { clearInterval(t); document.removeEventListener('visibilitychange', f) } }, [])
  return d
}
const tabs: [string, string, string, Tone][] = [['/', 'today', 'Today', 'gym'], ['/plan', 'plan', 'Plan', 'run'], ['/learn', 'learn', 'Learn', 'learn'], ['/progress', 'progress', 'Progress', 'move']]

export function App() {
  const route = useRoute(), today = useToday(), state = useApp(today)
  const theme = state?.settings.theme ?? 'auto'
  useEffect(() => {
    const m = matchMedia('(prefers-color-scheme: dark)')
    const f = () => { document.documentElement.dataset.theme = theme === 'auto' ? (m.matches ? 'dark' : 'light') : theme }
    f(); m.addEventListener('change', f); return () => m.removeEventListener('change', f)
  }, [theme])
  useLayoutEffect(() => { scrollTo(0, 0) }, [route])
  if (state === undefined) return null
  if (state === null) return <Onboarding />

  const [, a = '', b = ''] = route.split('/')
  const page =
    a === 'gym' ? <Gym /> : a === 'mobility' ? <MobilityFlow /> : a === 'recovery' ? <RecoveryFlow minutes={b === '30' ? 30 : b === '20' ? 20 : 10} /> : a === 'circuit' ? <CircuitFlow key={b} id={b} />
      : a === 'exercise' ? <ExercisePage key={b} id={b} /> : a === 'library' ? <Library /> : a === 'lesson' ? <LessonPage key={b} id={b} /> : a === 'game' ? <GamePage key={b} game={b} />
        : a === 'review' ? <Review kind={b === 'block' ? 'block' : 'week'} /> : a === 'settings' ? <SettingsPage /> : null
  const tab = tabs.find(t => t[0] === `/${a}`)
  return <AppCtx.Provider value={state}>
    {page ?? <>{a === 'plan' ? <PlanPage /> : a === 'learn' ? <Learn /> : a === 'progress' ? <Progress /> : <Today />}
      <nav className="tabs" aria-label="Main"><div>{tabs.map(([to, icon, name, tone]) => { const on = to === (tab?.[0] ?? '/'); return <a key={to} href={`#${to}`} className={`t-${tone}`} aria-current={on ? 'page' : undefined}><span><Icon n={icon} /></span>{name}</a> })}</div></nav></>}
  </AppCtx.Provider>
}
