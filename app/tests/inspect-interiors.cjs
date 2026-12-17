// Inspect actual mesh bounding boxes (normalized model frame) to calibrate cabin eye positions.
const { chromium } = require('playwright-core')
const fs = require('fs'); const path = require('path')
const OUT = path.resolve(__dirname, '..', '..', 'reports')
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] })
  const ctx = await b.newContext({ viewport: { width: 1280, height: 850 } }); const p = await ctx.newPage()
  const ids = (process.argv[2] || 'aito-m9').split(',')
  for (const id of ids) {
    await p.goto(`http://127.0.0.1:7340/?probe=${id}#/cars?car=${id}&scene=studio`, { waitUntil: 'domcontentloaded' })
    const ok = await p.waitForFunction((want) => window.__fullState && window.__fullState().stats && window.__fullState().loading === null && window.__fullState().carId === want && window.__full.getState?.().id === want, id, { timeout: 240000 }).then(() => true).catch(() => false)
    if (!ok) { console.log(id, 'load failed'); continue }
    await p.waitForTimeout(500)
    const rows = await p.evaluate(() => window.__full.getState ? window.__full.inspectInterior() : [])
    const state = await p.evaluate(() => window.__full.getState())
    console.log('\n===', id, JSON.stringify(state))
    fs.writeFileSync(path.join(OUT, `interior-${id}.json`), JSON.stringify(rows, null, 1))
    for (const r of rows.slice(0, 28)) console.log(r.name.slice(0, 48), '|', r.mats.slice(0, 36), '| center', r.center.join(','), '| extent', r.extent.join(','))
  }
  await b.close()
})().catch(e => { console.error(e); process.exit(1) })
