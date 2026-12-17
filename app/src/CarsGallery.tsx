import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { asset } from './config/assets'
import { scenes } from './config/scenes'
import { studioCars, studioCarById, createStaticViewer, type StaticViewerApi, type StaticStats, type StudioCar, type SeatView, type SceneId } from './scene-studio'
import './style-full.css'

const ORDER = ['studio', 'beach', 'dusk', 'bund', 'neon', 'midnight', 'fog'] as const
const VIEWS = [{ id: 'front', name: '前斜' }, { id: 'side', name: '正侧' }, { id: 'rear', name: '后斜' }, { id: 'top', name: '俯视' }] as const
type Tab = 'car' | 'original' | 'about'

function readParams() {
  const q = new URLSearchParams(location.hash.split('?')[1] || location.search)
  const car = q.get('car')
  const scene = q.get('scene') as SceneId | null
  const seat = q.get('seat') || ''
  const view = q.get('view') || 'front'
  return { car: car && studioCars.some(c => c.id === car) && car !== 'huajing' ? car : 'aito-m9', scene: scene && ORDER.includes(scene as SceneId) ? scene as SceneId : 'studio' as SceneId, seat, view: ['front','side','rear','top'].includes(view) ? view as 'front'|'side'|'rear'|'top' : 'front' as const }
}

function writeParams(car: string, scene: string, seat: string, view?: string) {
  const q = new URLSearchParams()
  q.set('car', car); q.set('scene', scene); if (seat) q.set('seat', seat); if (view) q.set('view', view)
  history.replaceState(null, '', '#/cars?' + q.toString())
}

