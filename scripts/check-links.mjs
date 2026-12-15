// Opens every research link. Some journals block scripts (403); those need a look in a browser.
import { createServer } from 'vite'
const vite = await createServer({ server: { middlewareMode: true }, appType: 'custom', logLevel: 'silent' })
const { evidence } = await vite.ssrLoadModule('/src/data/evidence.ts'); await vite.close()
const urls = [...new Set(Object.values(evidence).map(e => e.url))]
let bad = 0, blocked = 0
for (const u of urls) {
  const r = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0' }, signal: AbortSignal.timeout(20000) }).catch(e => ({ ok: false, status: e.message }))
  if (r.status === 403 || r.status === 429) { blocked++; console.log('blocked', r.status, u) } else if (!r.ok) { bad++; console.log('BAD', r.status, u) }
  await new Promise(y => setTimeout(y, 350))
}
console.log(`${urls.length} links checked, ${bad} broken, ${blocked} blocked`); process.exit(bad ? 1 : 0)
