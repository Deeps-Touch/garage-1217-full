// GARAGE 1217 · FULL STUDIO extension layer.
// Reuses the proven Huajing S engine untouched (livery, doors/windows/bonnet/hatch, cabin seats, walk/drive, VR).
// Adds full-resolution static cars, per-car cabin seat viewpoints and environment presets.
// Nothing here reduces geometry or redistributes livery art to other cars.
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import {asset} from './config/assets'
import {scenes} from './config/scenes'

export type StudioCar = {
  id: string; name: string; en: string; cat: string; year: string; paint: string; paintHex: string;
  file: string; poster: string; thumb: string; tris: number; bytes: string;
  /** yaw offset to present the nose to the standard camera (baked into node, not geometry). */
  yaw: number; scale: number; /** whether original model has real wheel/rim & interior geometry (all shown as static). */
  cabinNote: string; seats: SeatView[]; /** original HDR compatible color? (still all 7 scenes usable) */
  original: '原厂漆' | '原模型自带涂装';
}

export type SeatView = { id: string; name: string; eye: [number, number, number]; at: [number, number, number]; fov?: number; note?: string }
export type SceneId = 'studio'|'beach'|'dusk'|'bund'|'neon'|'midnight'|'fog'

// IMPORTANT: cameras below are in the normalized presentation frame of each GLB (after modelYaw / world scale).
// They were checked visually using the in-page seat preview; numbers are intentionally in metres.
// Driver/front etc. are approximated from each original model's cabin geometry (not a 6-seat claim).
const quick = (front:number, back:number, side:number, height:number, helm:number[]): SeatView[] => [
  { id:'driver', name:'驾驶席', eye:[-0.10, height, side*0.38], at:[-front, height-0.25, side*0.18] },
  { id:'passenger', name:'副驾驶', eye:[-0.10, height, -side*0.38], at:[-front, height-0.25, -side*0.18] },
  { id:'middleR', name:'后排右侧', eye:[back*0.58, height+0.08, -side*0.40], at:[-front, height-0.25, side*0.25] },
  { id:'middleL', name:'后排左侧', eye:[back*0.58, height+0.08, side*0.40], at:[-front, height-0.25, -side*0.25] },
]

