// Phone-size walkthrough. Usage: node scripts/e2e.mjs <url> [screenshot folder]
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
const url = process.argv[2] ?? 'http://localhost:4173/', out = process.argv[3] ?? '/tmp/ngl-shots'
mkdirSync(out, { recursive: true })
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined }), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, acceptDownloads: true })
const p = await ctx.newPage(); p.setDefaultTimeout(8000)
const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/youtube|ytimg|ERR_|Failed to load/i.test(m.text()) && errs.push(m.text()))
let fails = 0
const ok = (n, c, x = '') => { if (!c) fails++; console.log(c ? 'ok  ' : 'FAIL', n, x) }
const shot = (n, full = true) => p.screenshot({ path: `${out}/${n}.png`, fullPage: full })
const wide = async n => { const w = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth); ok(`no sideways scroll: ${n}`, w <= 0, w > 0 ? `${w}px` : '') }
const go = async h => { await p.evaluate(x => { location.hash = x }, h); await p.waitForTimeout(350) }
const btn = n => p.getByRole('button', { name: n, ...(n === 'Edit' && {}) })
const see = async (n, t) => ok(n, await p.getByText(t).first().waitFor().then(() => true, () => false))
const step = async (n, f) => { try { await f() } catch (e) { ok(n, false, e.message.split('\n')[0]); await shot('fail-' + n.replace(/\W+/g, '-')) } }
const day = new Date().getDay()

