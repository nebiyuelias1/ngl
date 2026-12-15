export type Tone = 'gym' | 'run' | 'move' | 'learn' | 'rest'
const C = (r: number) => <circle key={r} cx="100" cy="100" r={r} />
/** One simple drawing per kind of day: a weight plate, a running track, an opening fan, a speech bubble, a moon. */
export function Art({ t }: { t: Tone }) {
  return <svg className="art" viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="11" strokeLinecap="round" aria-hidden>
    {t === 'gym' && <>{[94, 66, 18].map(C)}{[0, 120, 240].map(a => <path key={a} d="M100 48v-8" transform={`rotate(${a} 100 100)`} />)}</>}
    {t === 'run' && [0, 22, 44].map(o => <rect key={o} x={6 + o} y={34 + o} width={240 - o * 2} height={136 - o * 2} rx={68 - o} />)}
    {t === 'move' && [92, 70, 48, 26].map((r, i) => <path key={r} d={`M${100 - r} 120a${r} ${r} 0 0 1 ${r * 2} 0`} transform={`rotate(${i * -24} 100 120)`} />)}
    {t === 'learn' && <><path d="M40 40h130v90h-70l-34 32v-32H40z" strokeLinejoin="round" /><path d="M72 74h66M72 100h40" /></>}
    {t === 'rest' && <path d="M140 130a68 68 0 1 1-56-100 56 56 0 0 0 56 100z" strokeLinejoin="round" />}
  </svg>
}
