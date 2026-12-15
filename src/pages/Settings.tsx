import { useState } from 'react'
import { db, exportData, importData, savePlan, wipe } from '../db'
import { routinesFor } from '../data/programs'
import { evidence } from '../data/evidence'
import { diffDays, pretty } from '../engine/dates'
import type { Settings } from '../types'
import { Seg, Sheet, Source, Top, useAppState } from '../ui/common'
import { DayPicker } from './Onboarding'

export function SettingsPage() {
  const { settings: s, plan, h } = useAppState(), [gym, setGym] = useState(plan.gymDays), [run, setRun] = useState(plan.runDays), [msg, setMsg] = useState(''), [ask, setAsk] = useState<'wipe' | File | null>(null), [src, setSrc] = useState(false)
  const put = (p: Partial<Settings>) => db.settings.update('me', p), changed = JSON.stringify([gym, run]) !== JSON.stringify([plan.gymDays, plan.runDays]), type = (n: number) => n <= 2, reset = type(gym.length) !== type(plan.gymDays.length)
  const backup = async () => { const text = await exportData(), name = `ngl-backup-${h.today}.json`, file = new File([text], name, { type: 'application/json' })
    try { if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) await navigator.share({ files: [file] }); else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) } await put({ lastBackup: h.today }); setMsg('Backup saved.') } catch (e) { if ((e as Error).name !== 'AbortError') setMsg('The backup did not save. Try again.') } }
  const late = diffDays(h.today, s.lastBackup ?? s.started) >= 30
  return <main className="app full stack"><Top title="Settings" to="/" />{msg && <p className="card" role="status">{msg}</p>}
    <section className="card"><h3>Your week</h3><span className="small muted">Gym days</span><DayPicker label="Gym days" value={gym} onChange={setGym} /><span className="small muted">Running days</span><DayPicker label="Running days" value={run} onChange={setRun} />{reset && gym.length > 0 && <p className="small muted">This switches you to the {gym.length <= 2 ? '2-day full-body' : '3-session'} program and replaces edits to your gym sessions. You can undo it from Plan.</p>}{changed && <button className="btn" disabled={!gym.length} onClick={async () => { await savePlan({ ...plan, gymDays: gym, runDays: run, ...(reset ? { routines: routinesFor(gym.length) } : {}) }, ['Training days changed']); setMsg('Training days saved.') }}>Save days</button>}</section>
    <section className="card"><h3>Units and look</h3><Seg label="Weight unit" value={s.weight} onChange={weight => put({ weight })} options={[['kg', 'kg'], ['lb', 'lb']]} /><Seg label="Distance unit" value={s.distance} onChange={distance => put({ distance })} options={[['km', 'km'], ['mi', 'miles']]} /><Seg label="Theme" value={s.theme} onChange={theme => put({ theme })} options={[['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']]} /><Seg label="Sounds" value={s.sound ? 'on' : 'off'} onChange={v => put({ sound: v === 'on' })} options={[['on', 'Sounds on'], ['off', 'Sounds off']]} /></section>
    <section className={`card ${late ? 'care' : ''}`}><h3>Backup</h3><p className="small">Everything lives on this device only. Clearing browser data erases it. {s.lastBackup ? `Last backup: ${pretty(s.lastBackup)}.` : 'No backup yet.'}{late ? ' It’s time for a new one.' : ''}</p><button className="btn" onClick={backup}>Save a backup file</button><label className="btn quiet">Restore from a file<input type="file" className="sr" accept="application/json,.json" onChange={e => { const f = e.target.files?.[0]; if (f) setAsk(f); e.target.value = '' }} /></label></section>
    <section className="card"><h3>Put it on your home screen</h3><p className="small">iPhone: open in Safari, tap Share, then Add to Home Screen. Android: open the browser menu and tap Install app.</p></section>
    <section className="card"><h3>About the advice</h3><p className="small">General training advice, not medical care. Ache cut-offs and the rules for changing your plan are coaching conventions. Claims about what works link to their source.</p><button className="btn quiet" onClick={() => setSrc(true)}>All {Object.keys(evidence).length} sources</button></section>
    <button className="btn danger wide" onClick={() => setAsk('wipe')}>Erase everything</button>
    {src && <Sheet title="Sources" onClose={() => setSrc(false)}><div className="card">{Object.keys(evidence).map(e => <Source key={e} id={e} />)}</div></Sheet>}
    {ask === 'wipe' && <Sheet title="Erase everything?" onClose={() => setAsk(null)}><p>This deletes all training, lessons and settings from this device. It cannot be undone without a backup file.</p><button className="btn danger wide" onClick={async () => { await wipe(); location.hash = '/' }}>Erase everything</button><button className="btn quiet wide" onClick={() => setAsk(null)}>Keep my data</button></Sheet>}
    {ask instanceof File && <Sheet title="Replace current data?" onClose={() => setAsk(null)}><p>Restoring “{ask.name}” replaces everything on this device.</p><button className="btn wide" onClick={async () => { try { await importData(await ask.text()); setMsg('Backup restored.') } catch (e) { setMsg((e as Error).message) } setAsk(null) }}>Restore</button><button className="btn quiet wide" onClick={() => setAsk(null)}>Cancel</button></Sheet>}
  </main>
}