export default function CarsGallery() {
  const init = useMemo(readParams, [])
  const [carId, setCarId] = useState(init.car)
  const car = studioCarById(carId)
  const [sceneId, setScene] = useState<SceneId>(init.scene)
  const [seatId, setSeatId] = useState(init.seat)
  const [viewId, setViewId] = useState<'front' | 'side' | 'rear' | 'top'>(init.view)
  const [loading, setLoading] = useState<number | null>(null)
  const [stats, setStats] = useState<StaticStats | null>(null)
  const [error, setError] = useState('')
  const [note, setNote] = useState('')
  const [rotate, setRotate] = useState(false)
  const [tab, setTab] = useState<Tab>('car')
  const [toast, setToast] = useState('')
  const [busyScene, setBusyScene] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const api = useRef<StaticViewerApi | null>(null)
  const loadToken = useRef(0)
  const seat = car.seats.find(s => s.id === seatId) || null
  const [zoomLabel, setZoomLabel] = useState('')
  const toastTimer = useRef<number | undefined>(undefined)
  const flash = (m: string) => { setToast(m); window.clearTimeout(toastTimer.current); toastTimer.current = window.setTimeout(() => setToast(''), 2800) }
  const dark = sceneId !== 'studio' || !!seat

  // create the static renderer once
  useEffect(() => {
    if (!host.current) return
    let v: StaticViewerApi
    try { v = createStaticViewer(host.current, { onNote: (s) => setNote(s) }) } catch (e) { setError(String((e as Error).message || e)); return }
    api.current = v
    ;(window as unknown as { __full?: StaticViewerApi & { __kind?: string } }).__full = v
    return () => { api.current = null; v.dispose() }
  }, [])

  const load = useCallback(async (id: string, sceneAtLoad?: SceneId) => {
    const v = api.current; if (!v) return
    const c = studioCarById(id); if (c.id === 'huajing') return
    const token = ++loadToken.current
    const wantedSeat = carId === c.id ? init.seat : ''
    setError(''); setLoading(0); setStats(null); setSeatId(''); setRotate(false); setViewId('front')
    // base URL for loading poster (already asset() wrapped)
    try {
      if (sceneAtLoad && sceneAtLoad !== sceneId) { setScene(sceneAtLoad); await v.setScene(sceneAtLoad, false) }
      const s = await v.loadCar(c, (p) => { if (token === loadToken.current) setLoading(p) })
      if (token !== loadToken.current) return
      // `/hdr/` etc loaded in parallel; wait until scene preset is ready if scene was set at init
      setStats(s); setLoading(null); setRotate(true); v.rotate(true); (window as unknown as { __fullReady?: string }).__fullReady = c.id
      // If a shared link requested a seat or angle, enter it once the car is ready.
      const wantedView = readParams().view; if (wantedView && wantedView !== 'front' && !wantedSeat) { setViewId(wantedView); v.setView(wantedView) }
      if (wantedSeat && c.id === carId) { const sv = c.seats.find(x => x.id === wantedSeat); if (sv) { setSeatId(sv.id); v.rotate(false); v.seat(sv) } }
    } catch (e) {
      if (token !== loadToken.current) return
      setLoading(null); setError(String((e as Error).message || e)); console.error(e)
    }
  }, [sceneId])

  // first load + react to car changes
  useEffect(() => {
    // let init scene reflect the starting car; setSceneFor is awaited inside load
    void load(carId, sceneId)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carId])

  // expose debug/test state + methods
  useEffect(() => {
    const w = window as unknown as { __fullState?: () => unknown; __fullSetScene?: (id: string) => Promise<void>; __fullSetSeat?: (id: string) => void; __fullSetView?: (id: string) => void; __fullRotate?: (b: boolean) => void; __fullSave?: () => void }
    w.__fullState = () => ({ ...api.current ? { api: (api.current as unknown as { getState?: () => Record<string, unknown> }).getState?.() } : {}, carId, sceneId, seatId, viewId, loading, stats, note })
    w.__fullSetScene = async (id: string) => { await chooseScene(id as SceneId) }
    w.__fullSetSeat = (id: string) => chooseSeat(id)
    w.__fullSetView = (id: string) => chooseView(id as 'front' | 'side' | 'rear' | 'top')
    w.__fullRotate = (b: boolean) => { setRotate(b); api.current?.rotate(b) }
    w.__fullSave = () => api.current?.save()
    return () => { delete w.__fullState; delete w.__fullSetScene; delete w.__fullSetSeat; delete w.__fullSetView; delete w.__fullRotate; delete w.__fullSave }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carId, sceneId, seatId, viewId, loading, stats, note])

  const selectCar = (id: string) => {
    if (id === carId) return
    if (id === 'huajing') { location.hash = '#/huajing'; return }
    setTab('car'); setCarId(id); const init = { scene: sceneId, seat: '' }; setLoading(0); writeParams(id, sceneId, ''); void init
  }

  // sync hash on route change from URL (e.g. address bar / back-forward)
  useEffect(() => {
    const f = () => {
      if (!location.hash.startsWith('#/cars')) return
      const p = readParams(); if (p.car !== carId) setCarId(p.car)
      if (p.scene !== sceneId) { setScene(p.scene); api.current?.setScene(p.scene, false) }
      const s = p.seat || ''; if (s !== seatId) { setSeatId(s); const sv = studioCarById(p.car).seats.find(x => x.id === s) || null; api.current?.seat(sv) }
    }
    window.addEventListener('hashchange', f); return () => window.removeEventListener('hashchange', f)
  }, [carId, sceneId, seatId])

  const chooseScene = async (id: SceneId) => {
    if (busyScene) return
    setScene(id); setRotate(false); writeParams(carId, id, seatId)
    const cabin = !!seat
    setBusyScene(true)
    try { const v = api.current; if (v) { await v.setScene(id, cabin); if (!cabin) v.seat(null); else if (seat) v.seat(seat); } } catch { flash('场景切换遇到网络问题，请重试') }
    window.setTimeout(() => setBusyScene(false), 250)
  }
  const chooseView = (v: 'front' | 'side' | 'rear' | 'top') => {
    setViewId(v); setSeatId(''); setRotate(false); api.current?.seat(null); api.current?.setView(v); writeParams(carId, sceneId, '', v)
  }
  const chooseSeat = (id: string) => {
    const s = id ? car.seats.find(x => x.id === id) || null : null
    setSeatId(s?.id || ''); setRotate(false); api.current?.rotate(false); api.current?.seat(s)
    if (s && note) setNote('')
    writeParams(carId, sceneId, s?.id || '')
  }
  const toggleRotate = () => { if (seat) return; setRotate(v => { const n = !v; api.current?.rotate(n); return n }) }
  const backOutside = () => chooseView('front')

  // keyboard: arrows cycle cars on the collection page, S cycles scene, 1-4 views, I in-car toggle
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.metaKey || e.ctrlKey || e.altKey) return
      const i = studioCars.findIndex(c => c.id === carId)
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); selectCar(studioCars[(i + 1) % studioCars.length].id) }
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); selectCar(studioCars[(i - 1 + studioCars.length) % studioCars.length].id) }
      else if (e.key.toLowerCase() === 's') { e.preventDefault(); const at = ORDER.indexOf(sceneId); void chooseScene(ORDER[(at + 1) % ORDER.length]) }
      else if (e.key.toLowerCase() === 'a') { e.preventDefault(); toggleRotate() }
      else if (e.key.toLowerCase() === 'i') { e.preventDefault(); if (seat) backOutside(); else if (car.seats[0]) chooseSeat(car.seats[0].id) }
      else if (e.key === 'Escape' && seat) backOutside()
      else if (e.key >= '1' && e.key <= '4' && !seat) chooseView(VIEWS[Number(e.key) - 1].id as 'front' | 'side' | 'rear' | 'top')
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [carId, sceneId, seatId, rotate, note])

  const currentScene = scenes.find(s => s.id === sceneId) || scenes[0]
  const seatLabel = seat?.name || ''

  return (
    <div className="studio-shell">
      <header className="studio-top">
        <a className="brand-line" href="#/huajing"><span className="mark">1217</span><span><b>GARAGE 1217 · 完整版</b><small>FULL MODEL STUDIO</small></span></a>
        <nav>
          <a href="#/huajing">华境 S · 完整功能</a><a className="on" href="#/cars">全部 12 辆</a>
          <a href="https://deeps-touch.github.io/garage-1217-atlas/">轻量图鉴 ↗</a><a href="https://deeps-touch.github.io/garage-1217/">主站 · 车库赛道 ↗</a>
        </nav>
        <span className="grow" /><span className="tag">不减面 · 原尺寸 GLB</span><a href="https://deeps-touch.github.io/1217-pages/" style={{ fontSize: 11, textDecoration: 'none', color: '#4c5055', border: '1px solid #1b1d2024', padding: '5px 10px', borderRadius: 15 }}>全部作品导航 ↗</a>
      </header>

      <section className="studio-lead">
        <div><div className="eyebrow">FULL COLLECTION　/　12 ORIGINAL MODELS</div><h1>十二辆车，全部保留完整面数。</h1><p>除了华境 S 的完整涂装研究室，另外 11 辆下载车也在这里：用原始全尺寸 GLB 实时查看，可切换七种棚景与所处环境，并坐进原模型座舱里换座位。它们没有涂装切换、没有驾驶或开合车门——那些是华境 S 专属。</p></div>
        <div className="facts"><div><b>12</b><small>完整车型</small></div><div><b>7</b><small>场景预设</small></div><div><b>0</b><small>减面处理</small></div></div>
      </section>

      <div className="studio-body">
        <div className="stage-col">
          <div className={'full-stage' + (dark ? ' dark' : '')} data-scene={sceneId}>
            <div className="stage-caption"><div className="eyebrow">MODEL VIEW · {car.en}</div><h2>{seat ? `${car.name} · ${seatLabel}` : car.name}</h2><p>{seat ? '座舱内视角 · 拖动环顾，滚轮拉近' : `${currentScene.name} · 拖动绕车，滚轮缩放`}</p></div>
            <div className="stage-tools">
              <button onClick={toggleRotate} className={rotate ? 'on' : ''} disabled={!!seat} title="A 键">{rotate ? '◉ 自动环绕' : '自动环绕'}</button>
              <button onClick={() => api.current?.save()} disabled={!stats || !!error} title="保存当前画面为 PNG">保存截图 ↓</button>
              <button onClick={() => { if (seat) backOutside(); else api.current?.setView('front'); setViewId('front'); setRotate(true); api.current?.rotate(true); chooseScene('studio'); setSeatId(''); api.current?.seat(null) }}>复位</button>
            </div>
            <div className="static-root" ref={host} />
            {loading !== null && (
              <div className="full-loading">
                <img src={asset(car.poster)} alt={car.name + ' 预览'} />
                <div className="msg"><b>正在调出 {car.name} · 原始完整版</b><small>{typeof loading === 'number' && loading > 0 ? `已载入 ${loading}%` : '准备中…'} · GLB {car.bytes}，不减面</small><div className="bar"><i style={{ width: `${loading || 0}%` }} /></div></div>
              </div>
            )}
            {error && (<div className="full-error"><img src={asset(car.poster)} alt="" /><b>完整模型没有成功启动</b><p>{error}</p><button onClick={() => { setError(''); void load(carId, sceneId) }}>重新载入</button></div>)}
            <div className="stage-bottom">
              {VIEWS.map(v => <button key={v.id} className={!seat && viewId === v.id ? 'on' : ''} onClick={() => chooseView(v.id)}>{v.name}</button>)}
              {car.seats.length > 0 && <><span style={{ width: 1, height: 13, background: '#1b1d2030', margin: '0 5px' }} /><button className={seat ? 'on' : ''} onClick={() => seat ? backOutside() : chooseSeat(car.seats[0].id)}>进入车内</button></>}
            </div>
            <div className="stage-hintbar">{seat ? '拖动环顾 · 滚轮缩放 · Esc 回到车外' : '拖动旋转 · 滚轮缩放 · A 自动环绕 · S 换场景'}</div>
            {note && <div style={{ position: 'absolute', left: 18, top: 88, zIndex: 6, background: '#f8f5ef', border: '1px solid #1b1d2024', padding: '5px 11px', borderRadius: 6, fontSize: 10 }}>{note}</div>}
          </div>
          <div className="meta-strip">
            <div><small>三角面 · 源模型原始</small><b className="num">{car.tris.toLocaleString('en-US')}</b></div>
            <div><small>源 GLB 体积</small><b className="num">{car.bytes}</b></div>
            <div><small>车漆 / 原涂装</small><b>{car.paint}</b></div>
            <div><small>实测 WebGL</small><b>{stats ? `${stats.tris.toLocaleString('en-US')} 面 · ${stats.materials} 材质` : '等待模型加载'}</b></div>
          </div>

          <div className="tabs-row">
            <button className={tab === 'car' ? 'on' : ''} onClick={() => setTab('car')}>这辆车</button>
            <button className={tab === 'original' ? 'on' : ''} onClick={() => setTab('original')}>原厂成品图</button>
            <button className={tab === 'about' ? 'on' : ''} onClick={() => setTab('about')}>完整版说明</button>
          </div>

          {tab === 'car' && (
            <div className="note-panel">
              <h3>场景 <small>全车通用 · 中文环境预设 · 也可在画面中拖动</small></h3>
              <div className="scene-row">{ORDER.map(id => { const s = scenes.find(x => x.id === id)!; return <button key={id} className={'pill' + (id === sceneId ? ' on' : '')} onClick={() => void chooseScene(id)}>{s.name}</button> })}</div>
              <p style={{ marginTop: 9 }}>白棚、海滩、落日、外滩、霓虹、月夜、雾夜与原项目相同：同一套 HDR、灯光方向和环境强度应用到每辆完整车模。{busyScene ? ' 正在切换环境…' : ''}</p>
              {car.seats.length > 0 && <>
                <h3 style={{ marginTop: 15 }}>车内座位 <small>{car.seats.length} 个原模型可坐位置 · 仅车内视角，不改变座椅几何</small></h3>
                <div className="pill-row">{car.seats.map(s => <button key={s.id} className={'pill' + (seatId === s.id ? ' on' : '')} onClick={() => chooseSeat(s.id)}>{s.name}</button>)}</div>
                <p>{car.cabinNote} {seat ? '当前在车内：拖动可自由环顾，滚轮调整视野；点「回到车外」或按 Esc 退出。' : '点一个座位坐进去，或按 I 进入驾驶席。'}</p>
              </>}
              <p className="fine">这辆车按原厂漆 / 原模型自带涂装查看；没有换漆、开合门、驾驶与 VR。它们是华境 S 的专属能力。</p>
            </div>
          )}
          {tab === 'original' && (
            <div className="note-panel">
              <h3>原厂成品图 <small>独立渲染资源，不代替实时完整 3D</small></h3>
              <div className="original-strip">
                <a href={asset(`renders-full/${car.id}.webp`)} target="_blank" rel="noreferrer"><img src={asset(`renders-full/${car.id}.webp`)} alt={car.name + ' 原厂棚拍'} /><span>棚拍主图 · 查看原图</span></a>
                <a href={asset(`renders/${car.id}.webp`)} target="_blank" rel="noreferrer"><img src={asset(`renders/${car.id}.webp`)} alt={car.name + ' 旧版成品'} /><span>历史画廊图 · 查看原图</span></a>
                <a href={`#/huajing`}><img src={asset('renders/set14-28.webp')} alt="华境 S 完整版" /><span>华境 S 完整涂装室 →</span></a>
              </div>
              <p style={{ marginTop: 9 }}>「棚拍主图」是本地影棚离线渲染的静态参考；「历史画廊图」是原项目随车附带的视图，可能采用旧灯光或旧贴图，仅作对照。实时 3D 以当前 Canvas 为准。</p>
            </div>
          )}
          {tab === 'about' && (
            <div className="note-panel">
              <h3>这一页补了什么 <small>完整版 · 2026.12</small></h3>
              <p><b>不减面：</b>11 辆下载车直接加载原始全尺寸 GLB（6.5–83.8 MB，总计约 300 MB）；华境 S 加载原项目完整 car.glb。没有做拓扑削减、没有压缩贴图；只对个别厘米单位的原文件做显示层等比缩放和朝向修正。</p>
              <p><b>华境 S 完整保留：</b>18 项涂装（17 张 UV 图 + 原厂漆 5 色）、四门四窗、前 / 后备箱盖、遮阳帘、灯光、可进六座座舱、步行、试驾、环道、VR、反射条纹、本机 UV 试贴、画廊与对比全部都在原「华境 S · 完整功能」页面。</p>
              <p><b>其他车：</b>新增 7 种场景 + 原模型内饰座位视角。没有涂装切换、没有车门开合、没有驾驶；因为原模型没有华境 S 那套已调好的车门铰点、车轮运动学和座舱动态。本页不伪造这些能力。</p>
              <p><b>座位视角：</b>其他车按各模型内饰几何标定机位：M9/M7/YU7/S800/V800/SkyNomad 可走整排视角（M7/V800 为同一模型四座近似，SkyNomad 六位置），SU7 Ultra 为左右前座，W14 与 GT3 R 仅驾驶席。Aventador 与迈巴赫的原内饰是整块合并网格，无法精确拆分座椅，因此提供左右 / 前后「座舱环见」机位而不是假装能精确落座。这些都是静态环顾，不是原项目六座座舱的动态系统，不能驾驶。</p>
              <p><b>使用提醒：</b>全尺寸模型很大，首次加载 7–15 秒属正常，切换车辆会释放上一辆重新载入。推荐桌面 Chrome / Edge；手机建议用轻量图鉴，或仅在 Wi-Fi 下打开本页。</p>
            </div>
          )}
        </div>

        <aside className="car-rail" aria-label="全部完整车型">
          <div className="rail-head"><b>选择车型 · 12 辆</b><small>FULL MODELS</small></div>
          <div className="rail-list">
            {studioCars.map((c, i) => (
              <button key={c.id} className={'car-row' + (c.id === carId ? ' on' : '')} onClick={() => selectCar(c.id)} aria-pressed={c.id === carId} title={c.id === 'huajing' ? '进入华境 S 完整涂装研究室（含开门、六座、试驾）' : `查看 ${c.name} 完整车模`}>
                <span className="no">{String(i + 1).padStart(2, '0')}</span>
                <img src={asset(c.thumb)} alt="" width={80} height={51} loading="lazy" />
                <span className="nm"><b>{c.name}</b><small>{c.id === 'huajing' ? '18 涂装 · 六座 · 开合 · 试驾' : `${c.cat} · ${c.bytes}`}</small></span>
              </button>
            ))}
          </div>
          <div className="rail-foot"><b>点「华境 S」</b>会进入它的完整涂装研究室，涂装 / 车门 / 六座 / 试驾全在那里。其他车点开会即时加载完整 GLB。</div>
        </aside>
      </div>

      <div className="studio-lower">
        <div className="info-block">
          <h3>华境 S · 完整功能仍完整保留 <small>原项目引擎直接沿用</small></h3>
          <p>切换回华境 S 页面后，就是原来已经调好的涂装研究室：18 项整车 UV / 原厂漆、调色板、四门四窗、前后盖、遮阳帘、灯光、六座进舱、步行、试驾、环道、VR、反射条纹、后窗贴花、本地 UV 试贴、固定视角比较和光影画廊。所有原功能与全部原始资源都在。</p>
          <p>这次没有重写、删减或替换那套引擎——只在页头多了一个「12 辆车型 切换」入口。涂装切换对华境 S 是原样可用的；其他下载车不参与换漆。</p>
          <div className="stats"><div><b>18</b><small>华境 S 涂装 / 原厂漆</small></div><div><b>6 座</b><small>原座舱机位</small></div><div><b>4 门 + 4 窗</b><small>可开合</small></div><div><b>7</b><small>环境场景</small></div></div>
        </div>
        <div className="info-block">
          <h3>十二辆车清点 <small>均实时 3D · 非静态海报</small></h3>
          <div className="original-strip">
            {studioCars.slice(1, 7).map(c => <a key={c.id} href={`#/cars?car=${c.id}&scene=neon`}><img src={asset(c.thumb)} alt={c.name} loading="lazy" /><span>{c.name}</span></a>)}
          </div>
        </div>
      </div>
      <footer className="foot-credits"><span>GARAGE 1217 · 完全版 · 课程 / 个人展示 · 原始素材权利归各自作者或品牌。</span><span><a href="#/huajing" style={{ color: 'inherit' }}>华境 S 涂装研究室</a> · <a href="https://github.com/Deeps-Touch/garage-1217-full" target="_blank" rel="noreferrer" style={{ color: 'inherit' }}>本页源码</a></span></footer>
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
