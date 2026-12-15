import { useEffect } from 'react'

let ctx: AudioContext | null = null
/** Call from a tap: browsers only allow sound after one. */
export function unlockSound() {
  try {
    const nav = navigator as Navigator & { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'transient' // mixes with your music and still plays in silent mode
    ctx ??= new AudioContext()
    void ctx.resume()
  } catch { /* no audio on this device */ }
}
export function beep(freq = 880, length = 0.14, on = true) {
  if (!on || !ctx) return
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime
  o.frequency.value = freq
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.35, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + length)
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + length + 0.02)
}
export const buzz = (p: number | number[]) => { navigator.vibrate?.(p) }

/** Keeps the screen on, and asks again after you come back to the app. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null, live = true
    const get = () => { if (document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(l => { if (live) lock = l; else void l.release() }).catch(() => {}) }
    get(); document.addEventListener('visibilitychange', get)
    return () => { live = false; document.removeEventListener('visibilitychange', get); void lock?.release() }
  }, [on])
}
