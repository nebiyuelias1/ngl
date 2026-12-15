import type { Day } from '../types'
const pad = (n: number) => String(n).padStart(2, '0')
export const toDay = (d: Date): Day => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
/* Arithmetic in UTC on the calendar date alone, so daylight saving never shifts a day. */
const ms = (d: Day) => { const [y, m, n] = d.split('-').map(Number); return Date.UTC(y, m - 1, n) }
export const addDays = (d: Day, n: number): Day => new Date(ms(d) + n * 864e5).toISOString().slice(0, 10)
export const diffDays = (a: Day, b: Day) => Math.round((ms(a) - ms(b)) / 864e5)
/** 0 = Sunday */
export const weekday = (d: Day) => new Date(ms(d)).getUTCDay()
export const weekStart = (d: Day): Day => addDays(d, -((weekday(d) + 6) % 7))
export const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
export const pretty = (d: Day) => new Date(ms(d)).toLocaleDateString(undefined, { timeZone: 'UTC', day: 'numeric', month: 'short' })
