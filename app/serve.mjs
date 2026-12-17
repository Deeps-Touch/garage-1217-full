// GARAGE 1217 · Model Atlas — zero-dependency local preview.
// Byte-range static server + smart port handling (same behaviors as the main site).
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { spawn } from 'node:child_process'
const here = path.dirname(fileURLToPath(import.meta.url))
// A source checkout serves app/dist; the published repository has the same built site at its root.
const root = fs.existsSync(path.join(here, 'dist', 'index.html')) ? path.join(here, 'dist') : path.resolve(here, '..')
const APP_ID = 'garage-1217-full'
const preferred = Number(process.env.PORT || 7340)
const host = '127.0.0.1'
const wantsBrowser = !process.argv.includes('--no-open') && process.env.GARAGE_NO_BROWSER !== '1'
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff' }
if (!fs.existsSync(path.join(root, 'index.html'))) { console.error('\n找不到 app/dist/index.html，请先构建。\n'); process.exit(1) }
function openBrowser(url) {
  if (!wantsBrowser) return
  try { const c = spawn('cmd.exe', ['/c', 'start', '', url], { detached: true, stdio: 'ignore', windowsHide: true }); c.on('error', () => {}); c.unref() } catch {}
}
function makeServer() {
  return http.createServer((req, res) => {
    try {
      const u = decodeURIComponent(new URL(req.url, 'http://localhost').pathname)
      if (u === '/__atlas_health') { res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }); return res.end(JSON.stringify({ app: APP_ID, ok: true })) }
      if (u === '/__atlas_healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }); return res.end('ok') }
      const rel = u.replace(/^\/+/, '') || 'index.html'
      let p = path.resolve(root, rel)
      if (p !== root && !p.startsWith(root + path.sep)) { res.writeHead(403); return res.end('forbidden') }
      let st = fs.existsSync(p) ? fs.statSync(p) : null
      if (!st || st.isDirectory()) { if (st?.isDirectory() && fs.existsSync(path.join(p, 'index.html'))) p = path.join(p, 'index.html'); else if (!path.extname(rel)) p = path.join(root, 'index.html'); else { res.writeHead(404); return res.end('not found') } st = fs.statSync(p) }
      const ext = path.extname(p).toLowerCase()
      const headers = { 'Content-Type': types[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': ext === '.html' ? 'no-cache' : ext === '.glb' ? 'public, max-age=86400' : 'public, max-age=3600', 'Accept-Ranges': 'bytes' }
      const range = req.headers.range
      if (range && /^bytes=\d*-\d*$/.test(range)) {
        const [a, b] = range.replace('bytes=', '').split('-')
        const start = a === '' ? Math.max(0, st.size - Number(b)) : Number(a); const end = a === '' || b === '' ? st.size - 1 : Math.min(Number(b), st.size - 1)
        if (!Number.isFinite(start) || !Number.isFinite(end) || start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end() }
        res.writeHead(206, { ...headers, 'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1 })
        if (req.method === 'HEAD') return res.end(); return fs.createReadStream(p, { start, end }).pipe(res)
      }
      res.writeHead(200, headers); if (req.method === 'HEAD') return res.end(); fs.createReadStream(p).pipe(res)
    } catch (e) { res.writeHead(500); res.end(String(e)) }
  })
}
async function isOurs(port) {
  try { const c = new AbortController(); const t = setTimeout(() => c.abort(), 900); const r = await fetch(`http://${host}:${port}/__atlas_health`, { signal: c.signal }); clearTimeout(t); if (!r.ok) return false; const j = await r.json(); return j.app === APP_ID && j.ok === true } catch { return false }
}
async function main() {
  for (let i = 0; i < 20; i++) {
    const port = preferred + i
    if (await isOurs(port)) { const url = `http://${host}:${port}/`; console.log(`\nGARAGE 1217 完全版 已经在运行，无需重复启动。\n直接用 → ${url}\n`); openBrowser(url); return }
    const s = makeServer()
    const err = await new Promise((resolve) => { s.once('error', resolve); s.listen(port, host, () => resolve(null)) })
    if (err) { if (err.code === 'EADDRINUSE' || err.code === 'EACCES') { console.log(`端口 ${port} 被占用，尝试 ${port + 1} …`); await new Promise((r) => setTimeout(r, 160)); continue } console.error('启动失败', err.message || err); process.exit(1) }
    const url = `http://${host}:${port}/`
    console.log(`\n  GARAGE 1217 · 完全版 已启动\n  → ${url}\n  保持窗口打开，按 Ctrl+C 关闭。\n`)
    openBrowser(url); return
  }
  console.error('连续 20 个端口被占用，请关闭旧窗口或设置 PORT=xxxx。'); process.exit(1)
}
main()