export const studioCars: StudioCar[] = [
  {
    id:'huajing', name:'华境 S', en:'HUAJING S', cat:'全尺寸旗舰 SUV', year:'1216 · 完整版', paint:'羊脂白 · 18 项涂装', paintHex:'#efefec',
    file:'models/car.glb', poster:'renders/set14-28.webp', thumb:'thumbs/G.webp', tris:1075000, bytes:'9.97 MB', yaw:0, scale:1, original:'原模型自带涂装',
    cabinNote:'原项目完整六座座舱与四门四窗、前后盖、遮阳帘、灯光、试驾与 VR。直接沿用原引擎。', seats:[],
  },
  {
    id:'aito-m9', name:'问界 M9', en:'AITO M9', cat:'大型 SUV', year:'2026', paint:'浅铜 / 米白双色', paintHex:'#b7a399',
    file:'models/full/aito-m9.glb', poster:'renders-full/aito-m9.webp', thumb:'thumbs-full/aito-m9.webp', tris:538735, bytes:'20.85 MB', yaw:0, scale:1, original:'原厂漆', cabinNote:'内饰含前排、二排与三排几何；保留原告示材质。',
    seats: [
      { id:'driver', name:'驾驶席', eye:[-0.18, 1.37, 0.41], at:[-1.35, 1.12, 0.30] },
      { id:'passenger', name:'副驾驶', eye:[-0.18, 1.37, -0.41], at:[-1.35, 1.12, -0.30] },
      { id:'middleR', name:'二排右侧', eye:[0.98, 1.40, 0.40], at:[-0.7, 1.10, 0.12] },
      { id:'middleL', name:'二排左侧', eye:[0.98, 1.40, -0.40], at:[-0.7, 1.10, -0.12] },
    ],
  },
  {
    id:'aito-m7', name:'问界 M7', en:'AITO M7', cat:'中大型 SUV', year:'2022', paint:'蓝色', paintHex:'#53708e',
    file:'models/full/aito-m7.glb', poster:'renders-full/aito-m7.webp', thumb:'thumbs-full/aito-m7.webp', tris:354235, bytes:'15.37 MB', yaw:0, scale:1, original:'原厂漆', cabinNote:'保留前排与后排原模型内饰；座椅名取自原始中文节点名。',
    seats: quick(2.0, 2.3, 0.45, 1.26, []),
  },
  {
    id:'xiaomi-yu7', name:'小米 YU7', en:'XIAOMI YU7', cat:'中大型 SUV', year:'2025', paint:'白色', paintHex:'#e5e5e3',
    file:'models/full/xiaomi-yu7.glb', poster:'renders-full/xiaomi-yu7.webp', thumb:'thumbs-full/xiaomi-yu7.webp', tris:579290, bytes:'6.51 MB', yaw:-Math.PI/2, scale:1, original:'原厂漆', cabinNote:'原模型有完整中控、仪表与前后座几何；座舱机位已按实际内饰包围盒标定。',
    seats: [
      { id:'driver', name:'驾驶席', eye:[-0.20, 1.12, -0.36], at:[0.60, 0.92, -0.30] },
      { id:'passenger', name:'副驾驶', eye:[-0.20, 1.12, 0.36], at:[0.60, 0.92, 0.30] },
      { id:'middleR', name:'后排右侧', eye:[-1.08, 1.11, -0.42], at:[0.45, 0.90, -0.24] },
      { id:'middleL', name:'后排左侧', eye:[-1.08, 1.11, 0.42], at:[0.45, 0.90, 0.24] },
    ],
  },
  {
    id:'maextro-s800', name:'尊界 S800', en:'MAEXTRO S800', cat:'豪华轿车', year:'2025', paint:'黑 / 米白双色', paintHex:'#8c8f90',
    file:'models/full/maextro-s800.glb', poster:'renders-full/maextro-s800.webp', thumb:'thumbs-full/maextro-s800.webp', tris:506106, bytes:'21.92 MB', yaw:0, scale:1, original:'原厂漆', cabinNote:'保留原模型四座行政内饰与中控几何；机位从前排皮座椅包围盒（中心约 x −0.8、z ±0.4）标定。',
    seats: [
      { id:'driver', name:'驾驶席', eye:[-0.70, 1.28, 0.40], at:[-1.65, 1.02, 0.29] },
      { id:'passenger', name:'副驾驶', eye:[-0.70, 1.28, -0.40], at:[-1.65, 1.02, -0.29] },
      { id:'middleR', name:'后排右侧', eye:[0.70, 1.24, 0.40], at:[-1.10, 1.06, 0.18] },
      { id:'middleL', name:'后排左侧', eye:[0.70, 1.24, -0.40], at:[-1.10, 1.06, -0.18] },
    ],
  },
  {
    id:'maextro-v800', name:'尊界 V800', en:'MAEXTRO V800', cat:'豪华 MPV', year:'2026', paint:'黑 / 香槟金双色', paintHex:'#262524',
    file:'models/full/maextro-v800.glb', poster:'renders-full/maextro-v800.webp', thumb:'thumbs-full/maextro-v800.webp', tris:573548, bytes:'27.93 MB', yaw:0, scale:1, original:'原厂漆', cabinNote:'保留原模型 MPV 多排座舱几何；座位视角为近似机位。',
    seats: quick(2.5, 3.0, 0.52, 1.30, []),
  },
  {
    id:'xiaomi-su7-ultra', name:'小米 SU7 Ultra', en:'XIAOMI SU7 ULTRA', cat:'赛道轿跑', year:'2025', paint:'黄色 / 黑色闪电（原模型自带）', paintHex:'#e5cf6b',
    file:'models/full/xiaomi-su7-ultra.glb', poster:'renders-full/xiaomi-su7-ultra.webp', thumb:'thumbs-full/xiaomi-su7-ultra.webp', tris:469387, bytes:'48.44 MB', yaw:Math.PI/2, scale:1, original:'原模型自带涂装', cabinNote:'原模型含赛车座舱与桶椅；保留闪电涂装。',
    seats: [ 
      { id:'driver', name:'驾驶席', eye:[0.24, 1.11, 0.39], at:[-0.55, 0.88, 0.39] },
      { id:'passenger', name:'副驾驶', eye:[0.24, 1.11, -0.39], at:[-0.55, 0.88, -0.39] },
    ],
  },
  {
    id:'xiaomi-skynomad', name:'小米 SkyNomad N90', en:'XIAOMI SKYNOMAD', cat:'硬派 SUV', year:'2026', paint:'浅蓝金属漆', paintHex:'#a6bdc8',
    file:'models/full/xiaomi-skynomad.glb', poster:'renders-full/xiaomi-skynomad.webp', thumb:'thumbs-full/xiaomi-skynomad.webp', tris:668302, bytes:'83.79 MB', yaw:0, scale:1, original:'原厂漆', cabinNote:'原模型保留座椅与方向盘几何，已做全尺寸加载；机位按原内饰（方向盘中心 x −0.75、z 0.40）标定。',
    seats: [
      { id:'driver', name:'驾驶席', eye:[-0.08, 1.24, 0.40], at:[-1.10, 1.02, 0.36] },
      { id:'passenger', name:'副驾驶', eye:[-0.08, 1.24, -0.40], at:[-1.10, 1.02, -0.36] },
      { id:'middleR', name:'二排右侧', eye:[0.88, 1.25, 0.42], at:[-0.5, 1.0, 0.14] },
      { id:'middleL', name:'二排左侧', eye:[0.88, 1.25, -0.42], at:[-0.5, 1.0, -0.14] },
      { id:'thirdR', name:'三排右侧', eye:[1.72, 1.28, 0.46], at:[-0.4, 1.0, 0.10] },
      { id:'thirdL', name:'三排左侧', eye:[1.72, 1.28, -0.46], at:[-0.4, 1.0, -0.10] },
    ],
  },
  {
    id:'lamborghini-aventador', name:'兰博基尼 Aventador SV', en:'LAMBORGHINI AVENTADOR', cat:'超跑', year:'LP750-4 SV', paint:'红色', paintHex:'#c9382e',
    file:'models/full/lamborghini-aventador.glb', poster:'renders-full/lamborghini-aventador.webp', thumb:'thumbs-full/lamborghini-aventador.webp', tris:211767, bytes:'15.11 MB', yaw:0, scale:102, original:'原厂漆', cabinNote:'原模型内饰合并为一个单网格，无法精确识别各座椅；提供左右两侧座舱环见机位。原文件厘米级缩放，查看时归一化显示，不删面。',
    seats: [
      {id:'driver',name:'左座舱环见',eye:[-0.15,0.9,0.38],at:[-1.4,0.78,0.38]},
      {id:'passenger',name:'右座舱环见',eye:[-0.15,0.9,-0.38],at:[-1.4,0.78,-0.38]},
    ],
  },
  {
    id:'mercedes-s580', name:'梅赛德斯-迈巴赫 S 580', en:'MERCEDES-MAYBACH S', cat:'豪华轿车', year:'2021', paint:'酒红 / 香槟金双色', paintHex:'#5e302c',
    file:'models/full/mercedes-s580.glb', poster:'renders-full/mercedes-s580.webp', thumb:'thumbs-full/mercedes-s580.webp', tris:293331, bytes:'17.16 MB', yaw:0, scale:101, original:'原厂漆', cabinNote:'原模型内饰为整体合并网格，门框、顶棚、座椅未被拆成独立节点；已放置「前排环见」「后排环见」两个近似环顾机位（非某个精确座位）。非华境 S 静态看车不影响。',
    seats: [
      { id:'driver', name:'前排环见', eye:[-0.52, 1.36, 0.29], at:[0.45, 1.19, 0.0] },
      { id:'middleL', name:'后排环见', eye:[-0.52, 1.34, -0.16], at:[0.75, 1.17, 0.0] },
    ],
  },
  {
    id:'amg-w14', name:'梅赛德斯-AMG W14', en:'MERCEDES-AMG W14', cat:'F1 赛车', year:'2023', paint:'黑色 / PETRONAS 青色', paintHex:'#1b1b1d',
    file:'models/full/amg-w14.glb', poster:'renders-full/amg-w14.webp', thumb:'thumbs-full/amg-w14.webp', tris:302443, bytes:'20.90 MB', yaw:Math.PI, scale:1, original:'原模型自带涂装', cabinNote:'单座 F1 赛车：仅驾驶席（座舱很低，机位在 Halo 后上方）。',
    seats:[{id:'driver',name:'驾驶席',eye:[0.50,0.99,-0.28],at:[-0.6,0.65,-0.38]}],
  },
  {
    id:'porsche-992-gt3r', name:'保时捷 911 GT3 R', en:'PORSCHE 992 GT3 R', cat:'GT 赛车', year:'992', paint:'白色', paintHex:'#eeeeee',
    file:'models/full/porsche-992-gt3r.glb', poster:'renders-full/porsche-992-gt3r.webp', thumb:'thumbs-full/porsche-992-gt3r.webp', tris:489304, bytes:'40.10 MB', yaw:0, scale:113, original:'原厂漆', cabinNote:'原模型 GT3 单座桶椅、防滚架与赛车仪表；厘米级缩放已在显示层归一。',
    seats:[{id:'driver',name:'驾驶席',eye:[0.76,1.05,-0.03],at:[0.12,0.84,0.17]}],
  },
]

