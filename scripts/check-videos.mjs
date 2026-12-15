// Asks YouTube whether every demo video still exists and may be embedded.
import { readFileSync } from 'node:fs'
const src = readFileSync(new URL('../src/data/exercises.ts', import.meta.url), 'utf8')
const ids = [...new Set([...src.matchAll(/v\('([\w-]{11})'/g)].map(m => m[1]))]
let bad = 0
for (const id of ids) {
  const r = await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`).catch(e => ({ ok: false, status: e.message }))
  if (!r.ok) { bad++; console.log('BAD', id, r.status) }
}
console.log(`${ids.length} videos checked, ${bad} problems`); process.exit(bad ? 1 : 0)
