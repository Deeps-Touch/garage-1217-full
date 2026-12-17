// Probe any deployment candidate: renders UI, clicks modes, records console and exposes debug contract.
const { chromium } = require('playwright-core')
const fs = require('fs'); const path = require('path')
const OUT = path.resolve(__dirname, '..', '..', 'reports', 'shots'); fs.mkdirSync(OUT, { recursive: true })
const BASE = process.env.APP_URL || 'http://127.0.0.1:7340/'
;(async () => {
  const b = await chromium.launch({ executablePath: process.env.ATLAS_CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true, args: ['--use-angle=d3d11', '--enable-webgl', '--ignore-gpu-blocklist', '--disable-background-timer-throttling', '--disable-renderer-backgrounding'] })
  const ctx = await b.newContext({ viewport: { width: 1440, height: 980 } })
  const p = await ctx.newPage()
  p.on('console', m => { if (m.type() === 'error') console.log('ERR', m.text().slice(0, 240)) })
  p.on('pageerror', e => console.log('PAGEERR', e.message.slice(0, 300)))
  await p.goto(BASE, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await p.waitForTimeout(12000)
  await p.screenshot({ path: path.join(OUT, process.env.OUTNAME || 'studio-baseline.png') })
  console.log('title', await p.title(), 'buttons', await p.locator('button').count())
  console.log('busy', await p.locator('.loading').textContent().catch(() => ''))
  console.log('text', (await p.locator('body').innerText()).slice(0, 400).replace(/\n/g, ' | '))
  await b.close()
})().catch(e => { console.error(e); process.exit(1) })