export const studioCarById=(id:string)=>studioCars.find(c=>c.id===id)||studioCars[0]

export type StaticStats={tris:number;meshes:number;materials:number;textures:number;bytes:number;loadMs:number;parseMs:number;dims?:number[];poses?:{yaw:number;scale:number}}
export type StaticViewer={
  loadCar:(data:StudioCar,onProgress:(p:number|null)=>void)=>Promise<StaticStats>
  setScene:(preset:SceneId,cabin?:boolean)=>void
  setView:(view:'front'|'side'|'rear'|'top')=>void
  seat:(view:SeatView|null)=>void
  rotate:(v:boolean)=>void
  carState:()=>({id:string|null;seat:string|null;yaw:number;pitch:number;scene:SceneId;modelYaw:number;scale:number})
  save:()=>void
  dispose:()=>void
}

// ---------------------------------------------------------------------------
// STATIC FULL-RESOLUTION VIEWER
// Separate renderer for the other 11 original full-resolution models. The old
// Huajing engine stays untouched for liveries/doors/windows/seats/drive/VR.
// ---------------------------------------------------------------------------
import { buildWorld } from './world'

export function createStaticViewer(el: HTMLDivElement, hooks: { onNote?: (s: string) => void } = {}) {
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  } catch { throw new Error('WebGL 2 不可用，浏览器不能开启实时 3D。') }
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const canvas = renderer.domElement
  canvas.className = 'static-canvas'
  canvas.setAttribute('aria-label', '完整车模展台：拖动旋转，滚轮缩放')
  canvas.tabIndex = 0
  el.appendChild(canvas)

  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(31, 16 / 10, 0.035, 1400)
  const controls = new OrbitControls(camera, canvas)
  controls.enableDamping = true; controls.dampingFactor = 0.085; controls.enablePan = false
  controls.autoRotateSpeed = 0.78; controls.maxPolarAngle = Math.PI * 0.493
  controls.minDistance = 1.6; controls.maxDistance = 24

  const hemi = new T.HemisphereLight(0xfffaf7, 0x9ba4b4, 0.72); scene.add(hemi)
  const key = new T.DirectionalLight(0xfff6ee, 2.25); key.position.set(-3.4, 5.4, 3.2)
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { near: 0.15, far: 24, left: -5.4, right: 5.4, top: 5.4, bottom: -5.4 })
  key.shadow.camera.updateProjectionMatrix(); key.shadow.normalBias = 0.012; key.shadow.bias = -0.00022; key.shadow.radius = 2.4
  scene.add(key); scene.add(key.target)
  const rim = new T.DirectionalLight(0xb4c8ff, 1.9); rim.position.set(5.5, 4.2, -4.2); scene.add(rim)
  const fill = new T.DirectionalLight(0xffffff, 0.62); fill.position.set(2.5, 2.2, 6); scene.add(fill)

  const bg = (() => {
    const c = document.createElement('canvas'); c.width = 8; c.height = 1024; const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 0, 1024)
    for (const [p, col] of [[0, '#f7f8fa'], [0.41, '#e6e9ec'], [0.58, '#d5dade'], [0.76, '#edf0f2'], [1, '#f7f8f9']] as const) g.addColorStop(p, col)
    x.fillStyle = g; x.fillRect(0, 0, 8, 1024); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t
  })()

  let currentCar: StudioCar | null = null
  let model: T.Group | null = null
  let world: ReturnType<typeof buildWorld> | undefined
  let env: T.DataTexture | undefined
  let currentScene: SceneId = 'studio'
  let seatView: SeatView | null = null
  let dead = false, envReq = 0, modelReq = 0, refresh = true
  let yaw = 0, pitch = 0
  let drag: { x: number; y: number } | null = null
  let view: 'front' | 'side' | 'rear' | 'top' = 'front'
  let size = { L: 5, H: 1.6, W: 2.1 }

  const resize = () => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix() }
  const ro = new ResizeObserver(resize); ro.observe(el); resize()

  function applyStaticPose() {
    const box = new T.Box3().setFromObject(model!)
    const center = box.getCenter(new T.Vector3()), dims = box.getSize(new T.Vector3())
    // Rigid re-centering only: no decimation, no retopology, no material edits.
    model!.position.set(-center.x, -box.min.y, -center.z)
    model!.updateMatrixWorld(true)
    size = { L: Math.max(dims.x, dims.z, 3.6), H: Math.max(dims.y, 0.6), W: Math.min(dims.x, dims.z) }
    controls.target.set(0, size.H * 0.42, 0)
    return dims
  }

  function applyView(v: 'front' | 'side' | 'rear' | 'top') {
    view = v; seatView = null; controls.enabled = true
    const L = size.L, h = size.H
    let p: T.Vector3
    if (v === 'side') p = new T.Vector3(0, h * 0.72, L * 1.78)
    else if (v === 'rear') p = new T.Vector3(L * 1.58, h * 1.02, L * 1.05)
    else if (v === 'top') p = new T.Vector3(0.001, L * 1.8, 0.001)
    else p = new T.Vector3(-L * 1.17, h * 1.18, L * 1.42)
    controls.target.set(0, h * (v === 'top' ? 0.3 : 0.43), 0)
    camera.position.copy(p); camera.fov = 31; camera.near = 0.035; camera.far = 1400
    controls.minDistance = L * 0.44; controls.maxDistance = L * 2.7
    // Cancel any auto-rotate residue and synchronize orbit camera orientation.
    camera.up.set(0, 1, 0); camera.lookAt(controls.target); controls.update(); refresh = true
  }

  function applySeat(s: SeatView | null) {
    seatView = s
    if (!s) { applyView(view || 'front'); return }
    controls.enabled = false; controls.autoRotate = false
    camera.position.set(...s.eye)
    camera.fov = s.fov || 72; camera.near = 0.02; camera.far = 1400
    const d = new T.Vector3(s.at[0] - s.eye[0], s.at[1] - s.eye[1], s.at[2] - s.eye[2])
    yaw = Math.atan2(d.z, -d.x); pitch = Math.atan2(d.y, Math.hypot(d.x, d.z))
    camera.rotation.order = 'YXZ'; camera.rotation.set(pitch, Math.PI / 2 + yaw, 0, 'YXZ')
    camera.updateProjectionMatrix()
    renderer.toneMappingExposure = currentScene === 'studio' ? 1.24 : (scenes.find((s) => s.id === currentScene)?.exposure || 1) * 1.16
    refresh = true
  }

  async function setSceneFor(presetId: SceneId, cabin = false) {
    const preset = scenes.find((s) => s.id === presetId) || scenes[0]
    currentScene = preset.id as SceneId
    const req = ++envReq
    if (world) { world.dispose(); world = undefined }
    world = buildWorld(scene, preset.id, false, () => { refresh = true })
    scene.background = preset.id === 'studio' ? bg : (env || bg)
    scene.backgroundIntensity = preset.id === 'neon' ? 0.078 : preset.sky
    renderer.toneMappingExposure = preset.exposure * (cabin || seatView ? 1.16 : 1)
    hemi.intensity = ['midnight', 'fog'].includes(preset.id) ? 0.48 : preset.id === 'neon' ? 0.6 : 0.72
    key.color.set(preset.key); key.intensity = preset.power * 0.88
    rim.color.set(preset.rim); rim.intensity = preset.power * 1.05
    fill.intensity = ['midnight', 'fog'].includes(preset.id) ? 0.24 : preset.id === 'neon' ? 0.42 : 0.62
    refresh = true
    try {
      hooks.onNote?.('正在载入' + preset.name + '环境')
      const hd = await new HDRLoader().loadAsync(asset('hdr/' + preset.hdr + '.hdr'))
      if (req !== envReq || dead) { hd.dispose(); return }
      hd.mapping = T.EquirectangularReflectionMapping
      if (env) env.dispose()
      env = hd; scene.environment = hd; scene.environmentIntensity = preset.env
      scene.environmentRotation.y = preset.yaw
      scene.background = preset.id === 'studio' ? bg : hd
      scene.backgroundIntensity = preset.id === 'studio' ? 1 : preset.sky
      scene.backgroundRotation.y = preset.yaw
      hooks.onNote?.('')
      refresh = true
    } catch { hooks.onNote?.('环境贴图未能加载，保留可用布光。') }
  }

  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  async function loadCar(car: StudioCar, onProgress: (p: number | null) => void): Promise<StaticStats> {
    const req = ++modelReq; const t0 = performance.now(); onProgress(0)
    if (model) { scene.remove(model); disposeTree(model); model = null }
    currentCar = car
    const gltf = await new Promise<{ scene: T.Group }>((resolve, reject) => {
      loader.load(asset(car.file), resolve, (e) => { if (req === modelReq && e.total) onProgress(Math.min(99, Math.round(e.loaded / e.total * 100))) }, (err) => reject(err))
    })
    if (req !== modelReq || dead) { disposeTree(gltf.scene); throw new Error('已切换车型') }
    const outer = new T.Group(); outer.add(gltf.scene)
    // Source models use different axes / units. Rigid root transform only — no edge collapse, no decimation.
    gltf.scene.rotation.y = car.yaw; outer.scale.setScalar(car.scale)
    outer.updateMatrixWorld(true)
    let tris = 0, meshes = 0; const mats = new Set<string>(); const texs = new Set<string>()
    gltf.scene.traverse((o) => {
      const m = o as T.Mesh; if (!m.isMesh) return
      meshes++; const g = m.geometry; tris += g.index ? g.index.count / 3 : (g.attributes.position?.count || 0) / 3
      m.castShadow = true; m.receiveShadow = true
      const ms = Array.isArray(m.material) ? m.material : [m.material]
      for (const mat of ms) {
        if (!mat) continue
        mats.add(mat.name || mat.uuid)
        for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) { const t = (mat as unknown as Record<string, T.Texture | undefined>)[k]; if (t?.isTexture) texs.add(t.uuid) }
        // Original glass materials often render opaque because they were authored for offline. Ease opacity so cabins can be viewed.
        const nm = (mat.name || '') + ' ' + (m.name || '')
        if (/glass|window|windshield|windscreen|玻璃|boli|carGlass/i.test(nm) && !/light|headlamp|尾部|deng/i.test(nm)) { const std = mat as T.MeshStandardMaterial; if (std.opacity >= 0.9 || !std.transparent) { std.transparent = true; std.opacity = 0.36; std.depthWrite = false; std.needsUpdate = true } }
      }
    })
    scene.add(outer); model = outer
    const parseMs = Math.round(performance.now() - t0)
    outer.updateMatrixWorld(true)
    const dims = applyStaticPose()
    // Reset environment world to ground level after swapping car.
    if (!world) await setSceneFor(currentScene, false)
    applyView('front'); controls.autoRotate = false; refresh = true
    onProgress(null)
    // Surface every small interior mesh box to a QA hook for seat calibration (not used in production UI).
    const allBoxes: Array<unknown> = []
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      const m = o as T.Mesh; if (!m.isMesh) return
      const b = new T.Box3().setFromObject(m); const c0 = b.getCenter(new T.Vector3()); const s0 = b.getSize(new T.Vector3())
      if (Math.max(s0.x, s0.y, s0.z) > 0.09 && Math.max(s0.x, s0.y, s0.z) < 1.7 && c0.y > 0.45 && c0.y < 1.55 && Math.abs(c0.x) < 1.7) {
        allBoxes.push({ name: (m.name || '').slice(0, 70), mat: (Array.isArray(m.material) ? m.material : [m.material]).map((x) => x?.name || '').join('|').slice(0, 55), c: c0.toArray().map((v) => +v.toFixed(2)), e: s0.toArray().map((v) => +v.toFixed(2)) })
      }
    })
    ;(window as unknown as { __fullBoxes?: unknown }).__fullBoxes = allBoxes
    return { tris: Math.round(tris), meshes, materials: mats.size, textures: texs.size, bytes: 0, loadMs: Math.round(performance.now() - t0), parseMs, dims: dims.toArray().map((v) => +v.toFixed(2)), poses: { yaw: car.yaw, scale: car.scale } }
  }

  // Interior free-look drag (similar feel to the original Huajing cabin camera).
  const down = (e: PointerEvent) => { if (!seatView || e.button !== 0) return; drag = { x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId) }
  const move = (e: PointerEvent) => { if (!seatView || !drag) return; const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag = { x: e.clientX, y: e.clientY }; yaw -= dx * 0.0042; pitch = Math.max(-1.3, Math.min(1.22, pitch - dy * 0.0042)); camera.rotation.set(pitch, Math.PI / 2 + yaw, 0, 'YXZ'); refresh = true }
  const up = (e: PointerEvent) => { drag = null; try { canvas.releasePointerCapture(e.pointerId) } catch { /* */ } }
  const wheel = (e: WheelEvent) => { if (!seatView) return; e.preventDefault(); camera.fov = Math.max(24, Math.min(90, camera.fov + Math.sign(e.deltaY) * 2.4)); camera.updateProjectionMatrix(); refresh = true }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('wheel', wheel, { passive: false })
  controls.addEventListener('change', () => { refresh = true })

  function loop() {
    if (dead) return
    requestAnimationFrame(loop)
    // OrbitControls.update() would overwrite an interior camera's free-look rotation with
    // its own look-at target. Only drive it while the orbit view is active.
    if (!seatView) controls.update()
    if (refresh || controls.autoRotate || seatView) { renderer.render(scene, camera); refresh = false }
  }
  requestAnimationFrame(loop)

  function save() {
    renderer.render(scene, camera)
    canvas.toBlob((b) => { if (!b) return; const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'GARAGE1217-Full-' + (currentCar?.id || 'car') + '-' + (seatView ? seatView.id : currentScene + '-' + view) + '.png'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000) }, 'image/png')
  }
  function disposeTree(root: T.Object3D) { root.traverse((o) => { const m = o as T.Mesh; if (!m.isMesh) return; m.geometry?.dispose(); const ms = Array.isArray(m.material) ? m.material : [m.material]; for (const mat of ms) { if (!mat) continue; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'aoMap']) { const t = (mat as unknown as Record<string, T.Texture | undefined>)[k]; t?.dispose?.() } mat.dispose?.() } }) }

  applyView('front')
  return {
    loadCar,
    async setScene(presetId: SceneId, cabin = false) { await setSceneFor(presetId, cabin); renderer.toneMappingExposure = (scenes.find((s) => s.id === presetId)?.exposure || 1) * (cabin ? 1.14 : 1) },
    setView: (v: 'front' | 'side' | 'rear' | 'top') => applyView(v),
    seat: (s: SeatView | null) => applySeat(s),
    rotate: (v: boolean) => { if (!seatView) { controls.autoRotate = v; refresh = true } },
    getState: () => ({ id: currentCar?.id || null, seat: seatView?.id || null, view: seatView ? 'inside' : view, scene: currentScene, yaw: camera.rotation.y, pitch: camera.rotation.x, camera: camera.position.toArray().map((v) => +v.toFixed(2)), target: controls.target.toArray().map((v) => +v.toFixed(2)), modelPosition: model?.position.toArray().map((v) => +v.toFixed(2)), size }),
    /** Debug-only geometry probe for calibrating seat positions; not shown in the UI. */
    inspectInterior: () => {
      if (!model) return []
      model.updateMatrixWorld(true)
      const rows: Array<{ name: string; mats: string; box: number[]; center: number[]; extent: number[] }> = []
      model.traverse((o) => {
        const m = o as T.Mesh; if (!m.isMesh) return
        const ms = Array.isArray(m.material) ? m.material : [m.material]
        const label = ms.map((x) => x?.name || '').join(' ') + ' ' + (m.name || '')
        if (!/seat|seatbelt|interior|dashboard|console|中控|座椅|皮革|leather|cockpit|pige|zy_|ns_|INT_|PassengerSeat|M:Interior|Steer|steer/i.test(label)) return
        const b = new T.Box3().setFromObject(m); const c = b.getCenter(new T.Vector3()); const s = b.getSize(new T.Vector3())
        rows.push({ name: (m.name || '').slice(0, 90), mats: ms.map((x) => x?.name || '').join('|').slice(0, 80), box: [b.min.x, b.min.y, b.min.z, b.max.x, b.max.y, b.max.z].map((v) => +v.toFixed(2)), center: c.toArray().map((v) => +v.toFixed(2)), extent: s.toArray().map((v) => +v.toFixed(2)) })
      })
      return rows
    },
    save,
    dispose: () => {
      dead = true; envReq++; modelReq++; ro.disconnect(); controls.dispose()
      canvas.removeEventListener('pointerdown', down); canvas.removeEventListener('pointermove', move); canvas.removeEventListener('pointerup', up); canvas.removeEventListener('pointercancel', up); canvas.removeEventListener('wheel', wheel)
      if (model) { scene.remove(model); disposeTree(model) }
      world?.dispose()
      env?.dispose(); bg.dispose(); key.shadow.dispose(); renderer.dispose(); canvas.remove()
    },
  }
}
export type StaticViewerApi = ReturnType<typeof createStaticViewer>
