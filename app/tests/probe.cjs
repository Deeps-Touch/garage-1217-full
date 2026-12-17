// Smoke test full studio: legacy Huajing features & new all-car gallery.
const { chromium } = require('playwright-core')
const fs = require('fs'); const path = require('path')
const OUT = path.resolve(__dirname, '..', '..', 'reports', 'shots'); fs.mkdirSync(OUT, { recursive: true })
const BASE = process.env.APP_URL || 'http://127.0.0.1:7340/'
const ARGS = ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required']
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ARGS })
  const ctx = await b.newContext({ viewport: { width: 1440, height: 980 } })
  const p = await ctx.newPage(); const errs = []
  p.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.log('ERR>', m.text().slice(0, 250)) } })
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR>', e.message.slice(0, 400)) })
  const prefix = process.env.SHOT_PREFIX || 'full'
  const shot = async n => { await p.screenshot({ path: path.join(OUT, prefix + '-' + n + '.png') }); console.log('shot', n) }
  await p.goto(BASE, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(13000)
  await shot('huajing-studio')
  console.log('huajing buttons', await p.locator('button').count(), 'busy', await p.locator('.loading').textContent().catch(() => ''))
  // try 18 livery items count (buttons inside .swatches)
  console.log('liveries', await p.locator('.swatches>button').count(), 'scenes', await p.locator('.scenes button').count())
  // switch livery to Azur
  const azur = p.locator('.swatches>button', { hasText: '群青回响' })
  if (await azur.count()) { await azur.first().click(); await p.waitForTimeout(2500); await shot('huajing-azur') }
  // open car controls
  await p.locator('.controls-button').click(); await p.waitForTimeout(550); await shot('huajing-carcontrols')
  console.log('controls text', (await p.locator('.controls').innerText().catch(() => '')).slice(0, 500).replace(/\n/g, ' | '))
  // try opening a door via known panel button if any
  const doorBtn = p.locator('.controls button', { hasText: /左前门|前左门/ }).first()
  if (await doorBtn.count()) { await doorBtn.click(); await p.waitForTimeout(1100); await shot('huajing-door-open'); console.log('door clicked') }
  // seats via controls buttons
  const seatBtn = p.locator('.controls button', { hasText: '进入座舱' }).first()
  if (await seatBtn.count()) { await seatBtn.click(); await p.waitForTimeout(2200); await shot('huajing-cabin') }
  console.log('controls after', (await p.locator('.controls').innerText().catch(() => '')).slice(0, 600).replace(/\n/g, ' | '))
  // navigate to gallery via switch button
  const sw = p.locator('.switch-garage')
  if (await sw.count()) { await sw.click(); await p.waitForTimeout(1000) } else { await p.goto(BASE + '#/cars', { waitUntil: 'domcontentloaded' }) }
  console.log('route', await p.evaluate(() => window.__studioRoute), 'hash', await p.evaluate(() => location.hash))
  // wait for aito-m9 full load
  let done = await p.waitForFunction(() => window.__fullState && window.__fullState().stats && window.__fullState().loading === null, null, { timeout: 240000 }).then(() => true).catch(() => false)
  console.log('gallery first load', done, JSON.stringify(await p.evaluate(() => window.__fullState?.())))
  await p.waitForTimeout(1400); await shot('gallery-aito-m9')
  console.log('errors', errs.length)
  fs.writeFileSync(path.join(OUT, prefix + '-errors.txt'), errs.join('\n') || 'NO ERRORS')
  await b.close()
})().catch(e => { console.error(e); process.exit(1) })
