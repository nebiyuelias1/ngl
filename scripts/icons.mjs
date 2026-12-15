// Draws the app icons from the self-hosted display font.
import { chromium } from 'playwright'
import { readFileSync, readdirSync } from 'node:fs'
const dir = 'node_modules/@fontsource-variable/bricolage-grotesque/files/'
const font = readFileSync(dir + readdirSync(dir).find(f => /latin-wght-normal\.woff2$/.test(f) && !/ext/.test(f))).toString('base64')
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined })
for (const [name, s] of [['icon-512', 512], ['icon-192', 192], ['apple-touch-icon', 180]]) {
  const p = await b.newPage({ viewport: { width: s, height: s } })
  await p.setContent(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font});font-weight:200 800}body{margin:0;background:#2b3ff2;height:100vh;display:grid;place-items:center;overflow:hidden}p{margin:0;font:800 ${s * 0.4}px/1 B;color:#fff;letter-spacing:-.06em;transform:translateY(-8%)}b{color:#ff7d42}</style><p>ngl<b>.</b></p>`)
  await p.evaluate(() => document.fonts.ready)
  await p.screenshot({ path: `public/${name}.png` })
}
await b.close()
