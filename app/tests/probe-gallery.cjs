// Probe the new full model gallery only (no legacy).
const { chromium } = require('playwright-core')
const fs = require('fs'); const path = require('path')
const OUT = path.resolve(__dirname, '..', '..', 'reports', 'shots'); fs.mkdirSync(OUT, { recursive: true })
const BASE = (process.env.APP_URL || 'http://127.0.0.1:7340/').replace(/\/?$/, '/')
const ARGS = ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--autoplay-policy=no-user-gesture-required']
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ARGS })
  const ctx = await b.newContext({ viewport: { width: 1440, height: 980 } }); const p = await ctx.newPage(); const errs = []
  p.on('console', m => { if (m.type() === 'error') { errs.push(m.text()); console.log('ERR>', m.text().slice(0, 220)) } })
  p.on('pageerror', e => { errs.push(e.message); console.log('PAGEERR>', e.message.slice(0, 400)) })
  p.on('response', r => { if (r.status() >= 400) console.log('HTTP', r.status(), r.url().split('/').slice(-2).join('/')) })
  const prefix = process.env.SHOT_PREFIX || 'fulltest'
  const shot = async n => { await p.screenshot({ path: path.join(OUT, prefix + '-' + n + '.png') }); console.log('shot', n) }
  const waitReady = async (ms = 240000) => p.waitForFunction(() => window.__fullState && window.__fullState().stats && window.__fullState().loading === null, null, { timeout: ms }).then(() => true).catch(() => false) // LIVE_READY
  await p.goto(BASE + '#/cars?car=aito-m9&scene=studio', { waitUntil: 'domcontentloaded' })
  console.log('route', await p.evaluate(() => window.__studioRoute), 'ready', await waitReady()); fs.writeFileSync(path.join(OUT,prefix+'-gallery-errors.txt'), errs.join('\\n')||'NO ERRORS')
  await p.waitForTimeout(2000); await shot('m9-studio')
  // scenes
  const scenes = ['neon', 'beach', 'dusk', 'midnight', 'fog', 'bund', 'studio']
  for (const s of scenes) {
    await p.locator('.scene-row .pill', { hasText: ({ studio: '白棚', beach: '海滩', dusk: '落日', bund: '外滩', neon: '霓虹', midnight: '月夜', fog: '雾夜' })[s] }).click()
    await p.waitForTimeout(s === 'studio' ? 2100 : 2800)
    await shot('m9-' + s)
  }
  // seat driver
  await p.locator('.stage-bottom button', { hasText: '进入车内' }).click(); await p.waitForTimeout(900); await shot('m9-seat-driver')
  console.log('after seat', JSON.stringify((await p.evaluate(() => window.__fullState().api))))
  // drag look around
  const box = await p.locator('.static-root canvas').boundingBox(); if (box) { await p.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.48); await p.mouse.down(); await p.mouse.move(box.x + box.width * 0.38, box.y + box.height * 0.5, { steps: 10 }); await p.mouse.up(); await p.waitForTimeout(500) }
  console.log('after look', JSON.stringify((await p.evaluate(() => window.__fullState().api))))
  await shot('m9-seat-look')
  // other seats
  for (const name of ['副驾驶', '后排右侧', '后排左侧']) { const btn = p.locator('.pill-row button', { hasText: name }); if (await btn.count()) { await btn.click(); await p.waitForTimeout(650); await shot('m9-seat-' + name) } }
  // back outside -> other car via rail
  await p.locator('.stage-bottom button', { hasText: '进入车内' }).click(); await p.waitForTimeout(500)
  await p.locator('.car-row', { hasText: '小米 YU7' }).click()
  console.log('switched yu7', await waitReady()); await p.waitForTimeout(1600); await shot('yu7-front')
  console.log('state', JSON.stringify(await p.evaluate(() => window.__fullState().api)))
  console.log('errors', errs.length, errs.slice(0, 5))
  await b.close()
})().catch(e => { console.error(e); process.exit(1) })