await step('onboarding', async () => {
  await p.goto(url); await btn('Let’s go').waitFor(); await p.waitForTimeout(400); await shot('01-welcome'); await btn('Let’s go').click(); await shot('02-safety'); await btn('None of these apply').click()
  const names = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], g = p.getByRole('group', { name: 'Gym days' }), chip = g.getByRole('button', { name: names[day] })
  if (await chip.getAttribute('aria-pressed') === 'false') await chip.click()
  const n = await g.locator('[aria-pressed=true]').count(); if (n > 3) await g.locator('[aria-pressed=true]').filter({ hasNotText: names[day] }).first().click()
  await shot('03-setup'); await wide('setup'); await btn('Build my plan').click(); await see('Today opens', 'How’s the body')
})
await step('check-in', async () => {
  await shot('04-today'); await wide('today'); await btn(/How’s the body/).click(); await p.getByRole('button',{name:'Back',exact:true}).click(); await p.locator('input[type=range]').first().fill('3'); await shot('05-checkin', false); await btn('Save').click(); await see('ache 3 saved', /Back 3\/10/)
  await btn('Edit').click().catch(async () => p.getByText(/Back 3\/10/).click())
  await p.locator('input[type=range]').first().fill('5'); await btn('Save').click(); await see('ache 5 explains changes', 'What changed today, and why'); await shot('06-today-ache5')
  await p.getByText(/Back 5\/10/).click(); await p.locator('input[type=range]').first().fill('7'); await btn('Save').click(); await see('ache 7 is gentle only', 'Keep it gentle'); ok('no workout at 7', await btn('Start workout').count() === 0); await shot('07-today-ache7')
  await p.getByText(/Back 7\/10/).click(); await p.locator('input[type=range]').first().fill('2'); await btn('Save').click(); await btn('Start workout').waitFor()
})
await step('gym', async () => {
  await btn('Start workout').click(); await see('workout opens', 'Show me how'); await shot('08-gym'); await wide('gym')
  await btn(/Show me how/).first().click(); await p.locator('.video, iframe, .yt').first().waitFor(); await p.waitForTimeout(800); await shot('09-gym-demo', false); await btn(/Hide demo/).click()
  const w = p.getByLabel(/^Weight for set 1 of/).first(); await w.fill('20'); await w.blur(); await p.waitForTimeout(250)
  ok('weight fills later sets', await p.getByLabel(/^Weight for set 3 of/).first().inputValue() === '20')
  await p.getByRole('button', { name: /^Set 1 of .* done$/ }).first().click(); await p.getByRole('timer').waitFor(); ok('rest timer starts', true); await shot('10-gym-rest', false)
  await p.reload(); await p.getByRole('timer').waitFor(); ok('set and timer survive reload', await p.locator('.tick[aria-pressed=true]').count() === 1)
  await btn('Calc').first().click(); await see('calculator', 'Working weight'); await shot('11-calc', false); await btn('Add to workout').click(); await p.waitForTimeout(300); ok('warm-ups added', await p.getByLabel(/Set type: warmup/).count() >= 1)
  await btn(/^Options for/).first().click(); await p.getByPlaceholder('Seat height 4').fill('Seat 4'); await btn('Save note').click(); await see('note pinned', 'Seat 4')
  await btn(/^Options for/).nth(1).click(); await btn('Swap exercise').click(); await p.waitForTimeout(250); await shot('12-swap', false); await p.locator('.sheet .list button').first().click()
  for (const el of await p.locator('input.need').all()) if (await el.count()) { await el.fill('15').catch(() => {}); await el.blur().catch(() => {}); await p.waitForTimeout(60) }
  for (let i = 0; i < 40; i++) { const t = p.locator('.tick[aria-pressed=false]').first(); if (!await t.count()) break; const before = await p.locator('.tick[aria-pressed=true]').count(); await t.click(); await p.waitForTimeout(80); if (await p.locator('.tick[aria-pressed=true]').count() === before) { const n = p.locator('input.need').first(); if (await n.count()) { await n.fill('15'); await n.blur() } } }
  await btn('Finish').click(); await btn('Save workout').click(); await see('finish screen', 'What changes next time'); await shot('13-finish'); await btn('Done').click(); await see('Today shows done', 'Done. Nice work.'); await shot('14-today-done')
})
await step('run', async () => { await btn('Do something else').click(); await shot('15-other', false); await btn('Log one').click(); await p.getByLabel('Distance', { exact: true }).fill('4'); await shot('16-run', false); await btn('Save').click(); await p.waitForTimeout(300); ok('run sheet closes', await p.locator('.sheet').count() === 0) })
await step('lesson', async () => {
  await go('/learn'); await shot('17-learn'); await wide('learn'); await btn('Start, 3 min').click(); await p.waitForTimeout(300); await shot('18-lesson')
  for (let i = 0; i < 8; i++) { const t = btn('Test yourself'); if (await t.count()) { await t.click(); break } await btn('Next').click() }
  for (let i = 0; i < 8; i++) { await p.locator('.opt').first().click(); if (!i) await shot('19-question'); const f = btn('Finish'); if (await f.count()) { await f.click(); break } await btn('Next').click() }
  await see('lesson ends', /XP/); await shot('20-lesson-done')
})
await step('games', async () => {
  await go('/game/quiz'); for (let i = 0; i < 12; i++) { await p.locator('.opt').first().click(); const f = btn('Finish'); if (await f.count()) { await f.click(); break } await btn('Next').click() } await see('quiz ends', 'More to learn')
  await go('/game/myth'); await shot('21-myth'); for (let i = 0; i < 8; i++) { await btn('Fact').click(); if (i === 0) await shot('22-myth-answer'); const f = btn('Finish'); if (await f.count()) { await f.click(); break } await btn('Next').click() } await see('myth ends', 'More to learn')
  await go('/game/match'); await shot('23-match'); const L = p.locator('.tiles > .stack').nth(0).locator('button'), R = p.locator('.tiles > .stack').nth(1).locator('button')
  for (let i = 0; i < await L.count(); i++) for (let j = 0; j < await R.count(); j++) { if (await L.nth(i).isDisabled()) break; if (await R.nth(j).isDisabled()) continue; await L.nth(i).click(); await R.nth(j).click(); await p.waitForTimeout(40) }
  await btn('Finish').click(); await see('match ends', 'More to learn')
})
await step('flow', async () => {
  await go('/mobility'); await shot('24-mobility'); await btn('Start').click(); await p.waitForTimeout(8000); ok('clock waits while you watch the demo', await btn('I’m ready').count() === 1 && await p.locator('.clock').count() === 0); await shot('25-flow-ready', false); await btn('I’m ready').click(); await p.waitForTimeout(5600); await see('work phase starts', /^Go$/); await shot('26-flow-work', false); await wide('flow')
  await btn('Pause').click(); const t = await p.locator('.clock').innerText(); await p.waitForTimeout(1500); ok('pause holds', t === await p.locator('.clock').innerText()); await btn('Go on').click()
  await btn('End session').click(); await p.getByRole('dialog').getByRole('button', { name: 'End session' }).click(); await see('early stop is not counted', 'Stopped early.'); await btn('Done').click()
  for (const c of ['anchor', 'keystone', 'spark']) { await go('/circuit/' + c); ok(`circuit ${c} opens`, await btn('Start').count() === 1) } await shot('27-circuit')
  await go('/recovery/10'); ok('recovery opens', await btn('Start').count() === 1)
})
await step('plan', async () => {
  await go('/plan'); await shot('28-plan'); await wide('plan'); await btn('Edit').first().click(); await p.waitForTimeout(300); await shot('29-editor', false)
  const names = () => p.locator('.sheet .list strong').allInnerTexts(), a = await names(); await btn(/^Move /).first().focus(); await p.keyboard.press('ArrowDown'); const c = await names(); ok('reorder by keys', a[0] === c[1])
  const h0 = await btn(/^Move /).nth(0).boundingBox(), h2 = await btn(/^Move /).nth(2).boundingBox(); await p.mouse.move(h0.x + 10, h0.y + 10); await p.mouse.down(); await p.mouse.move(h2.x + 10, h2.y + 14, { steps: 8 }); await p.mouse.up(); ok('reorder by drag', (await names())[2] === c[0])
  await btn('Save changes').click(); await btn(/Undo the last plan change/).click(); await btn('Undo').last().click(); await p.waitForTimeout(300); await btn('Edit').first().click(); ok('undo restores order', (await names()).join() === a.join()); await btn('Close').click()
  await p.getByRole('button',{name:'Change',exact:true}).click(); await shot('30-focus', false); await btn('Close').click(); await btn(/Test yourself/).click(); await p.getByLabel('Distance in cm').fill('12'); await btn('Save results').click()
  await go('/library'); await p.waitForTimeout(900); await shot('31-library', false); await p.getByRole('searchbox').fill('seated row'); await see('search finds the seated row', 'Seated cable row'); await shot('31b-search', false); await go('/exercise/goblet-squat'); await p.waitForTimeout(600); await shot('32-exercise')
})
await step('review', async () => { await go('/review/week'); await shot('33-week'); await wide('week'); await p.locator('main > .btn').last().click(); await p.waitForTimeout(300); await go('/review/block'); await shot('34-block') })
await step('progress', async () => { await go('/progress'); await p.waitForTimeout(300); await shot('35-progress'); await wide('progress') })
await step('backup', async () => {
  await go('/settings'); await shot('36-settings'); await wide('settings'); const n = () => p.evaluate(async () => { const r = indexedDB.open('ngl'); const d = await new Promise(y => { r.onsuccess = () => y(r.result) }); const o = {}; for (const s of d.objectStoreNames) o[s] = await new Promise(y => { const q = d.transaction(s).objectStore(s).count(); q.onsuccess = () => y(q.result) }); d.close(); return JSON.stringify(o) }), before = await n()
  const text = p.waitForEvent('download', { timeout: 4000 }).catch(() => null); await p.evaluate(() => { navigator.canShare = () => false }); await btn('Save a backup file').click(); const d = await text; ok('backup downloads', !!d); const f = out + '/backup.json'; await d.saveAs(f)
  await btn('Erase everything').click(); await p.getByRole('dialog').getByRole('button', { name: 'Erase everything' }).click(); await btn('Let’s go').waitFor(); ok('erase returns to welcome', true)
  await p.locator('input[type=file]').setInputFiles(f); await see('restore opens Today', 'ngl'); await p.waitForTimeout(500); ok('restore keeps every record', before === await n(), before)
})
await step('dark', async () => { await go('/settings'); await p.getByRole('radio',{name:'Dark'}).click(); for (const [i, r] of ['/', '/plan', '/learn', '/progress', '/review/week'].entries()) { await go(r); await p.waitForTimeout(250); await shot(`4${i}-dark${r.replace(/\//g, '-')}`) } })
ok('no script errors', !errs.length, [...new Set(errs)].join(' | ')); console.log(fails ? `${fails} failed` : 'all passed'); await b.close(); process.exit(fails ? 1 : 0)
